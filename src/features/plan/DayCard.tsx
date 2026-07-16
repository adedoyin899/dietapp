import type { CSSProperties } from 'react'
import { Card } from '@/components/Card'
import { ProgressBar } from '@/components/ProgressBar'
import { RecipeImage } from '@/components/RecipeImage'
import { Tag } from '@/components/Tag'
import type { PlanSlot } from '@/core/providers'
import type { MealPlanDay, MealType, Recipe } from '@/data/types'
import { MealRow } from '@/features/plan/MealRow'
import { dayCost, dayNutrition } from '@/features/plan/planView'
import { cn } from '@/lib/cn'
import { todayISO } from '@/lib/date'
import { formatMoney, shortDate, weekdayName } from '@/lib/format'

export interface DayCardProps {
  day: MealPlanDay
  dayIndex: number
  recipesById: Map<string, Recipe>
  targetCalories: number
  /** Daily slice of the budget; undefined = no budget set. */
  dailyBudget: number | undefined
  currency: string
  onToggleLock: (slot: PlanSlot) => void
  onSwap: (slot: PlanSlot) => void
  className?: string
  style?: CSSProperties
}

const MAIN_MEALS: Array<Extract<MealType, 'breakfast' | 'lunch' | 'dinner'>> = [
  'breakfast',
  'lunch',
  'dinner',
]

/**
 * One day of the plan: cover image (the day's featured recipe) with day/date
 * and status badges overlaid, meal rows with thumbnails, a calorie mini-bar,
 * and a kcal/cost footer. All colors/spacing come from the registered scale.
 */
export function DayCard({
  day,
  dayIndex,
  recipesById,
  targetCalories,
  dailyBudget,
  currency,
  onToggleLock,
  onSwap,
  className,
  style,
}: DayCardProps) {
  const weekday = weekdayName(day.date)
  const isToday = day.date === todayISO()
  const calories = Math.round(dayNutrition(day, recipesById).calories)
  const cost = Math.round(dayCost(day, recipesById))
  const delta = calories - targetCalories
  const withinBand = Math.abs(delta) <= targetCalories * 0.1
  const overBudget = dailyBudget != null && cost > dailyBudget

  // Featured recipe for the cover: dinner, then lunch, then breakfast.
  const featuredRecipe =
    (day.dinner && recipesById.get(day.dinner.recipeId)) ||
    (day.lunch && recipesById.get(day.lunch.recipeId)) ||
    (day.breakfast && recipesById.get(day.breakfast.recipeId)) ||
    undefined

  return (
    <Card
      aria-label={weekday}
      role="article"
      className={cn('overflow-hidden p-0', isToday && 'border-primary', className)}
      style={style}
    >
      {/* Cover banner with overlaid day + status badges */}
      <div className="relative aspect-video w-full">
        <RecipeImage src={featuredRecipe?.imageUrl} className="h-full w-full" fallback="🥗" />
        <div className="absolute left-3 top-3 flex items-center gap-2">
          <span className="rounded-pill border border-border bg-surface px-3 py-1 text-xs font-semibold text-text shadow-1">
            {weekday} · {shortDate(day.date)}
          </span>
          {isToday && <Tag tone="primary">Today</Tag>}
        </div>
        <div className="absolute right-3 top-3 flex flex-col items-end gap-1">
          {withinBand ? (
            <Tag tone="success">On target</Tag>
          ) : (
            <Tag tone="warning">
              {delta > 0 ? '+' : '−'}
              {Math.abs(delta).toLocaleString()} kcal
            </Tag>
          )}
          {overBudget && <Tag tone="warning">Over budget</Tag>}
        </div>
      </div>

      <div className="p-4">
        {/* Featured line */}
        {featuredRecipe && (
          <div className="flex items-center justify-between gap-2 text-xs text-text-muted">
            <span className="truncate">
              Featured: <strong className="font-semibold text-text">{featuredRecipe.name}</strong>
            </span>
            <Tag className="shrink-0">{featuredRecipe.cuisine}</Tag>
          </div>
        )}

        {/* Meals */}
        <div className="mt-3 flex flex-col border-t border-divider">
          {MAIN_MEALS.map((meal) => (
            <MealRow
              key={meal}
              mealLabel={meal}
              slotLabel={`${meal} on ${weekday}`}
              meal={day[meal]}
              recipe={day[meal] ? recipesById.get(day[meal].recipeId) : undefined}
              onToggleLock={() => onToggleLock({ dayIndex, mealType: meal })}
              onSwap={() => onSwap({ dayIndex, mealType: meal })}
            />
          ))}
          {(day.snacks ?? []).map((snack, snackIndex) => (
            <MealRow
              key={`snack-${snackIndex}`}
              mealLabel="snack"
              slotLabel={`snack on ${weekday}`}
              meal={snack}
              recipe={recipesById.get(snack.recipeId)}
              onToggleLock={() => onToggleLock({ dayIndex, mealType: 'snack', snackIndex })}
              onSwap={() => onSwap({ dayIndex, mealType: 'snack', snackIndex })}
            />
          ))}
        </div>

        {/* Calorie mini-bar */}
        <div className="mt-4">
          <div className="mb-2 flex items-center justify-between text-xs font-medium uppercase tracking-wide text-text-muted">
            <span>Calories</span>
            <span>{Math.round((calories / targetCalories) * 100)}%</span>
          </div>
          <ProgressBar
            label={`Calories for ${weekday}`}
            value={calories}
            max={targetCalories}
            tone={withinBand ? 'primary' : 'warning'}
          />
        </div>

        {/* Footer summary */}
        <p className="mt-4 flex items-center justify-between border-t border-divider pt-3 text-sm text-text-muted">
          <span>
            <span className="font-semibold text-text">{calories.toLocaleString()}</span> /{' '}
            {targetCalories.toLocaleString()} kcal
          </span>
          <span className="font-medium text-text">{formatMoney(cost, currency)}</span>
        </p>
      </div>
    </Card>
  )
}
