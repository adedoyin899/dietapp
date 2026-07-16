import { beforeEach, describe, expect, it } from 'vitest'
import { usePlanStore } from '@/app/stores/planStore'
import { useProfileStore } from '@/app/stores/profileStore'
import { matchRecipes, parsePantryInput } from '@/core/fridgeMatcher'
import { recipeContainsAllergen } from '@/core/ruleBasedRecommender'
import { db } from '@/data/db'
import { ensureInitialized } from '@/data/init'
import { getPlans } from '@/data/repo'
import { RECIPE_SEED, SEED_RECIPES } from '@/data/seed'
import type { MealPlan, UserProfile } from '@/data/types'

/**
 * MVP integration flows over the REAL seed data and the REAL stores
 * (fake IndexedDB): profile → plan generation → constraint guarantees.
 */

const byId = new Map(SEED_RECIPES.map((r) => [r.id, r]))

function plannedRecipeIds(plan: MealPlan): string[] {
  return plan.days.flatMap((d) =>
    [d.breakfast, d.lunch, d.dinner, ...(d.snacks ?? [])]
      .filter((m): m is NonNullable<typeof m> => m != null)
      .map((m) => m.recipeId),
  )
}

function makeProfile(overrides: Partial<UserProfile> = {}): UserProfile {
  const now = new Date().toISOString()
  return {
    id: 'primary',
    name: 'Amara',
    favoriteFoods: [],
    allergies: [],
    dietTags: [],
    goal: 'maintain',
    currency: 'NGN',
    includeSnacks: false,
    onboardingComplete: true,
    createdAt: now,
    updatedAt: now,
    ...overrides,
  }
}

beforeEach(async () => {
  await Promise.all([
    db.appMeta.clear(),
    db.profile.clear(),
    db.recipes.clear(),
    db.mealPlans.clear(),
    db.pantry.clear(),
  ])
  usePlanStore.setState({ plan: undefined, loaded: true, generating: false })
  await ensureInitialized(RECIPE_SEED)
})

describe('integration: onboarding profile → weekly plan', () => {
  it('an allergic, halal, budgeted profile gets a full, constraint-respecting week', async () => {
    await useProfileStore.getState().save(
      makeProfile({
        allergies: ['peanuts', 'shellfish'],
        dietTags: ['halal'],
        monthlyBudget: 120000,
        age: 30,
        gender: 'female',
        heightCm: 165,
        weightKg: 60,
        activityLevel: 'moderately_active',
      }),
    )
    await usePlanStore.getState().generate()
    const plan = usePlanStore.getState().plan!

    const ids = plannedRecipeIds(plan)
    expect(ids.length).toBe(21) // 7 days × 3 meals, fully filled
    for (const id of ids) {
      const recipe = byId.get(id)!
      expect(recipeContainsAllergen(recipe, ['peanuts', 'shellfish']), recipe.name).toBe(false)
      expect(recipe.dietTags, recipe.name).toContain('halal')
    }
    // Persisted, reproducible snapshot
    expect((await getPlans())[0]?.profileSnapshot.allergies).toEqual(['peanuts', 'shellfish'])
  })

  it('daily calories stay within ±10% of the computed target when the pool allows', async () => {
    // Weight-loss profile → target ≈1315 kcal, comfortably reachable from the seed pool.
    await useProfileStore.getState().save(
      makeProfile({
        goal: 'weight_loss',
        age: 30,
        gender: 'female',
        heightCm: 165,
        weightKg: 60,
        activityLevel: 'lightly_active',
      }),
    )
    const target = useProfileStore.getState().dailyTarget!.calories
    await usePlanStore.getState().generate()
    const plan = usePlanStore.getState().plan!
    expect(plan.targetCaloriesPerDay).toBe(target)

    for (const day of plan.days) {
      const total = [day.breakfast, day.lunch, day.dinner]
        .filter((m): m is NonNullable<typeof m> => m != null)
        .reduce((sum, m) => sum + byId.get(m.recipeId)!.nutritionPerServing.calories * m.servings, 0)
      expect(total, day.date).toBeGreaterThanOrEqual(target * 0.9)
      expect(total, day.date).toBeLessThanOrEqual(target * 1.1)
    }
  })
})

describe('integration: swaps keep constraints', () => {
  it('every suggested swap for a vegan + dairy-allergic user is safe', async () => {
    await useProfileStore.getState().save(
      makeProfile({ dietTags: ['vegan'], allergies: ['dairy', 'peanuts'] }),
    )
    await usePlanStore.getState().generate()

    for (const mealType of ['breakfast', 'lunch', 'dinner'] as const) {
      const suggestions = await usePlanStore.getState().suggestSwaps({ dayIndex: 0, mealType }, 10)
      expect(suggestions.length).toBeGreaterThan(0)
      for (const recipe of suggestions) {
        expect(recipe.dietTags, recipe.name).toContain('vegan')
        expect(recipeContainsAllergen(recipe, ['dairy', 'peanuts']), recipe.name).toBe(false)
      }
    }
  })

  it('applying a swap persists and the plan stays fully safe', async () => {
    await useProfileStore.getState().save(makeProfile({ allergies: ['gluten'] }))
    await usePlanStore.getState().generate()

    const [alternative] = await usePlanStore
      .getState()
      .suggestSwaps({ dayIndex: 3, mealType: 'dinner' }, 1)
    await usePlanStore.getState().applySwap({ dayIndex: 3, mealType: 'dinner' }, alternative!.id)

    const stored = (await getPlans())[0]!
    expect(stored.days[3]!.dinner!.recipeId).toBe(alternative!.id)
    for (const id of plannedRecipeIds(stored)) {
      expect(recipeContainsAllergen(byId.get(id)!, ['gluten'])).toBe(false)
    }
  })
})

describe('integration: fridge matching respects allergies', () => {
  it('a peanut-allergic user never sees peanut recipes, even holding peanuts', () => {
    const pantry = parsePantryInput('peanuts, plantain, beef, rice, tomatoes')
    const safe = matchRecipes(pantry, SEED_RECIPES, { allergies: ['peanuts'] })
    expect(safe.length).toBeGreaterThan(0)
    for (const match of safe) {
      expect(recipeContainsAllergen(match.recipe, ['peanuts']), match.recipe.name).toBe(false)
    }
    // Without the constraint the peanut recipes DO match — proving the filter did the work.
    const unsafe = matchRecipes(pantry, SEED_RECIPES, {})
    expect(unsafe.some((m) => m.recipe.allergens.includes('peanuts'))).toBe(true)
  })
})
