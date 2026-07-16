import type {
  Allergen,
  CookFrequency,
  DietTag,
  Goal,
  MealPlan,
  MealType,
  Recipe,
  SkillLevel,
  UserProfile,
  Willingness,
} from '@/data/types'
import type { CalorieTarget, MacroTargets } from '@/core/nutrition'

/**
 * AI-ready provider seam (PRD §6.1).
 *
 * The UI and stores depend ONLY on these interfaces. Today they're backed by
 * RuleBasedRecommendationProvider and StaticNutritionProvider; an
 * AIRecommendationProvider (e.g. Anthropic API) can be swapped in later with
 * zero UI changes. Keep these interfaces transport-agnostic: no Dexie, no
 * React, no fetch types.
 */

/** Everything the recommender may know about the user for one decision. */
export interface RecommendationContext {
  allergies: Allergen[]
  dietTags: DietTag[]
  /** Cuisine filter; empty/undefined = all cuisines. Case-insensitive. */
  cuisines?: string[]
  goal: Goal
  dailyCalorieTarget: number
  /** Daily slice of the budget (weekly slice ÷ 7), in the profile currency. */
  dailyBudget?: number
  skillLevel?: SkillLevel
  willingnessToCook?: Willingness
  cookFrequency?: CookFrequency
  favoriteFoods: string[]
  /** Recipe ids already used in the surrounding plan (variety penalty). */
  usedRecipeIds?: string[]
  /** The meal slot being decided, when scoring for a specific slot. */
  mealType?: MealType
}

export interface ScoredRecipe {
  recipe: Recipe
  /** 0..1 weighted total. */
  score: number
  /** Per-component scores (0..1 each) for explainability/debugging. */
  breakdown: Record<string, number>
}

export interface PlanInput {
  profile: UserProfile
  /** The full candidate pool (typically all recipes from the db). */
  recipes: Recipe[]
  /** ISO date of the plan's Monday. */
  weekStartDate: string
  targetCaloriesPerDay: number
  /** When regenerating: locked meals in here are preserved by day index. */
  previousPlan?: MealPlan
  /** Overrides profile.includeSnacks when provided. */
  includeSnacks?: boolean
  /** Optional cuisine filter for this generation. */
  cuisines?: string[]
}

/** Addresses one meal slot in a plan. snackIndex only applies to 'snack'. */
export interface PlanSlot {
  dayIndex: number
  mealType: MealType
  snackIndex?: number
}

export interface SwapContext extends RecommendationContext {
  /** Pool to draw alternatives from (typically all recipes from the db). */
  candidates: Recipe[]
  /** Max alternatives to return (default 5). */
  limit?: number
}

export interface RecommendationProvider {
  /**
   * Scores candidates against the context, highest first. Implementations
   * MUST apply the hard constraints (allergens, diets, cuisine) before
   * scoring — an unsafe recipe never appears in the output.
   */
  scoreRecipes(candidates: Recipe[], ctx: RecommendationContext): ScoredRecipe[]
  generateWeeklyPlan(input: PlanInput): MealPlan
  /** Top alternatives for one slot under the same constraints. */
  suggestSwap(slot: PlanSlot, plan: MealPlan, ctx: SwapContext): Recipe[]
}

export interface NutritionProvider {
  dailyTarget(
    profile: Pick<UserProfile, 'gender' | 'age' | 'heightCm' | 'weightKg' | 'activityLevel' | 'goal'>,
  ): CalorieTarget
  macroTargets(calories: number, goal: Goal): MacroTargets
}

// ------------------------------------------------------------------ helpers

/** PRD §7.1: weeklyBudgetSlice = monthlyBudget / 4.33. */
export const WEEKS_PER_MONTH = 4.33

export function weeklyBudgetSlice(monthlyBudget: number): number {
  return monthlyBudget / WEEKS_PER_MONTH
}

/** Builds a RecommendationContext from a stored profile. */
export function contextFromProfile(
  profile: UserProfile,
  dailyCalorieTarget: number,
  cuisines?: string[],
): RecommendationContext {
  const dailyBudget =
    profile.monthlyBudget != null && profile.monthlyBudget > 0
      ? weeklyBudgetSlice(profile.monthlyBudget) / 7
      : undefined
  return {
    allergies: profile.allergies,
    dietTags: profile.dietTags,
    cuisines,
    goal: profile.goal,
    dailyCalorieTarget,
    dailyBudget,
    skillLevel: profile.skillLevel,
    willingnessToCook: profile.willingnessToCook,
    cookFrequency: profile.cookFrequency,
    favoriteFoods: profile.favoriteFoods,
  }
}

export type { CalorieTarget, MacroTargets }
