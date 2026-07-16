import type { Recipe } from '@/data/types'
import type { RecipeSeed } from '@/data/init'
import { placeholderImage } from '@/data/seed/helpers'
import { validateSeedRecipes } from '@/data/seed/schema'
import { NIGERIAN_RECIPES } from '@/data/seed/recipes.nigerian'
import { INTERNATIONAL_RECIPES } from '@/data/seed/recipes.international'

/**
 * The bundled recipe dataset. Validation runs at module load — a recipe that
 * drifts from the Recipe type crashes the build/tests loudly instead of
 * seeding corrupt data.
 *
 * Bump SEED_VERSION whenever recipes are added or fixed; ensureInitialized
 * only re-imports when the bundled version is newer than the stored one.
 */
export const SEED_VERSION = 1

export const SEED_RECIPES: Recipe[] = validateSeedRecipes(
  [...NIGERIAN_RECIPES, ...INTERNATIONAL_RECIPES].map((recipe) => ({
    ...recipe,
    imageUrl: placeholderImage(recipe.id),
  })),
)

export const RECIPE_SEED: RecipeSeed = {
  version: SEED_VERSION,
  recipes: SEED_RECIPES,
}
