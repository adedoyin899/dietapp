import { useEffect, useMemo, useState } from 'react'
import { SparklesIcon } from '@hugeicons/core-free-icons'
import { nutritionProvider } from '@/app/services'
import { usePlanStore } from '@/app/stores/planStore'
import { useProfileStore } from '@/app/stores/profileStore'
import { Button, Card, Icon, useToast } from '@/components'
import { weeklyBudgetSlice, type PlanSlot } from '@/core/providers'
import { getRecipes } from '@/data/repo'
import type { Recipe } from '@/data/types'
import { DayCard } from '@/features/plan/DayCard'
import { SwapModal } from '@/features/plan/SwapModal'
import { WeeklySummary } from '@/features/plan/WeeklySummary'
import { weekStats } from '@/features/plan/planView'
import { weekdayName } from '@/lib/format'

/**
 * Home / This Week (PRD §8.2). All plan reads/writes go through usePlanStore;
 * every recipe rendered here came out of the hard-filtered plan/swap pipeline,
 * so no user allergen can appear.
 */
export function ThisWeekPage() {
  const toast = useToast()
  const plan = usePlanStore((s) => s.plan)
  const generating = usePlanStore((s) => s.generating)
  const generate = usePlanStore((s) => s.generate)
  const toggleLock = usePlanStore((s) => s.toggleLock)
  const profile = useProfileStore((s) => s.profile)
  const dailyTarget = useProfileStore((s) => s.dailyTarget)

  const [recipesById, setRecipesById] = useState<Map<string, Recipe>>(new Map())
  const [swapTarget, setSwapTarget] = useState<{ slot: PlanSlot; label: string } | null>(null)

  useEffect(() => {
    void getRecipes().then((all) => setRecipesById(new Map(all.map((r) => [r.id, r]))))
  }, [])

  const stats = useMemo(
    () => (plan && recipesById.size > 0 ? weekStats(plan, recipesById) : undefined),
    [plan, recipesById],
  )
  const macroTarget = useMemo(
    () =>
      dailyTarget && profile
        ? nutritionProvider.macroTargets(dailyTarget.calories, profile.goal)
        : undefined,
    [dailyTarget, profile],
  )

  if (!profile || !dailyTarget) return null // guard ensures this can't happen

  const weeklyBudget =
    profile.monthlyBudget != null && profile.monthlyBudget > 0
      ? Math.round(weeklyBudgetSlice(profile.monthlyBudget))
      : undefined
  const dailyBudget = weeklyBudget != null ? weeklyBudget / 7 : undefined

  const onGenerate = async (regenerate: boolean) => {
    try {
      await generate({ regenerate })
      toast({
        tone: 'success',
        title: regenerate ? 'Week regenerated' : 'Your week is ready',
        description: regenerate ? 'Locked meals stayed right where they were.' : undefined,
      })
    } catch {
      toast({ tone: 'error', title: 'Could not generate a plan', description: 'Please try again.' })
    }
  }

  const openSwap = (slot: PlanSlot) => {
    if (!plan) return
    const day = plan.days[slot.dayIndex]
    const label = day ? `${slot.mealType} on ${weekdayName(day.date)}` : slot.mealType
    setSwapTarget({ slot, label })
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-text">This Week</h1>
          <p className="mt-1 text-sm text-text-muted">
            Daily target: {dailyTarget.calories.toLocaleString()} kcal
            {dailyTarget.isEstimate ? ' (estimate)' : ''}
          </p>
        </div>
        {plan && (
          <Button variant="ghost" loading={generating} onClick={() => void onGenerate(true)}>
            Regenerate week
          </Button>
        )}
      </div>

      {!plan ? (
        <Card className="mt-8 flex flex-col items-center gap-4 py-12 text-center">
          <span className="text-primary">
            <Icon icon={SparklesIcon} size={48} />
          </span>
          <div>
            <p className="text-lg font-semibold text-text">Let's plan your week</p>
            <p className="mt-1 text-text-muted">
              Seven days of meals matched to your goal, budget and taste.
            </p>
          </div>
          <Button loading={generating} onClick={() => void onGenerate(false)}>
            Generate my week
          </Button>
        </Card>
      ) : (
        <>
          {stats && macroTarget && (
            <WeeklySummary
              stats={stats}
              dailyTarget={dailyTarget}
              macroTarget={macroTarget}
              weeklyBudget={weeklyBudget}
              currency={profile.currency}
            />
          )}

          {/* The one orchestrated moment: staggered reveal on (re)generation.
              Keyed by createdAt so a fresh plan re-runs it; reduced-motion
              users get an instant render (global kill switch + motion-safe). */}
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {plan.days.map((day, dayIndex) => (
              <DayCard
                key={`${plan.createdAt}-${day.date}`}
                day={day}
                dayIndex={dayIndex}
                recipesById={recipesById}
                targetCalories={plan.targetCaloriesPerDay}
                dailyBudget={dailyBudget}
                currency={profile.currency}
                onToggleLock={(slot) => void toggleLock(slot)}
                onSwap={openSwap}
                className="motion-safe:animate-[fade-up_300ms_ease-out_both]"
                style={{ animationDelay: `${dayIndex * 60}ms` }}
              />
            ))}
          </div>
        </>
      )}

      <SwapModal
        slot={swapTarget?.slot ?? null}
        slotLabel={swapTarget?.label ?? ''}
        onClose={() => setSwapTarget(null)}
      />
    </div>
  )
}
