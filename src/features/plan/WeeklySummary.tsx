import { Card } from '@/components/Card'
import { ProgressBar } from '@/components/ProgressBar'
import { Tag } from '@/components/Tag'
import type { CalorieTarget, MacroTargets } from '@/core/providers'
import { MacroSplitChart } from '@/features/plan/MacroSplitChart'
import type { WeekStats } from '@/features/plan/planView'
import { formatMoney } from '@/lib/format'

export interface WeeklySummaryProps {
  stats: WeekStats
  dailyTarget: CalorieTarget
  macroTarget: MacroTargets
  /** Weekly slice of the monthly budget; undefined = no budget set. */
  weeklyBudget: number | undefined
  currency: string
}

export function WeeklySummary({
  stats,
  dailyTarget,
  macroTarget,
  weeklyBudget,
  currency,
}: WeeklySummaryProps) {
  const overBudget = weeklyBudget != null && stats.totalCost > weeklyBudget
  const actualMacros = {
    proteinG: stats.avgMacros.proteinG,
    carbsG: stats.avgMacros.carbsG,
    fatG: stats.avgMacros.fatG,
  }

  return (
    <Card className="mt-6">
      <h2 className="sr-only">Weekly summary</h2>
      <div className="grid gap-6 sm:grid-cols-3">
        <div>
          <p className="text-sm text-text-muted">Avg daily calories</p>
          <p className="mt-1 text-3xl font-bold text-text">
            {stats.avgDailyCalories.toLocaleString()}
          </p>
          <p className="mt-1 text-sm text-text-muted">
            of {dailyTarget.calories.toLocaleString()} kcal target
            {dailyTarget.isEstimate ? ' (estimate)' : ''}
          </p>
        </div>

        <div>
          <p className="mb-2 text-sm text-text-muted">Macro split (avg/day)</p>
          <MacroSplitChart actual={actualMacros} target={macroTarget} />
        </div>

        <div>
          <p className="text-sm text-text-muted">Weekly spend</p>
          <p className="mt-1 text-3xl font-bold text-text">
            {formatMoney(stats.totalCost, currency)}
          </p>
          {weeklyBudget != null ? (
            <>
              <p className="mt-1 text-sm text-text-muted">
                of {formatMoney(weeklyBudget, currency)} weekly budget
              </p>
              <ProgressBar
                className="mt-3"
                label="Weekly budget used"
                value={stats.totalCost}
                max={weeklyBudget}
                tone={overBudget ? 'danger' : 'success'}
              />
              {overBudget && (
                <Tag tone="warning" className="mt-3">
                  Over budget by {formatMoney(stats.totalCost - weeklyBudget, currency)}
                </Tag>
              )}
            </>
          ) : (
            <p className="mt-1 text-sm text-text-muted">No budget set</p>
          )}
        </div>
      </div>
    </Card>
  )
}
