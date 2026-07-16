import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { MacroTargets } from '@/core/providers'

/**
 * Macro composition: two horizontal 100%-stacked bars (this week vs target).
 * Categorical slots --chart-1/2/3 in fixed order (protein, carbs, fat) —
 * palette validated for both themes (see globals.css). Identity is carried by
 * the legend rows below (text tokens + colored dots) and 2px surface gaps
 * between segments, never color alone. Values are also fully readable from
 * the legend, which doubles as the table view.
 */

const MACROS = [
  { key: 'protein', label: 'Protein', token: 'var(--chart-1)', kcalPerG: 4 },
  { key: 'carbs', label: 'Carbs', token: 'var(--chart-2)', kcalPerG: 4 },
  { key: 'fat', label: 'Fat', token: 'var(--chart-3)', kcalPerG: 9 },
] as const

interface Row {
  name: string
  protein: number
  carbs: number
  fat: number
}

function toShares(macros: MacroTargets): Omit<Row, 'name'> {
  const kcal = { protein: macros.proteinG * 4, carbs: macros.carbsG * 4, fat: macros.fatG * 9 }
  const total = Math.max(kcal.protein + kcal.carbs + kcal.fat, 1)
  return {
    protein: Math.round((kcal.protein / total) * 100),
    carbs: Math.round((kcal.carbs / total) * 100),
    fat: Math.round((kcal.fat / total) * 100),
  }
}

function ChartTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean
  payload?: Array<{ name?: string; value?: number }>
  label?: string
}) {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-md border border-border bg-surface p-3 text-sm shadow-2">
      <p className="font-semibold text-text">{label}</p>
      {payload.map((entry) => (
        <p key={entry.name} className="text-text-muted">
          {entry.name}: <span className="text-text">{entry.value}%</span>
        </p>
      ))}
    </div>
  )
}

export interface MacroSplitChartProps {
  actual: MacroTargets
  target: MacroTargets
}

export function MacroSplitChart({ actual, target }: MacroSplitChartProps) {
  const actualShares = toShares(actual)
  const targetShares = toShares(target)
  const data: Row[] = [
    { name: 'This week', ...actualShares },
    { name: 'Target', ...targetShares },
  ]

  return (
    <div>
      <div className="h-20" aria-hidden="true">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} layout="vertical" margin={{ top: 4, right: 4, bottom: 4, left: 4 }}>
            <XAxis type="number" domain={[0, 100]} hide />
            <YAxis
              type="category"
              dataKey="name"
              width={72}
              axisLine={false}
              tickLine={false}
              tick={{ fill: 'var(--text-muted)', fontSize: 12 }}
            />
            <Tooltip content={<ChartTooltip />} cursor={{ fill: 'var(--divider)' }} />
            {MACROS.map((macro, i) => (
              <Bar
                key={macro.key}
                dataKey={macro.key}
                name={macro.label}
                stackId="split"
                fill={macro.token}
                stroke="var(--surface)"
                strokeWidth={2}
                barSize={20}
                radius={i === 0 ? [4, 0, 0, 4] : i === MACROS.length - 1 ? [0, 4, 4, 0] : 0}
              />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>
      {/* Legend = identity + full values (the accessible table view). */}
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
                {actual[`${macro.key}G` as keyof MacroTargets]} g · {actualShares[macro.key]}%
              </span>{' '}
              (target {targetShares[macro.key]}%)
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}
