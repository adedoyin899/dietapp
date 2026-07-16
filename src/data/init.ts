import { db, DEFAULT_APP_META } from '@/data/db'
import type { Recipe } from '@/data/types'

export interface RecipeSeed {
  /** Monotonically increasing; bump when the bundled recipe set changes. */
  version: number
  recipes: Recipe[]
}

/** Placeholder until the curated seed dataset lands (next roadmap step). */
export const EMPTY_SEED: RecipeSeed = { version: 0, recipes: [] }

/**
 * First-run / upgrade initialization. Idempotent — safe to call on every
 * app start:
 *  - creates the appMeta row if missing (schemaVersion, seedVersion 0,
 *    theme 'system');
 *  - loads seed recipes only when the bundled seed is newer than what the
 *    database has (seedVersion check), so user-edited or already-seeded
 *    data is never reloaded or duplicated.
 */
export async function ensureInitialized(seed: RecipeSeed = EMPTY_SEED): Promise<void> {
  await db.transaction('rw', [db.appMeta, db.recipes], async () => {
    const meta = (await db.appMeta.get('meta')) ?? { ...DEFAULT_APP_META }
    if (seed.version > meta.seedVersion) {
      await db.recipes.bulkPut(seed.recipes)
      meta.seedVersion = seed.version
    }
    await db.appMeta.put(meta)
  })
}
