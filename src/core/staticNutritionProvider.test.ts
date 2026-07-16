import { describe, expect, it } from 'vitest'
import { StaticNutritionProvider } from '@/core/staticNutritionProvider'
import { computeDailyTarget, macroTargets } from '@/core/nutrition'

describe('StaticNutritionProvider', () => {
  const provider = new StaticNutritionProvider()

  it('delegates dailyTarget to core/nutrition (precise path)', () => {
    const profile = {
      gender: 'male' as const,
      age: 30,
      heightCm: 180,
      weightKg: 80,
      activityLevel: 'moderately_active' as const,
      goal: 'weight_loss' as const,
    }
    expect(provider.dailyTarget(profile)).toEqual(computeDailyTarget(profile))
    expect(provider.dailyTarget(profile)).toEqual({ calories: 2259, isEstimate: false })
  })

  it('delegates dailyTarget to the estimate path when body metrics are missing', () => {
    const profile = { goal: 'maintain' as const }
    const result = provider.dailyTarget(profile)
    expect(result.isEstimate).toBe(true)
    expect(result.calories).toBeGreaterThan(0)
  })

  it('delegates macroTargets to core/nutrition', () => {
    expect(provider.macroTargets(2000, 'weight_loss')).toEqual(macroTargets(2000, 'weight_loss'))
    expect(provider.macroTargets(2000, 'weight_loss')).toEqual({
      proteinG: 150,
      carbsG: 200,
      fatG: 67,
    })
  })
})
