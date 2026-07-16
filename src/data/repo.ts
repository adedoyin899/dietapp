import { db, DEFAULT_APP_META } from '@/data/db'
import type { AppMeta, MealPlan, PantryItem, Recipe, UserProfile } from '@/data/types'

/**
 * Typed repository layer — the only place the rest of the app touches Dexie.
 * Components/stores import these helpers, never `db` directly.
 */

// ---------- Profile (single local user, id 'primary') ----------

export function getProfile(): Promise<UserProfile | undefined> {
  return db.profile.get('primary')
}

/** Upserts the profile and stamps updatedAt. */
export async function saveProfile(profile: UserProfile): Promise<UserProfile> {
  const stamped: UserProfile = { ...profile, updatedAt: new Date().toISOString() }
  await db.profile.put(stamped)
  return stamped
}

// ---------- Recipes ----------

export function getRecipes(): Promise<Recipe[]> {
  return db.recipes.toArray()
}

export function getRecipeById(id: string): Promise<Recipe | undefined> {
  return db.recipes.get(id)
}

/** Idempotent: bulkPut overwrites rows with matching ids instead of duplicating. */
export async function bulkAddRecipes(recipes: Recipe[]): Promise<void> {
  await db.recipes.bulkPut(recipes)
}

// ---------- Meal plans ----------

export function getPlans(): Promise<MealPlan[]> {
  return db.mealPlans.orderBy('weekStartDate').toArray()
}

export function getPlanById(id: string): Promise<MealPlan | undefined> {
  return db.mealPlans.get(id)
}

export async function savePlan(plan: MealPlan): Promise<void> {
  await db.mealPlans.put(plan)
}

export async function deletePlan(id: string): Promise<void> {
  await db.mealPlans.delete(id)
}

// ---------- Pantry ----------

export function getPantryItems(): Promise<PantryItem[]> {
  return db.pantry.toArray()
}

export async function addPantryItem(item: PantryItem): Promise<void> {
  await db.pantry.put(item)
}

export async function updatePantryItem(
  id: string,
  changes: Partial<Omit<PantryItem, 'id'>>,
): Promise<void> {
  await db.pantry.update(id, changes)
}

export async function removePantryItem(id: string): Promise<void> {
  await db.pantry.delete(id)
}

export async function clearPantry(): Promise<void> {
  await db.pantry.clear()
}

// ---------- App meta ----------

export function getMeta(): Promise<AppMeta | undefined> {
  return db.appMeta.get('meta')
}

export async function saveMeta(meta: AppMeta): Promise<void> {
  await db.appMeta.put(meta)
}

/** Partial update; creates the meta row from defaults if it doesn't exist yet. */
export async function updateMeta(changes: Partial<Omit<AppMeta, 'id'>>): Promise<void> {
  const updated = await db.appMeta.update('meta', changes)
  if (updated === 0) {
    await db.appMeta.put({ ...DEFAULT_APP_META, ...changes })
  }
}

// ---------- Destructive ----------

/** Wipes every table. Callers re-initialize (seed + stores) afterwards. */
export async function resetAllData(): Promise<void> {
  await db.transaction('rw', [db.appMeta, db.profile, db.recipes, db.mealPlans, db.pantry], async () => {
    await Promise.all([
      db.appMeta.clear(),
      db.profile.clear(),
      db.recipes.clear(),
      db.mealPlans.clear(),
      db.pantry.clear(),
    ])
  })
}
