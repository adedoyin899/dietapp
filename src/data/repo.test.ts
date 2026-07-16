import Dexie from 'dexie'
import { beforeEach, describe, expect, it } from 'vitest'
import { db, DEFAULT_APP_META, FoodizoDB, SCHEMA_VERSION } from '@/data/db'
import { ensureInitialized, type RecipeSeed } from '@/data/init'
import {
  addPantryItem,
  bulkAddRecipes,
  clearPantry,
  deletePlan,
  getMeta,
  getPantryItems,
  getPlanById,
  getPlans,
  getProfile,
  getRecipeById,
  getRecipes,
  removePantryItem,
  saveMeta,
  savePlan,
  saveProfile,
  updateMeta,
  updatePantryItem,
} from '@/data/repo'
import type { MealPlan, PantryItem, Recipe, UserProfile } from '@/data/types'

function makeRecipe(id: string, overrides: Partial<Recipe> = {}): Recipe {
  return {
    id,
    name: `Recipe ${id}`,
    description: 'Test recipe',
    cuisine: 'Nigerian',
    mealTypes: ['dinner'],
    ingredients: [{ name: 'Rice', quantity: 200, unit: 'g', normalizedName: 'rice' }],
    steps: ['Cook it.'],
    prepTimeMins: 10,
    cookTimeMins: 30,
    servings: 2,
    nutritionPerServing: { calories: 500, protein: 20, carbs: 60, fat: 15 },
    dietTags: ['none'],
    allergens: [],
    estimatedCostPerServing: 800,
    costCurrency: 'NGN',
    difficulty: 'easy',
    tags: ['quick'],
    ...overrides,
  }
}

function makeProfile(overrides: Partial<UserProfile> = {}): UserProfile {
  const now = new Date().toISOString()
  return {
    id: 'primary',
    name: 'Amara',
    favoriteFoods: ['jollof rice'],
    allergies: ['peanuts'],
    dietTags: ['none'],
    goal: 'general_health',
    currency: 'NGN',
    includeSnacks: false,
    onboardingComplete: false,
    createdAt: now,
    updatedAt: now,
    ...overrides,
  }
}

function makePlan(id: string): MealPlan {
  return {
    id,
    weekStartDate: '2026-07-13',
    days: [],
    targetCaloriesPerDay: 2000,
    estimatedWeeklyCost: 15000,
    createdAt: new Date().toISOString(),
    profileSnapshot: {
      dietTags: ['none'],
      allergies: [],
      goal: 'general_health',
      skillLevel: 'beginner',
      monthlyBudget: 60000,
      currency: 'NGN',
    },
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
})

describe('profile repo', () => {
  it('returns undefined before onboarding', async () => {
    expect(await getProfile()).toBeUndefined()
  })

  it('saves and reads back the profile, stamping updatedAt', async () => {
    const stale = '2020-01-01T00:00:00.000Z'
    await saveProfile(makeProfile({ updatedAt: stale }))
    const loaded = await getProfile()
    expect(loaded?.name).toBe('Amara')
    expect(loaded?.updatedAt).not.toBe(stale)
  })
})

describe('recipes repo', () => {
  it('bulk-adds and reads recipes', async () => {
    await bulkAddRecipes([makeRecipe('r1'), makeRecipe('r2')])
    expect(await getRecipes()).toHaveLength(2)
    expect((await getRecipeById('r1'))?.name).toBe('Recipe r1')
  })

  it('bulkAddRecipes is idempotent on ids', async () => {
    await bulkAddRecipes([makeRecipe('r1')])
    await bulkAddRecipes([makeRecipe('r1', { name: 'Updated' })])
    const all = await getRecipes()
    expect(all).toHaveLength(1)
    expect(all[0]?.name).toBe('Updated')
  })
})

describe('meal plan repo', () => {
  it('saves, lists (ordered by week), fetches and deletes plans', async () => {
    await savePlan(makePlan('p1'))
    await savePlan({ ...makePlan('p2'), weekStartDate: '2026-07-06' })
    const plans = await getPlans()
    expect(plans.map((p) => p.id)).toEqual(['p2', 'p1'])
    expect((await getPlanById('p1'))?.targetCaloriesPerDay).toBe(2000)
    await deletePlan('p1')
    expect(await getPlans()).toHaveLength(1)
  })
})

describe('pantry repo', () => {
  const item: PantryItem = {
    id: 'i1',
    name: 'Tomatoes',
    normalizedName: 'tomato',
    addedAt: new Date().toISOString(),
  }

  it('supports add, update, remove and clear', async () => {
    await addPantryItem(item)
    expect(await getPantryItems()).toHaveLength(1)

    await updatePantryItem('i1', { name: 'Roma tomatoes' })
    expect((await getPantryItems())[0]?.name).toBe('Roma tomatoes')

    await removePantryItem('i1')
    expect(await getPantryItems()).toHaveLength(0)

    await addPantryItem(item)
    await addPantryItem({ ...item, id: 'i2', name: 'Onions', normalizedName: 'onion' })
    await clearPantry()
    expect(await getPantryItems()).toHaveLength(0)
  })
})

describe('app meta repo', () => {
  it('saves and reads meta', async () => {
    await saveMeta({ ...DEFAULT_APP_META, theme: 'dark' })
    expect((await getMeta())?.theme).toBe('dark')
  })

  it('updateMeta creates the row from defaults when missing', async () => {
    await updateMeta({ theme: 'light' })
    const meta = await getMeta()
    expect(meta?.theme).toBe('light')
    expect(meta?.schemaVersion).toBe(SCHEMA_VERSION)
  })

  it('updateMeta patches without clobbering other fields', async () => {
    await saveMeta({ ...DEFAULT_APP_META, seedVersion: 3 })
    await updateMeta({ theme: 'dark' })
    const meta = await getMeta()
    expect(meta?.seedVersion).toBe(3)
    expect(meta?.theme).toBe('dark')
  })
})

describe('ensureInitialized (first run + seeding)', () => {
  const seedV1: RecipeSeed = { version: 1, recipes: [makeRecipe('s1'), makeRecipe('s2')] }

  it('creates default meta when the database is empty', async () => {
    await ensureInitialized()
    const meta = await getMeta()
    expect(meta).toMatchObject({
      id: 'meta',
      schemaVersion: SCHEMA_VERSION,
      seedVersion: 0,
      theme: 'system',
    })
    expect(await getRecipes()).toHaveLength(0)
  })

  it('loads seed recipes and records the seed version', async () => {
    await ensureInitialized(seedV1)
    expect(await getRecipes()).toHaveLength(2)
    expect((await getMeta())?.seedVersion).toBe(1)
  })

  it('is idempotent — rerunning the same seed changes nothing', async () => {
    await ensureInitialized(seedV1)
    await ensureInitialized(seedV1)
    expect(await getRecipes()).toHaveLength(2)
    expect((await getMeta())?.seedVersion).toBe(1)
  })

  it('upgrades to a newer seed but never downgrades', async () => {
    await ensureInitialized(seedV1)
    const seedV2: RecipeSeed = { version: 2, recipes: [makeRecipe('s3')] }
    await ensureInitialized(seedV2)
    expect((await getMeta())?.seedVersion).toBe(2)
    expect(await getRecipes()).toHaveLength(3) // s1, s2 kept; s3 added

    await ensureInitialized(seedV1) // stale seed: no-op
    expect((await getMeta())?.seedVersion).toBe(2)
  })

  it('preserves an existing theme choice', async () => {
    await updateMeta({ theme: 'dark' })
    await ensureInitialized(seedV1)
    expect((await getMeta())?.theme).toBe('dark')
  })
})

describe('schema upgrade path', () => {
  it('migrates a v1 database to v2, stamping schemaVersion and keeping data', async () => {
    const TEST_DB = 'foodizo-upgrade-test'
    await Dexie.delete(TEST_DB)

    // Simulate a browser that still holds the v1 schema (appMeta only).
    const legacy = new Dexie(TEST_DB)
    legacy.version(1).stores({ appMeta: 'id' })
    await legacy.table('appMeta').put({ id: 'meta', schemaVersion: 1, seedVersion: 0, theme: 'dark' })
    legacy.close()

    // Opening with the real class runs the v1→v2 upgrade hook.
    const upgraded = new FoodizoDB(TEST_DB)
    const meta = await upgraded.appMeta.get('meta')
    expect(meta?.schemaVersion).toBe(2)
    expect(meta?.theme).toBe('dark') // user data survives the migration
    expect(await upgraded.recipes.count()).toBe(0) // new tables exist
    upgraded.close()
    await Dexie.delete(TEST_DB)
  })
})
