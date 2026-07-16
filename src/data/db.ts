import Dexie, { type EntityTable } from 'dexie'
import type { AppMeta, MealPlan, PantryItem, Recipe, UserProfile } from '@/data/types'

/**
 * Bump this when the Dexie schema changes, add a matching this.version(n)
 * block below, and migrate data in its .upgrade() hook.
 * NEVER edit or remove an existing version block — browsers in the wild
 * hold databases at every historical version.
 */
export const SCHEMA_VERSION = 2

/**
 * Foodizo IndexedDB database.
 * NOTE: the build prompt called this database "productport" — that name is
 * a template leftover from another project. The db shipped (and persists in
 * users' browsers) as "foodizo"; renaming would orphan existing data.
 *
 * v1: appMeta only (theme persistence).
 * v2: profile, recipes, mealPlans, pantry.
 */
export class FoodizoDB extends Dexie {
  appMeta!: EntityTable<AppMeta, 'id'>
  profile!: EntityTable<UserProfile, 'id'>
  recipes!: EntityTable<Recipe, 'id'>
  mealPlans!: EntityTable<MealPlan, 'id'>
  pantry!: EntityTable<PantryItem, 'id'>

  // name is injectable so upgrade paths can be tested against scratch dbs
  constructor(name = 'foodizo') {
    super(name)

    this.version(1).stores({
      appMeta: 'id',
    })

    // Only indexed fields are listed; full objects are stored regardless.
    // `*field` = multiEntry index over an array (used by browse filters).
    this.version(2)
      .stores({
        appMeta: 'id',
        profile: 'id',
        recipes: 'id, name, cuisine, difficulty, *mealTypes, *dietTags',
        mealPlans: 'id, weekStartDate',
        pantry: 'id, normalizedName',
      })
      .upgrade(async (tx) => {
        // v1 → v2: stamp the new schema version on existing meta rows.
        await tx.table('appMeta').where('id').equals('meta').modify({ schemaVersion: 2 })
      })

    // Upgrade path stub for the next schema change:
    // this.version(3)
    //   .stores({ ...only tables whose indexes change... })
    //   .upgrade(async (tx) => { ...migrate data, bump schemaVersion... })
  }
}

export const db = new FoodizoDB()

export const DEFAULT_APP_META: AppMeta = {
  id: 'meta',
  schemaVersion: SCHEMA_VERSION,
  seedVersion: 0,
  theme: 'system',
}
