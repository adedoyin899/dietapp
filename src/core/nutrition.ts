import type { ActivityLevel, Gender, Goal, Nutrition, UserProfile } from '@/data/types'

/**
 * Nutrition math — pure, framework-agnostic functions (PRD §6.3).
 * No React, no Dexie, no I/O. Everything here is deterministic and
 * unit-tested; UI layers call these via stores/components.
 */

/** Physiologic floor: never recommend below this (safety clamp). */
export const MIN_DAILY_CALORIES = 1200

/** Inputs are clamped to plausible human ranges before computing. */
const AGE_RANGE = { min: 10, max: 120 }
const HEIGHT_RANGE = { min: 100, max: 250 } // cm
const WEIGHT_RANGE = { min: 30, max: 300 } // kg

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max)

export interface CalorieTarget {
  calories: number
  /** True when derived from the age/gender/activity heuristic instead of body metrics. */
  isEstimate: boolean
}

export interface MacroTargets {
  proteinG: number
  carbsG: number
  fatG: number
}

// ---------------------------------------------------------------- BMR / TDEE

/**
 * Mifflin-St Jeor basal metabolic rate.
 *   male:   10w + 6.25h − 5a + 5
 *   female: 10w + 6.25h − 5a − 161
 * For non-binary / undisclosed gender the two constants are averaged (−78),
 * a common inclusive convention.
 */
export function mifflinStJeorBMR(
  gender: Gender,
  age: number,
  heightCm: number,
  weightKg: number,
): number {
  const a = clamp(age, AGE_RANGE.min, AGE_RANGE.max)
  const h = clamp(heightCm, HEIGHT_RANGE.min, HEIGHT_RANGE.max)
  const w = clamp(weightKg, WEIGHT_RANGE.min, WEIGHT_RANGE.max)
  const base = 10 * w + 6.25 * h - 5 * a
  const constant = gender === 'male' ? 5 : gender === 'female' ? -161 : -78
  return Math.round(base + constant)
}

const ACTIVITY_FACTORS: Record<ActivityLevel, number> = {
  sedentary: 1.2,
  lightly_active: 1.375,
  moderately_active: 1.55,
  very_active: 1.725,
  athlete: 1.9,
}

export function activityFactor(level: ActivityLevel): number {
  return ACTIVITY_FACTORS[level]
}

/** Total daily energy expenditure. */
export function tdee(bmr: number, level: ActivityLevel): number {
  return Math.round(bmr * activityFactor(level))
}

// ------------------------------------------------------------ goal adjustment

/** kcal/day adjustment per goal (PRD: −500 loss, +300–500 gain → +400 midpoint). */
const GOAL_ADJUSTMENTS: Record<Goal, number> = {
  general_health: 0,
  weight_loss: -500,
  weight_gain: 400,
  fitness: 300,
  maintain: 0,
}

export function goalAdjustedTarget(tdeeCalories: number, goal: Goal): number {
  return Math.max(Math.round(tdeeCalories + GOAL_ADJUSTMENTS[goal]), MIN_DAILY_CALORIES)
}

// ------------------------------------------------------------------ heuristic

/**
 * Fallback when height/weight are unknown: a guideline-style base intake by
 * gender, adjusted for age band and activity, then goal-adjusted. Always
 * flagged isEstimate so the UI can label it "estimate".
 */
export function estimateCalorieBandWithoutBodyMetrics(
  age: number | undefined,
  gender: Gender | undefined,
  activityLevel: ActivityLevel | undefined,
  goal: Goal,
): CalorieTarget {
  const base = gender === 'male' ? 2400 : gender === 'female' ? 1900 : 2150

  const a = clamp(age ?? 30, AGE_RANGE.min, AGE_RANGE.max)
  const ageOffset = a < 19 ? 100 : a <= 30 ? 0 : a <= 50 ? -100 : -250

  const activityOffset: Record<ActivityLevel, number> = {
    sedentary: -300,
    lightly_active: -100,
    moderately_active: 0,
    very_active: 200,
    athlete: 400,
  }
  const activity = activityOffset[activityLevel ?? 'moderately_active']

  const calories = Math.max(
    Math.round(base + ageOffset + activity + GOAL_ADJUSTMENTS[goal]),
    MIN_DAILY_CALORIES,
  )
  return { calories, isEstimate: true }
}

// -------------------------------------------------------------- daily target

/**
 * PRD §6.3: with height + weight (+ age) present → Mifflin-St Jeor → TDEE →
 * goal adjustment. Otherwise the heuristic band, flagged as an estimate.
 * Missing gender falls back to the neutral constant; missing activity level
 * falls back to moderately_active.
 */
export function computeDailyTarget(
  profile: Pick<
    UserProfile,
    'gender' | 'age' | 'heightCm' | 'weightKg' | 'activityLevel' | 'goal'
  >,
): CalorieTarget {
  const { gender, age, heightCm, weightKg, activityLevel, goal } = profile

  if (heightCm != null && weightKg != null && age != null) {
    const bmr = mifflinStJeorBMR(gender ?? 'prefer_not_to_say', age, heightCm, weightKg)
    const expenditure = tdee(bmr, activityLevel ?? 'moderately_active')
    return { calories: goalAdjustedTarget(expenditure, goal), isEstimate: false }
  }

  return estimateCalorieBandWithoutBodyMetrics(age, gender, activityLevel, goal)
}

// ------------------------------------------------------------------- macros

/** Macro split (% of calories) per goal. Protein/carbs 4 kcal/g, fat 9. */
const MACRO_SPLITS: Record<Goal, { protein: number; carbs: number; fat: number }> = {
  general_health: { protein: 0.2, carbs: 0.5, fat: 0.3 },
  weight_loss: { protein: 0.3, carbs: 0.4, fat: 0.3 },
  weight_gain: { protein: 0.2, carbs: 0.55, fat: 0.25 },
  fitness: { protein: 0.3, carbs: 0.45, fat: 0.25 },
  maintain: { protein: 0.2, carbs: 0.5, fat: 0.3 },
}

export function macroTargets(calories: number, goal: Goal): MacroTargets {
  const split = MACRO_SPLITS[goal]
  return {
    proteinG: Math.round((calories * split.protein) / 4),
    carbsG: Math.round((calories * split.carbs) / 4),
    fatG: Math.round((calories * split.fat) / 9),
  }
}

// ------------------------------------------------------------------ roll-ups

const round1 = (n: number) => Math.round(n * 10) / 10

/**
 * Sums nutrition entries (e.g. the meals of a day or week). Optional fields
 * (fiber/sugar/sodium) are treated as 0 when absent and always present in
 * the result, so roll-up consumers never branch on undefined.
 */
export function sumNutrition(meals: Nutrition[]): Nutrition {
  const total: Required<Nutrition> = {
    calories: 0,
    protein: 0,
    carbs: 0,
    fat: 0,
    fiber: 0,
    sugar: 0,
    sodium: 0,
  }
  for (const meal of meals) {
    total.calories += meal.calories
    total.protein += meal.protein
    total.carbs += meal.carbs
    total.fat += meal.fat
    total.fiber += meal.fiber ?? 0
    total.sugar += meal.sugar ?? 0
    total.sodium += meal.sodium ?? 0
  }
  return {
    calories: round1(total.calories),
    protein: round1(total.protein),
    carbs: round1(total.carbs),
    fat: round1(total.fat),
    fiber: round1(total.fiber),
    sugar: round1(total.sugar),
    sodium: round1(total.sodium),
  }
}

/**
 * Scales per-serving nutrition to a planned serving count.
 * Optional fields stay undefined if the source doesn't define them.
 */
export function scaleNutrition(nutritionPerServing: Nutrition, servings: number): Nutrition {
  const s = Math.max(servings, 0)
  const scaled: Nutrition = {
    calories: round1(nutritionPerServing.calories * s),
    protein: round1(nutritionPerServing.protein * s),
    carbs: round1(nutritionPerServing.carbs * s),
    fat: round1(nutritionPerServing.fat * s),
  }
  if (nutritionPerServing.fiber != null) scaled.fiber = round1(nutritionPerServing.fiber * s)
  if (nutritionPerServing.sugar != null) scaled.sugar = round1(nutritionPerServing.sugar * s)
  if (nutritionPerServing.sodium != null) scaled.sodium = round1(nutritionPerServing.sodium * s)
  return scaled
}
