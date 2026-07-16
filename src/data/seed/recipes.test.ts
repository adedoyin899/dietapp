import { describe, expect, it } from 'vitest'
import { RECIPE_SEED, SEED_RECIPES, SEED_VERSION } from '@/data/seed'
import { validateSeedRecipes } from '@/data/seed/schema'
import type { DietTag } from '@/data/types'

const count = (predicate: (r: (typeof SEED_RECIPES)[number]) => boolean) =>
  SEED_RECIPES.filter(predicate).length

const withTag = (tag: DietTag) => count((r) => r.dietTags.includes(tag))

describe('seed dataset — validity', () => {
  it('passes zod validation (already ran at module load) and re-validates cleanly', () => {
    expect(() => validateSeedRecipes(SEED_RECIPES)).not.toThrow()
  })

  it('rejects malformed recipes loudly', () => {
    const broken = [{ ...SEED_RECIPES[0], servings: 0 }]
    expect(() => validateSeedRecipes(broken)).toThrow(/Seed recipe validation failed/)
  })

  it('rejects duplicate ids', () => {
    expect(() => validateSeedRecipes([SEED_RECIPES[0], SEED_RECIPES[0]])).toThrow(/duplicate/)
  })

  it('has ~40 recipes, unique ids, version ≥ 1', () => {
    expect(SEED_RECIPES.length).toBeGreaterThanOrEqual(38)
    expect(new Set(SEED_RECIPES.map((r) => r.id)).size).toBe(SEED_RECIPES.length)
    expect(SEED_VERSION).toBeGreaterThanOrEqual(1)
    expect(RECIPE_SEED.version).toBe(SEED_VERSION)
  })

  it('every recipe has NGN costs, an image, and full nutrition detail', () => {
    for (const r of SEED_RECIPES) {
      expect(r.costCurrency).toBe('NGN')
      expect(r.estimatedCostPerServing).toBeGreaterThan(0)
      expect(r.imageUrl).toMatch(/^https:\/\//)
      const n = r.nutritionPerServing
      expect(n.calories).toBeGreaterThan(100)
      expect(n.calories).toBeLessThan(1200)
      expect(n.fiber).toBeDefined()
      expect(n.sugar).toBeDefined()
      expect(n.sodium).toBeDefined()
    }
  })

  it('every ingredient carries a normalizedName for fridge matching', () => {
    for (const r of SEED_RECIPES) {
      for (const i of r.ingredients) {
        expect(i.normalizedName, `${r.id} / ${i.name}`).toBeTruthy()
        expect(i.normalizedName).toBe(i.normalizedName?.toLowerCase())
      }
    }
  })
})

describe('seed dataset — coverage for constraint filters', () => {
  it('is roughly half Nigerian/West African', () => {
    const nigerian = count((r) => r.cuisine === 'Nigerian')
    const share = nigerian / SEED_RECIPES.length
    expect(share).toBeGreaterThanOrEqual(0.4)
    expect(share).toBeLessThanOrEqual(0.6)
  })

  it('covers every meal type with real options', () => {
    const byMeal = (m: 'breakfast' | 'lunch' | 'dinner' | 'snack') =>
      count((r) => r.mealTypes.includes(m))
    expect(byMeal('breakfast')).toBeGreaterThanOrEqual(6)
    expect(byMeal('lunch')).toBeGreaterThanOrEqual(10)
    expect(byMeal('dinner')).toBeGreaterThanOrEqual(10)
    expect(byMeal('snack')).toBeGreaterThanOrEqual(5)
  })

  it('spans all difficulty levels', () => {
    expect(count((r) => r.difficulty === 'easy')).toBeGreaterThanOrEqual(10)
    expect(count((r) => r.difficulty === 'medium')).toBeGreaterThanOrEqual(8)
    expect(count((r) => r.difficulty === 'hard')).toBeGreaterThanOrEqual(2)
  })

  it('has several options per required diet', () => {
    expect(withTag('vegetarian')).toBeGreaterThanOrEqual(8)
    expect(withTag('vegan')).toBeGreaterThanOrEqual(6)
    expect(withTag('diabetic_friendly')).toBeGreaterThanOrEqual(5)
    expect(withTag('halal')).toBeGreaterThanOrEqual(10)
    expect(withTag('gluten_free')).toBeGreaterThanOrEqual(10)
  })

  it('has several low-cost recipes (≤ ₦500/serving)', () => {
    expect(count((r) => r.estimatedCostPerServing <= 500)).toBeGreaterThanOrEqual(6)
  })
})

describe('seed dataset — internal consistency (allergen/diet safety)', () => {
  it('gluten_free recipes never list gluten as an allergen', () => {
    for (const r of SEED_RECIPES.filter((r) => r.dietTags.includes('gluten_free'))) {
      expect(r.allergens, r.id).not.toContain('gluten')
    }
  })

  it('dairy_free recipes never list dairy; vegan recipes carry no animal allergens', () => {
    for (const r of SEED_RECIPES.filter((r) => r.dietTags.includes('dairy_free'))) {
      expect(r.allergens, r.id).not.toContain('dairy')
    }
    for (const r of SEED_RECIPES.filter((r) => r.dietTags.includes('vegan'))) {
      for (const banned of ['dairy', 'eggs', 'fish', 'shellfish']) {
        expect(r.allergens, r.id).not.toContain(banned)
      }
    }
  })

  it('vegan recipes are also tagged vegetarian + dairy_free (exhaustive tags)', () => {
    for (const r of SEED_RECIPES.filter((r) => r.dietTags.includes('vegan'))) {
      expect(r.dietTags, r.id).toContain('vegetarian')
      expect(r.dietTags, r.id).toContain('dairy_free')
    }
  })

  it('vegetarian recipes never contain fish or shellfish allergens', () => {
    for (const r of SEED_RECIPES.filter((r) => r.dietTags.includes('vegetarian'))) {
      expect(r.allergens, r.id).not.toContain('fish')
      expect(r.allergens, r.id).not.toContain('shellfish')
    }
  })

  it('keto recipes stay genuinely low-carb (≤ 15 g/serving)', () => {
    for (const r of SEED_RECIPES.filter((r) => r.dietTags.includes('keto'))) {
      expect(r.nutritionPerServing.carbs, r.id).toBeLessThanOrEqual(15)
    }
  })
})
