import { recipeContainsAllergen } from '@/core/ruleBasedRecommender'
import type { Allergen, DietTag, Difficulty, MealType, Recipe } from '@/data/types'

/** Browse filters (PRD §4.3). Empty string / null / empty array = "any". */
export interface RecipeFilters {
  search: string
  cuisine: string | ''
  mealType: MealType | ''
  dietTags: DietTag[]
  /** Max prep time in minutes. */
  maxPrepTime: number | null
  difficulty: Difficulty | ''
  /** Max estimated cost per serving. */
  maxCost: number | null
  /** Hide recipes containing the user's allergens. Defaults ON in the UI. */
  allergySafe: boolean
}

export const EMPTY_FILTERS: RecipeFilters = {
  search: '',
  cuisine: '',
  mealType: '',
  dietTags: [],
  maxPrepTime: null,
  difficulty: '',
  maxCost: null,
  allergySafe: true,
}

export function filterRecipes(
  recipes: Recipe[],
  filters: RecipeFilters,
  allergies: Allergen[],
): Recipe[] {
  const query = filters.search.trim().toLowerCase()
  return recipes.filter((recipe) => {
    if (
      query &&
      !recipe.name.toLowerCase().includes(query) &&
      !recipe.tags.some((t) => t.toLowerCase().includes(query))
    ) {
      return false
    }
    if (filters.cuisine && recipe.cuisine !== filters.cuisine) return false
    if (filters.mealType && !recipe.mealTypes.includes(filters.mealType)) return false
    if (filters.dietTags.length > 0 && !filters.dietTags.every((t) => recipe.dietTags.includes(t)))
      return false
    if (filters.maxPrepTime != null && recipe.prepTimeMins > filters.maxPrepTime) return false
    if (filters.difficulty && recipe.difficulty !== filters.difficulty) return false
    if (filters.maxCost != null && recipe.estimatedCostPerServing > filters.maxCost) return false
    if (filters.allergySafe && recipeContainsAllergen(recipe, allergies)) return false
    return true
  })
}

/** Scaled ingredient quantity for display: trims to ≤2 decimals ("583.33", "2"). */
export function formatQuantity(quantity: number): string {
  const rounded = Math.round(quantity * 100) / 100
  return String(rounded)
}
