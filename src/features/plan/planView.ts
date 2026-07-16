import { scaleNutrition, sumNutrition } from '@/core/nutrition'
import type { MealPlan, MealPlanDay, Nutrition, PlannedMeal, Recipe } from '@/data/types'

/** View-layer roll-ups for the This Week screen — pure and unit-testable. */

export function plannedMealsOf(day: MealPlanDay): PlannedMeal[] {
  return [day.breakfast, day.lunch, day.dinner, ...(day.snacks ?? [])].filter(
    (m): m is PlannedMeal => m != null,
  )
}

export function dayNutrition(day: MealPlanDay, recipesById: Map<string, Recipe>): Nutrition {
  return sumNutrition(
    plannedMealsOf(day).flatMap((meal) => {
      const recipe = recipesById.get(meal.recipeId)
      return recipe ? [scaleNutrition(recipe.nutritionPerServing, meal.servings)] : []
    }),
  )
}

export function dayCost(day: MealPlanDay, recipesById: Map<string, Recipe>): number {
  return plannedMealsOf(day).reduce((sum, meal) => {
    const recipe = recipesById.get(meal.recipeId)
    return sum + (recipe ? recipe.estimatedCostPerServing * meal.servings : 0)
  }, 0)
}

export interface WeekStats {
  avgDailyCalories: number
  totalCost: number
  /** Average per-day macro grams across the week. */
  avgMacros: { proteinG: number; carbsG: number; fatG: number }
}

export function weekStats(plan: MealPlan, recipesById: Map<string, Recipe>): WeekStats {
  const perDay = plan.days.map((day) => dayNutrition(day, recipesById))
  const daysCount = Math.max(plan.days.length, 1)
  const total = sumNutrition(perDay)
  return {
    avgDailyCalories: Math.round(total.calories / daysCount),
    totalCost: Math.round(plan.days.reduce((sum, d) => sum + dayCost(d, recipesById), 0)),
    avgMacros: {
      proteinG: Math.round(total.protein / daysCount),
      carbsG: Math.round(total.carbs / daysCount),
      fatG: Math.round(total.fat / daysCount),
    },
  }
}
