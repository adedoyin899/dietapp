import { z } from 'zod'
import type { Recipe } from '@/data/types'

/**
 * Runtime validation for the seed dataset. Mirrors the Recipe type from
 * data/types.ts exactly; `.strict()` objects also reject unknown keys so
 * schema drift fails loudly instead of silently storing junk.
 */

const nutritionSchema = z
  .object({
    calories: z.number().positive(),
    protein: z.number().nonnegative(),
    carbs: z.number().nonnegative(),
    fat: z.number().nonnegative(),
    fiber: z.number().nonnegative().optional(),
    sugar: z.number().nonnegative().optional(),
    sodium: z.number().nonnegative().optional(),
  })
  .strict()

const ingredientSchema = z
  .object({
    name: z.string().min(1),
    quantity: z.number().positive(),
    unit: z.string().min(1),
    optional: z.boolean().optional(),
    normalizedName: z.string().min(1).optional(),
  })
  .strict()

const DIET_TAGS = [
  'none',
  'vegetarian',
  'vegan',
  'pescatarian',
  'diabetic_friendly',
  'kosher',
  'halal',
  'gluten_free',
  'keto',
  'low_carb',
  'dairy_free',
] as const

const MEAL_TYPES = ['breakfast', 'lunch', 'dinner', 'snack'] as const

export const recipeSchema = z
  .object({
    id: z.string().min(1),
    name: z.string().min(1),
    description: z.string().min(1),
    cuisine: z.string().min(1),
    imageUrl: z.string().url().optional(),
    mealTypes: z.array(z.enum(MEAL_TYPES)).min(1),
    ingredients: z.array(ingredientSchema).min(1),
    steps: z.array(z.string().min(1)).min(1),
    prepTimeMins: z.number().int().nonnegative(),
    cookTimeMins: z.number().int().nonnegative(),
    servings: z.number().int().positive(),
    nutritionPerServing: nutritionSchema,
    dietTags: z.array(z.enum(DIET_TAGS)),
    allergens: z.array(z.string().min(1)),
    estimatedCostPerServing: z.number().positive(),
    costCurrency: z.string().length(3),
    difficulty: z.enum(['easy', 'medium', 'hard']),
    tags: z.array(z.string().min(1)),
  })
  .strict()

/** Compile-time proof that the schema's output satisfies the Recipe type. */
export const recipeSchemaTypecheck: z.ZodType<Recipe> = recipeSchema

/**
 * Validates the full seed. Throws with a readable, path-annotated message on
 * the first structural problem, and rejects duplicate recipe ids.
 */
export function validateSeedRecipes(recipes: unknown): Recipe[] {
  const result = z.array(recipeSchema).min(1).safeParse(recipes)
  if (!result.success) {
    const details = result.error.issues
      .map((issue) => `  [${issue.path.join('.')}] ${issue.message}`)
      .join('\n')
    throw new Error(`Seed recipe validation failed:\n${details}`)
  }

  const seen = new Set<string>()
  for (const recipe of result.data) {
    if (seen.has(recipe.id)) {
      throw new Error(`Seed recipe validation failed: duplicate recipe id "${recipe.id}"`)
    }
    seen.add(recipe.id)
  }

  return result.data
}
