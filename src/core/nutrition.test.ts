import { describe, expect, it } from 'vitest'
import {
  activityFactor,
  computeDailyTarget,
  estimateCalorieBandWithoutBodyMetrics,
  goalAdjustedTarget,
  macroTargets,
  mifflinStJeorBMR,
  MIN_DAILY_CALORIES,
  scaleNutrition,
  sumNutrition,
  tdee,
} from '@/core/nutrition'
import type { Nutrition } from '@/data/types'

describe('mifflinStJeorBMR', () => {
  it('computes the textbook male value', () => {
    // 10*80 + 6.25*180 − 5*30 + 5 = 1780
    expect(mifflinStJeorBMR('male', 30, 180, 80)).toBe(1780)
  })

  it('computes the textbook female value', () => {
    // 10*65 + 6.25*165 − 5*40 − 161 = 1320.25 → 1320
    expect(mifflinStJeorBMR('female', 40, 165, 65)).toBe(1320)
  })

  it('uses the averaged constant for non-binary / undisclosed gender', () => {
    const male = mifflinStJeorBMR('male', 30, 180, 80)
    const female = mifflinStJeorBMR('female', 30, 180, 80)
    const neutral = mifflinStJeorBMR('non_binary', 30, 180, 80)
    expect(neutral).toBe(Math.round((male + female) / 2))
    expect(mifflinStJeorBMR('prefer_not_to_say', 30, 180, 80)).toBe(neutral)
  })

  it('clamps absurd inputs into plausible ranges', () => {
    const extremeAge = mifflinStJeorBMR('male', 999, 180, 80)
    expect(extremeAge).toBe(mifflinStJeorBMR('male', 120, 180, 80))
    const tinyHeight = mifflinStJeorBMR('male', 30, 5, 80)
    expect(tinyHeight).toBe(mifflinStJeorBMR('male', 30, 100, 80))
    expect(mifflinStJeorBMR('female', 25, 160, 2000)).toBe(mifflinStJeorBMR('female', 25, 160, 300))
  })
})

describe('activityFactor / tdee', () => {
  it('maps every level to its standard multiplier', () => {
    expect(activityFactor('sedentary')).toBe(1.2)
    expect(activityFactor('lightly_active')).toBe(1.375)
    expect(activityFactor('moderately_active')).toBe(1.55)
    expect(activityFactor('very_active')).toBe(1.725)
    expect(activityFactor('athlete')).toBe(1.9)
  })

  it('computes TDEE from BMR', () => {
    expect(tdee(1780, 'moderately_active')).toBe(Math.round(1780 * 1.55)) // 2759
    expect(tdee(1780, 'sedentary')).toBe(2136)
  })
})

describe('goalAdjustedTarget', () => {
  it('applies the PRD adjustments', () => {
    expect(goalAdjustedTarget(2759, 'weight_loss')).toBe(2259)
    expect(goalAdjustedTarget(2759, 'weight_gain')).toBe(3159)
    expect(goalAdjustedTarget(2759, 'fitness')).toBe(3059)
    expect(goalAdjustedTarget(2759, 'maintain')).toBe(2759)
    expect(goalAdjustedTarget(2759, 'general_health')).toBe(2759)
  })

  it('never goes below the safety floor', () => {
    expect(goalAdjustedTarget(1500, 'weight_loss')).toBe(MIN_DAILY_CALORIES)
    expect(goalAdjustedTarget(800, 'maintain')).toBe(MIN_DAILY_CALORIES)
  })
})

describe('estimateCalorieBandWithoutBodyMetrics', () => {
  it('always flags the result as an estimate', () => {
    const result = estimateCalorieBandWithoutBodyMetrics(30, 'female', 'moderately_active', 'maintain')
    expect(result.isEstimate).toBe(true)
    expect(result.calories).toBeGreaterThan(0)
  })

  it('differs by gender and activity in the expected direction', () => {
    const f = estimateCalorieBandWithoutBodyMetrics(30, 'female', 'moderately_active', 'maintain')
    const m = estimateCalorieBandWithoutBodyMetrics(30, 'male', 'moderately_active', 'maintain')
    expect(m.calories).toBeGreaterThan(f.calories)

    const sedentary = estimateCalorieBandWithoutBodyMetrics(30, 'male', 'sedentary', 'maintain')
    const athlete = estimateCalorieBandWithoutBodyMetrics(30, 'male', 'athlete', 'maintain')
    expect(athlete.calories).toBeGreaterThan(sedentary.calories)
  })

  it('reduces the target with age', () => {
    const young = estimateCalorieBandWithoutBodyMetrics(25, 'male', 'moderately_active', 'maintain')
    const older = estimateCalorieBandWithoutBodyMetrics(65, 'male', 'moderately_active', 'maintain')
    expect(older.calories).toBeLessThan(young.calories)
  })

  it('tolerates missing age/gender/activity with sensible defaults', () => {
    const result = estimateCalorieBandWithoutBodyMetrics(undefined, undefined, undefined, 'maintain')
    expect(result.calories).toBe(2150) // neutral base, age 30, moderate activity
    expect(result.isEstimate).toBe(true)
  })

  it('respects goal adjustment and the calorie floor', () => {
    const loss = estimateCalorieBandWithoutBodyMetrics(30, 'female', 'sedentary', 'weight_loss')
    // 1900 − 300 (sedentary) − 500 (loss) = 1100 → clamped to 1200
    expect(loss.calories).toBe(MIN_DAILY_CALORIES)
  })
})

describe('computeDailyTarget', () => {
  it('uses Mifflin-St Jeor when height, weight and age are present', () => {
    const result = computeDailyTarget({
      gender: 'male',
      age: 30,
      heightCm: 180,
      weightKg: 80,
      activityLevel: 'moderately_active',
      goal: 'weight_loss',
    })
    expect(result).toEqual({ calories: 2259, isEstimate: false })
  })

  it('falls back to the estimate when weight is missing', () => {
    const result = computeDailyTarget({
      gender: 'male',
      age: 30,
      heightCm: 180,
      weightKg: undefined,
      activityLevel: 'moderately_active',
      goal: 'maintain',
    })
    expect(result.isEstimate).toBe(true)
  })

  it('falls back to the estimate when age is missing (BMR needs age)', () => {
    const result = computeDailyTarget({
      gender: 'female',
      age: undefined,
      heightCm: 165,
      weightKg: 60,
      activityLevel: 'lightly_active',
      goal: 'general_health',
    })
    expect(result.isEstimate).toBe(true)
  })

  it('handles missing gender and activity in the precise path', () => {
    const result = computeDailyTarget({
      gender: undefined,
      age: 30,
      heightCm: 180,
      weightKg: 80,
      activityLevel: undefined,
      goal: 'maintain',
    })
    expect(result.isEstimate).toBe(false)
    // neutral BMR 1697 × 1.55 = 2630
    expect(result.calories).toBe(2630)
  })
})

describe('macroTargets', () => {
  it('splits calories per goal with correct kcal-per-gram math', () => {
    const targets = macroTargets(2000, 'weight_loss') // 30/40/30
    expect(targets).toEqual({ proteinG: 150, carbsG: 200, fatG: 67 })
  })

  it('macro energy adds back up to roughly the calorie target', () => {
    for (const goal of ['general_health', 'weight_loss', 'weight_gain', 'fitness', 'maintain'] as const) {
      const t = macroTargets(2400, goal)
      const kcal = t.proteinG * 4 + t.carbsG * 4 + t.fatG * 9
      expect(Math.abs(kcal - 2400)).toBeLessThan(24) // within 1%
    }
  })
})

describe('sumNutrition', () => {
  const meal = (calories: number, extras?: Partial<Nutrition>): Nutrition => ({
    calories,
    protein: 10,
    carbs: 20,
    fat: 5,
    ...extras,
  })

  it('returns zeros for an empty day', () => {
    expect(sumNutrition([])).toEqual({
      calories: 0,
      protein: 0,
      carbs: 0,
      fat: 0,
      fiber: 0,
      sugar: 0,
      sodium: 0,
    })
  })

  it('sums macros and treats missing optionals as zero', () => {
    const total = sumNutrition([
      meal(500, { fiber: 5, sugar: 8, sodium: 400 }),
      meal(300), // no optionals
      meal(200, { fiber: 2.5 }),
    ])
    expect(total.calories).toBe(1000)
    expect(total.protein).toBe(30)
    expect(total.fiber).toBe(7.5)
    expect(total.sugar).toBe(8)
    expect(total.sodium).toBe(400)
  })
})

describe('scaleNutrition', () => {
  const perServing: Nutrition = { calories: 400, protein: 20, carbs: 50, fat: 10, fiber: 4, sodium: 600 }

  it('scales all present fields', () => {
    expect(scaleNutrition(perServing, 2.5)).toEqual({
      calories: 1000,
      protein: 50,
      carbs: 125,
      fat: 25,
      fiber: 10,
      sodium: 1500,
    })
  })

  it('leaves absent optional fields absent', () => {
    const scaled = scaleNutrition({ calories: 100, protein: 5, carbs: 10, fat: 2 }, 2)
    expect(scaled.fiber).toBeUndefined()
    expect(scaled.sugar).toBeUndefined()
    expect(scaled.sodium).toBeUndefined()
  })

  it('clamps negative serving counts to zero', () => {
    expect(scaleNutrition(perServing, -3).calories).toBe(0)
  })
})
