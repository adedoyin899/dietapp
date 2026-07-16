import type { Goal, UserProfile } from '@/data/types'
import type { CalorieTarget, MacroTargets, NutritionProvider } from '@/core/providers'
import { computeDailyTarget, macroTargets } from '@/core/nutrition'

/**
 * NutritionProvider backed by the local formulas in core/nutrition.ts
 * (Mifflin-St Jeor + heuristic fallback). An AI/API-backed provider can
 * replace it behind the same interface.
 */
export class StaticNutritionProvider implements NutritionProvider {
  dailyTarget(
    profile: Pick<UserProfile, 'gender' | 'age' | 'heightCm' | 'weightKg' | 'activityLevel' | 'goal'>,
  ): CalorieTarget {
    return computeDailyTarget(profile)
  }

  macroTargets(calories: number, goal: Goal): MacroTargets {
    return macroTargets(calories, goal)
  }
}

/** Shared singleton — the app's default nutrition provider. */
export const staticNutritionProvider: NutritionProvider = new StaticNutritionProvider()
