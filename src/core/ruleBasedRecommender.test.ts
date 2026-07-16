import { describe, expect, it } from 'vitest'
import {
  hardFilter,
  matchesCuisine,
  recipeContainsAllergen,
  RuleBasedRecommendationProvider,
  satisfiesDietTags,
} from '@/core/ruleBasedRecommender'
import type { RecommendationContext } from '@/core/providers'
import { SEED_RECIPES } from '@/data/seed'
import type { MealType, Recipe, UserProfile } from '@/data/types'

// ------------------------------------------------------------------ fixtures

let recipeCounter = 0
function makeRecipe(overrides: Partial<Recipe> = {}): Recipe {
  const id = overrides.id ?? `r${recipeCounter++}`
  return {
    id,
    name: `Recipe ${id}`,
    description: 'test',
    cuisine: 'Nigerian',
    mealTypes: ['lunch'],
    ingredients: [{ name: 'Rice', quantity: 100, unit: 'g', normalizedName: 'rice' }],
    steps: ['Cook.'],
    prepTimeMins: 10,
    cookTimeMins: 20,
    servings: 2,
    nutritionPerServing: { calories: 600, protein: 20, carbs: 70, fat: 20 },
    dietTags: [],
    allergens: [],
    estimatedCostPerServing: 500,
    costCurrency: 'NGN',
    difficulty: 'easy',
    tags: [],
    ...overrides,
  }
}

function makeProfile(overrides: Partial<UserProfile> = {}): UserProfile {
  const now = new Date().toISOString()
  return {
    id: 'primary',
    name: 'Test',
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

function makeCtx(overrides: Partial<RecommendationContext> = {}): RecommendationContext {
  return {
    allergies: [],
    dietTags: [],
    goal: 'maintain',
    dailyCalorieTarget: 2000,
    favoriteFoods: [],
    ...overrides,
  }
}

/** A generous pool: 8 recipes per meal type across a calorie spread. */
function makePool(): Recipe[] {
  const pool: Recipe[] = []
  const specs: Array<{ meal: MealType; calories: number[] }> = [
    { meal: 'breakfast', calories: [400, 450, 500, 550, 600, 650, 700, 750] },
    { meal: 'lunch', calories: [550, 600, 650, 700, 750, 800, 850, 900] },
    { meal: 'dinner', calories: [550, 600, 650, 700, 750, 800, 850, 900] },
    { meal: 'snack', calories: [150, 200, 250, 300, 150, 200, 250, 300] },
  ]
  for (const { meal, calories } of specs) {
    calories.forEach((cal, i) => {
      pool.push(
        makeRecipe({
          id: `${meal}-${i}`,
          mealTypes: [meal],
          nutritionPerServing: { calories: cal, protein: 20, carbs: 60, fat: 15 },
        }),
      )
    })
  }
  return pool
}

const provider = new RuleBasedRecommendationProvider()

const allPlannedRecipeIds = (plan: ReturnType<typeof provider.generateWeeklyPlan>) =>
  plan.days.flatMap((d) =>
    [d.breakfast, d.lunch, d.dinner, ...(d.snacks ?? [])]
      .filter((m): m is NonNullable<typeof m> => m != null)
      .map((m) => m.recipeId),
  )

// ---------------------------------------------------------------- hard filters

describe('hard filters', () => {
  it('excludes recipes whose declared allergens match, case-insensitively', () => {
    const unsafe = makeRecipe({ allergens: ['Peanuts'] })
    expect(recipeContainsAllergen(unsafe, ['peanuts'])).toBe(true)
    expect(recipeContainsAllergen(unsafe, ['dairy'])).toBe(false)
  })

  it('catches free-text allergies via ingredient names (defense in depth)', () => {
    const mangoDish = makeRecipe({
      ingredients: [{ name: 'Ripe mangoes', quantity: 2, unit: 'piece', normalizedName: 'mango' }],
    })
    expect(recipeContainsAllergen(mangoDish, ['mango'])).toBe(true)
    expect(recipeContainsAllergen(mangoDish, ['mangoes'])).toBe(true) // plural normalization
  })

  it('knows peanut ↔ groundnut are the same allergen', () => {
    const groundnutDish = makeRecipe({
      ingredients: [{ name: 'Groundnut oil', quantity: 30, unit: 'ml', normalizedName: 'groundnut oil' }],
    })
    expect(recipeContainsAllergen(groundnutDish, ['peanuts'])).toBe(true)
  })

  it('requires every active diet tag; ignores "none"', () => {
    const veganGF = makeRecipe({ dietTags: ['vegan', 'vegetarian', 'gluten_free', 'dairy_free'] })
    expect(satisfiesDietTags(veganGF, ['vegan', 'gluten_free'])).toBe(true)
    expect(satisfiesDietTags(veganGF, ['vegan', 'keto'])).toBe(false)
    expect(satisfiesDietTags(makeRecipe({ dietTags: [] }), ['none'])).toBe(true)
  })

  it('applies the cuisine filter case-insensitively; empty filter = all', () => {
    const italian = makeRecipe({ cuisine: 'Italian' })
    expect(matchesCuisine(italian, ['italian', 'Indian'])).toBe(true)
    expect(matchesCuisine(italian, ['Nigerian'])).toBe(false)
    expect(matchesCuisine(italian, [])).toBe(true)
    expect(matchesCuisine(italian, undefined)).toBe(true)
  })

  it('hardFilter combines all constraints', () => {
    const safe = makeRecipe({ id: 'safe', dietTags: ['vegan', 'vegetarian', 'dairy_free'] })
    const allergenic = makeRecipe({ id: 'bad-allergen', allergens: ['soy'], dietTags: ['vegan', 'vegetarian', 'dairy_free'] })
    const wrongDiet = makeRecipe({ id: 'bad-diet', dietTags: [] })
    const wrongCuisine = makeRecipe({ id: 'bad-cuisine', cuisine: 'Thai', dietTags: ['vegan', 'vegetarian', 'dairy_free'] })
    const result = hardFilter([safe, allergenic, wrongDiet, wrongCuisine], makeCtx({
      allergies: ['soy'],
      dietTags: ['vegan'],
      cuisines: ['Nigerian'],
    }))
    expect(result.map((r) => r.id)).toEqual(['safe'])
  })
})

// ------------------------------------------------------------------- scoring

describe('scoreRecipes', () => {
  it('never returns an unsafe recipe, even when asked to score it', () => {
    const unsafe = makeRecipe({ id: 'unsafe', allergens: ['peanuts'] })
    const safe = makeRecipe({ id: 'safe' })
    const scored = provider.scoreRecipes([unsafe, safe], makeCtx({ allergies: ['peanuts'] }))
    expect(scored.map((s) => s.recipe.id)).toEqual(['safe'])
  })

  it('prefers the cheaper recipe when the budget is tight', () => {
    const cheap = makeRecipe({ id: 'cheap', estimatedCostPerServing: 300 })
    const pricey = makeRecipe({ id: 'pricey', estimatedCostPerServing: 3000 })
    const scored = provider.scoreRecipes([pricey, cheap], makeCtx({ dailyBudget: 1500, mealType: 'lunch' }))
    expect(scored[0]?.recipe.id).toBe('cheap')
    expect(scored[0]?.breakdown.budgetFit).toBe(1)
  })

  it('penalizes recipes above the user skill level', () => {
    const easy = makeRecipe({ id: 'easy', difficulty: 'easy' })
    const hard = makeRecipe({ id: 'hard', difficulty: 'hard' })
    const scored = provider.scoreRecipes([hard, easy], makeCtx({ skillLevel: 'beginner' }))
    expect(scored[0]?.recipe.id).toBe('easy')
    expect(scored.find((s) => s.recipe.id === 'hard')?.breakdown.skillFit).toBe(0)
  })

  it('boosts favorite-food matches', () => {
    const jollof = makeRecipe({ id: 'jollof', name: 'Party Jollof Rice' })
    const other = makeRecipe({ id: 'other', name: 'Plain Porridge', ingredients: [] })
    const scored = provider.scoreRecipes([other, jollof], makeCtx({ favoriteFoods: ['jollof rice'] }))
    expect(scored.find((s) => s.recipe.id === 'jollof')?.breakdown.favoriteFood).toBe(1)
    expect(scored.find((s) => s.recipe.id === 'other')?.breakdown.favoriteFood).toBe(0)
  })

  it('applies the variety penalty for recipes already used', () => {
    const recipe = makeRecipe({ id: 'repeat' })
    const [freshScore] = provider.scoreRecipes([recipe], makeCtx())
    const [usedScore] = provider.scoreRecipes([recipe], makeCtx({ usedRecipeIds: ['repeat'] }))
    expect(usedScore!.score).toBeLessThan(freshScore!.score)
    expect(usedScore!.breakdown.variety).toBe(0.15)
  })
})

// -------------------------------------------------------------------- planner

describe('generateWeeklyPlan', () => {
  const weekStart = '2026-07-20' // a Monday

  it('fills 7 days × 3 meals from the pool (plus snacks when enabled)', () => {
    const plan = provider.generateWeeklyPlan({
      profile: makeProfile({ includeSnacks: true }),
      recipes: makePool(),
      weekStartDate: weekStart,
      targetCaloriesPerDay: 2000,
    })
    expect(plan.days).toHaveLength(7)
    for (const day of plan.days) {
      expect(day.breakfast).toBeDefined()
      expect(day.lunch).toBeDefined()
      expect(day.dinner).toBeDefined()
      expect(day.snacks).toHaveLength(1)
    }
    expect(plan.days[0]?.date).toBe('2026-07-20')
    expect(plan.days[6]?.date).toBe('2026-07-26')
    expect(plan.estimatedWeeklyCost).toBeGreaterThan(0)
  })

  it('NEVER includes an allergen-containing recipe (absolute, over real seed data)', () => {
    const profile = makeProfile({ allergies: ['peanuts', 'gluten', 'dairy'] })
    const plan = provider.generateWeeklyPlan({
      profile,
      recipes: SEED_RECIPES,
      weekStartDate: weekStart,
      targetCaloriesPerDay: 2000,
    })
    const byId = new Map(SEED_RECIPES.map((r) => [r.id, r]))
    const planned = allPlannedRecipeIds(plan)
    expect(planned.length).toBeGreaterThan(0)
    for (const id of planned) {
      const recipe = byId.get(id)!
      expect(recipeContainsAllergen(recipe, profile.allergies), recipe.name).toBe(false)
      for (const allergen of ['peanuts', 'gluten', 'dairy']) {
        expect(recipe.allergens, recipe.name).not.toContain(allergen)
      }
    }
  })

  it('respects every active diet constraint (vegan, over real seed data)', () => {
    const plan = provider.generateWeeklyPlan({
      profile: makeProfile({ dietTags: ['vegan'] }),
      recipes: SEED_RECIPES,
      weekStartDate: weekStart,
      targetCaloriesPerDay: 2000,
    })
    const byId = new Map(SEED_RECIPES.map((r) => [r.id, r]))
    const planned = allPlannedRecipeIds(plan)
    expect(planned.length).toBeGreaterThan(0)
    for (const id of planned) {
      expect(byId.get(id)!.dietTags, byId.get(id)!.name).toContain('vegan')
    }
  })

  it('keeps every day within ±10% of the calorie target when the pool allows', () => {
    const target = 2000
    const plan = provider.generateWeeklyPlan({
      profile: makeProfile(),
      recipes: makePool(),
      weekStartDate: weekStart,
      targetCaloriesPerDay: target,
    })
    const byId = new Map(makePool().map((r) => [r.id, r]))
    for (const day of plan.days) {
      const total = [day.breakfast, day.lunch, day.dinner, ...(day.snacks ?? [])]
        .filter((m): m is NonNullable<typeof m> => m != null)
        .reduce((sum, m) => sum + byId.get(m.recipeId)!.nutritionPerServing.calories * m.servings, 0)
      expect(total, day.date).toBeGreaterThanOrEqual(target * 0.9)
      expect(total, day.date).toBeLessThanOrEqual(target * 1.1)
    }
  })

  it('preserves locked meals through regeneration (and does not mutate the old plan)', () => {
    const pool = makePool()
    const profile = makeProfile()
    const first = provider.generateWeeklyPlan({
      profile,
      recipes: pool,
      weekStartDate: weekStart,
      targetCaloriesPerDay: 2000,
    })
    // The user locks Wednesday's lunch and Friday's dinner.
    first.days[2]!.lunch!.locked = true
    first.days[4]!.dinner!.locked = true
    const lockedLunch = first.days[2]!.lunch!.recipeId
    const lockedDinner = first.days[4]!.dinner!.recipeId
    const snapshot = JSON.parse(JSON.stringify(first))

    const second = provider.generateWeeklyPlan({
      profile,
      recipes: pool,
      weekStartDate: weekStart,
      targetCaloriesPerDay: 2000,
      previousPlan: first,
    })

    expect(second.days[2]!.lunch).toMatchObject({ recipeId: lockedLunch, locked: true })
    expect(second.days[4]!.dinner).toMatchObject({ recipeId: lockedDinner, locked: true })
    expect(first).toEqual(snapshot) // regeneration is non-destructive
    // Unlocked slots are NOT force-kept (they may or may not coincide).
    expect(second.id).not.toBe(first.id)
  })

  it('avoids repeating a recipe within the plan when the pool is big enough', () => {
    const plan = provider.generateWeeklyPlan({
      profile: makeProfile(),
      recipes: makePool(), // 8 options per meal ≥ 7 days
      weekStartDate: weekStart,
      targetCaloriesPerDay: 2000,
    })
    const breakfastIds = plan.days.map((d) => d.breakfast!.recipeId)
    expect(new Set(breakfastIds).size).toBe(breakfastIds.length)
  })

  it('still fills the week by repeating when the pool is too small', () => {
    const tinyPool = [
      makeRecipe({ id: 'only-breakfast', mealTypes: ['breakfast'] }),
      makeRecipe({ id: 'only-lunch', mealTypes: ['lunch'] }),
      makeRecipe({ id: 'only-dinner', mealTypes: ['dinner'] }),
    ]
    const plan = provider.generateWeeklyPlan({
      profile: makeProfile(),
      recipes: tinyPool,
      weekStartDate: weekStart,
      targetCaloriesPerDay: 2000,
    })
    for (const day of plan.days) {
      expect(day.breakfast?.recipeId).toBe('only-breakfast')
      expect(day.lunch?.recipeId).toBe('only-lunch')
      expect(day.dinner?.recipeId).toBe('only-dinner')
    }
  })

  it('leaves slots empty (rather than unsafe) when no recipe passes the filters', () => {
    const plan = provider.generateWeeklyPlan({
      profile: makeProfile({ allergies: ['rice'] }), // pool ingredient is rice
      recipes: [makeRecipe({ id: 'r-rice' })],
      weekStartDate: weekStart,
      targetCaloriesPerDay: 2000,
    })
    for (const day of plan.days) {
      expect(day.breakfast).toBeUndefined()
      expect(day.lunch).toBeUndefined()
      expect(day.dinner).toBeUndefined()
    }
    expect(plan.estimatedWeeklyCost).toBe(0)
  })

  it('snapshots the constraints used (reproducibility)', () => {
    const profile = makeProfile({ dietTags: ['vegan'], allergies: ['soy'], monthlyBudget: 60000 })
    const plan = provider.generateWeeklyPlan({
      profile,
      recipes: SEED_RECIPES,
      weekStartDate: weekStart,
      targetCaloriesPerDay: 1800,
    })
    expect(plan.profileSnapshot).toEqual({
      dietTags: ['vegan'],
      allergies: ['soy'],
      goal: 'maintain',
      skillLevel: undefined,
      monthlyBudget: 60000,
      currency: 'NGN',
    })
  })
})

// -------------------------------------------------------------------- swaps

describe('suggestSwap', () => {
  const weekStart = '2026-07-20'

  it('returns safe, slot-appropriate alternatives excluding the current recipe', () => {
    const pool = makePool()
    const profile = makeProfile()
    const plan = provider.generateWeeklyPlan({
      profile,
      recipes: pool,
      weekStartDate: weekStart,
      targetCaloriesPerDay: 2000,
    })
    const currentId = plan.days[0]!.lunch!.recipeId

    const suggestions = provider.suggestSwap({ dayIndex: 0, mealType: 'lunch' }, plan, {
      ...makeCtx(),
      candidates: pool,
    })

    expect(suggestions.length).toBeGreaterThan(0)
    expect(suggestions.length).toBeLessThanOrEqual(5)
    for (const s of suggestions) {
      expect(s.mealTypes).toContain('lunch')
      expect(s.id).not.toBe(currentId)
    }
  })

  it('never suggests an allergen-containing recipe', () => {
    const pool = [
      ...makePool(),
      makeRecipe({ id: 'peanut-lunch', mealTypes: ['lunch'], allergens: ['peanuts'] }),
    ]
    const plan = provider.generateWeeklyPlan({
      profile: makeProfile({ allergies: ['peanuts'] }),
      recipes: pool,
      weekStartDate: weekStart,
      targetCaloriesPerDay: 2000,
    })
    const suggestions = provider.suggestSwap({ dayIndex: 0, mealType: 'lunch' }, plan, {
      ...makeCtx({ allergies: ['peanuts'] }),
      candidates: pool,
      limit: 100,
    })
    expect(suggestions.some((s) => s.id === 'peanut-lunch')).toBe(false)
  })

  it('respects the limit parameter', () => {
    const pool = makePool()
    const plan = provider.generateWeeklyPlan({
      profile: makeProfile(),
      recipes: pool,
      weekStartDate: weekStart,
      targetCaloriesPerDay: 2000,
    })
    const suggestions = provider.suggestSwap({ dayIndex: 1, mealType: 'dinner' }, plan, {
      ...makeCtx(),
      candidates: pool,
      limit: 2,
    })
    expect(suggestions).toHaveLength(2)
  })
})
