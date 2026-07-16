import { describe, expect, it } from 'vitest'
import { SEED_RECIPES } from '@/data/seed'
import { EMPTY_FILTERS, filterRecipes, formatQuantity } from '@/features/recipes/filterRecipes'

const filter = (overrides: Partial<typeof EMPTY_FILTERS>, allergies: string[] = []) =>
  filterRecipes(SEED_RECIPES, { ...EMPTY_FILTERS, ...overrides }, allergies)

describe('filterRecipes', () => {
  it('matches search against name (case-insensitive) and tags', () => {
    expect(filter({ search: 'JOLLOF' }).map((r) => r.id)).toContain('jollof-rice')
    expect(filter({ search: 'street_food' }).length).toBeGreaterThan(0)
    expect(filter({ search: 'zzzz' })).toHaveLength(0)
  })

  it('filters by cuisine, meal type and difficulty', () => {
    expect(filter({ cuisine: 'Italian' }).every((r) => r.cuisine === 'Italian')).toBe(true)
    expect(
      filter({ mealType: 'breakfast' }).every((r) => r.mealTypes.includes('breakfast')),
    ).toBe(true)
    expect(filter({ difficulty: 'hard' }).every((r) => r.difficulty === 'hard')).toBe(true)
  })

  it('requires every selected diet tag', () => {
    const results = filter({ dietTags: ['vegan', 'gluten_free'] })
    expect(results.length).toBeGreaterThan(0)
    for (const r of results) {
      expect(r.dietTags).toContain('vegan')
      expect(r.dietTags).toContain('gluten_free')
    }
  })

  it('applies max prep time and max cost per serving', () => {
    expect(filter({ maxPrepTime: 10 }).every((r) => r.prepTimeMins <= 10)).toBe(true)
    expect(filter({ maxCost: 500 }).every((r) => r.estimatedCostPerServing <= 500)).toBe(true)
  })

  it('allergySafe hides allergen-containing recipes; toggling off shows them', () => {
    const safe = filter({ allergySafe: true }, ['peanuts'])
    expect(safe.some((r) => r.allergens.includes('peanuts'))).toBe(false)
    const unsafe = filter({ allergySafe: false }, ['peanuts'])
    expect(unsafe.some((r) => r.allergens.includes('peanuts'))).toBe(true)
  })
})

describe('formatQuantity', () => {
  it('keeps integers clean and trims decimals to 2 places', () => {
    expect(formatQuantity(500)).toBe('500')
    expect(formatQuantity(583.3333)).toBe('583.33')
    expect(formatQuantity(0.5)).toBe('0.5')
  })
})
