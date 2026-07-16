import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Card } from '@/components/Card'
import { scaleNutrition } from '@/core/nutrition'
import type { Nutrition } from '@/data/types'

/**
 * Per-serving nutrition with a single 100%-stacked macro composition bar.
 * Same validated --chart-1/2/3 categorical slots as the weekly chart
 * (see globals.css); identity via the legend rows (text tokens + dots) and
 * 2px surface gaps between segments — never color alone.
 */

const MACROS = [
  { key: 'protein', label: 'Protein', token: 'var(--chart-1)', kcalPerG: 4 },
  { key: 'carbs', label: 'Carbs', token: 'var(--chart-2)', kcalPerG: 4 },
  { key: 'fat', label: 'Fat', token: 'var(--chart-3)', kcalPerG: 9 },
] as const

function ChartTooltip({
  active,
  payload,
}: {
  active?: boolean
  payload?: Array<{ name?: string; value?: number }>
}) {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-md border border-border bg-surface p-3 text-sm shadow-2">
      {payload.map((entry) => (
        <p key={entry.name} className="text-text-muted">
          {entry.name}: <span className="text-text">{entry.value}%</span>
        </p>
      ))}
    </div>
  )
}

export interface NutritionPanelProps {
  nutritionPerServing: Nutrition
  /** Currently selected serving count, for the total line. */
  servings: number
}

export function NutritionPanel({ nutritionPerServing, servings }: NutritionPanelProps) {
  const n = nutritionPerServing
  const kcal = { protein: n.protein * 4, carbs: n.carbs * 4, fat: n.fat * 9 }
  const totalKcal = Math.max(kcal.protein + kcal.carbs + kcal.fat, 1)
  const shares = {
    protein: Math.round((kcal.protein / totalKcal) * 100),
    carbs: Math.round((kcal.carbs / totalKcal) * 100),
    fat: Math.round((kcal.fat / totalKcal) * 100),
  }
  const grams = { protein: n.protein, carbs: n.carbs, fat: n.fat }
  const total = scaleNutrition(n, servings)

  return (
    <Card>
      <h2 className="font-semibold text-text">Nutrition per serving</h2>
      <p className="mt-1 text-3xl font-bold text-text">
        {n.calories} <span className="text-base font-medium text-text-muted">kcal</span>
      </p>

      <div className="mt-3 h-8" aria-hidden="true">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={[{ name: 'macros', ...shares }]}
            layout="vertical"
            margin={{ top: 0, right: 0, bottom: 0, left: 0 }}
          >
            <XAxis type="number" domain={[0, 100]} hide />
            <YAxis type="category" dataKey="name" hide />
            <Tooltip content={<ChartTooltip />} cursor={{ fill: 'var(--divider)' }} />
            {MACROS.map((macro, i) => (
              <Bar
                key={macro.key}
                dataKey={macro.key}
                name={macro.label}
                stackId="m"
                fill={macro.token}
                stroke="var(--surface)"
                strokeWidth={2}
                barSize={16}
                radius={i === 0 ? [4, 0, 0, 4] : i === MACROS.length - 1 ? [0, 4, 4, 0] : 0}
              />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>

      <ul className="mt-2 flex flex-col gap-1 text-sm">
        {MACROS.map((macro) => (
          <li key={macro.key} className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className="h-2 w-2 shrink-0 rounded-full"
              style={{ background: macro.token }}
            />
            <span className="text-text-muted">
              {macro.label}:{' '}
              <span className="font-medium text-text">
                {grams[macro.key]} g · {shares[macro.key]}%
              </span>
            </span>
          </li>
        ))}
      </ul>

      <dl className="mt-4 grid grid-cols-3 gap-2 border-t border-divider pt-3 text-sm">
        <div>
          <dt className="text-text-muted">Fiber</dt>
          <dd className="font-medium text-text">{n.fiber ?? '—'} g</dd>
        </div>
        <div>
          <dt className="text-text-muted">Sugar</dt>
          <dd className="font-medium text-text">{n.sugar ?? '—'} g</dd>
        </div>
        <div>
          <dt className="text-text-muted">Sodium</dt>
          <dd className="font-medium text-text">{n.sodium ?? '—'} mg</dd>
        </div>
      </dl>

      <p className="mt-4 border-t border-divider pt-3 text-sm text-text-muted">
        Total for {servings} {servings === 1 ? 'serving' : 'servings'}:{' '}
        <span className="font-medium text-text">{Math.round(total.calories)} kcal</span>
      </p>
    </Card>
  )
}
