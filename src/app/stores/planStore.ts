import { create } from 'zustand'
import { recommendationProvider } from '@/app/services'
import { useProfileStore } from '@/app/stores/profileStore'
import { contextFromProfile, type PlanSlot } from '@/core/providers'
import { getPlans, getRecipes, savePlan } from '@/data/repo'
import type { MealPlan, MealPlanDay, PlannedMeal, Recipe } from '@/data/types'
import { mondayOfWeek } from '@/lib/date'

function getSlotMeal(day: MealPlanDay, slot: PlanSlot): PlannedMeal | undefined {
  if (slot.mealType === 'snack') return day.snacks?.[slot.snackIndex ?? 0]
  return day[slot.mealType]
}

/** Returns a new plan with `slot` replaced via `update` (immutably). */
function withSlot(
  plan: MealPlan,
  slot: PlanSlot,
  update: (meal: PlannedMeal) => PlannedMeal,
): MealPlan {
  const days = plan.days.map((day, i) => {
    if (i !== slot.dayIndex) return day
    if (slot.mealType === 'snack') {
      const index = slot.snackIndex ?? 0
      const snacks = (day.snacks ?? []).map((s, si) => (si === index ? update(s) : s))
      return { ...day, snacks }
    }
    const current = day[slot.mealType]
    return current ? { ...day, [slot.mealType]: update(current) } : day
  })
  return { ...plan, days }
}

interface PlanState {
  plan: MealPlan | undefined
  loaded: boolean
  generating: boolean
  load: () => Promise<void>
  /** Generates this week's plan; regenerate=true carries locked meals over. */
  generate: (options?: { regenerate?: boolean }) => Promise<void>
  toggleLock: (slot: PlanSlot) => Promise<void>
  applySwap: (slot: PlanSlot, recipeId: string) => Promise<void>
  suggestSwaps: (slot: PlanSlot, limit?: number) => Promise<Recipe[]>
}

export const usePlanStore = create<PlanState>()((set, get) => ({
  plan: undefined,
  loaded: false,
  generating: false,

  load: async () => {
    const plans = await getPlans() // ordered by weekStartDate asc
    set({ plan: plans[plans.length - 1], loaded: true })
  },

  generate: async ({ regenerate = false } = {}) => {
    const { profile, dailyTarget } = useProfileStore.getState()
    if (!profile || !dailyTarget) throw new Error('Cannot generate a plan without a profile')
    set({ generating: true })
    try {
      const recipes = await getRecipes()
      const weekStartDate = mondayOfWeek()
      const previous = get().plan
      const generated = recommendationProvider.generateWeeklyPlan({
        profile,
        recipes,
        weekStartDate,
        targetCaloriesPerDay: dailyTarget.calories,
        previousPlan: regenerate ? previous : undefined,
      })
      // One plan per week: reuse the id when regenerating the same week.
      const plan =
        previous && previous.weekStartDate === weekStartDate
          ? { ...generated, id: previous.id }
          : generated
      await savePlan(plan)
      set({ plan })
    } finally {
      set({ generating: false })
    }
  },

  toggleLock: async (slot) => {
    const plan = get().plan
    if (!plan || !getSlotMeal(plan.days[slot.dayIndex]!, slot)) return
    const next = withSlot(plan, slot, (meal) => ({ ...meal, locked: !meal.locked }))
    await savePlan(next)
    set({ plan: next })
  },

  applySwap: async (slot, recipeId) => {
    const plan = get().plan
    if (!plan || !plan.days[slot.dayIndex]) return
    // Creates the meal when the slot is empty (used by "Add to this week").
    const meal: PlannedMeal = { recipeId, servings: 1, locked: false }
    const days = plan.days.map((day, i) => {
      if (i !== slot.dayIndex) return day
      if (slot.mealType === 'snack') {
        const snacks = [...(day.snacks ?? [])]
        const index = slot.snackIndex ?? 0
        if (index < snacks.length) snacks[index] = meal
        else snacks.push(meal)
        return { ...day, snacks }
      }
      return { ...day, [slot.mealType]: meal }
    })
    const next = { ...plan, days }
    await savePlan(next)
    set({ plan: next })
  },

  suggestSwaps: async (slot, limit = 5) => {
    const plan = get().plan
    const { profile, dailyTarget } = useProfileStore.getState()
    if (!plan || !profile || !dailyTarget) return []
    const candidates = await getRecipes()
    return recommendationProvider.suggestSwap(slot, plan, {
      ...contextFromProfile(profile, dailyTarget.calories),
      candidates,
      limit,
    })
  },
}))
