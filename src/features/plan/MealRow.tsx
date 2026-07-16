import { Link } from 'react-router-dom'
import { Exchange01Icon, SquareLock02Icon, SquareUnlock02Icon } from '@hugeicons/core-free-icons'
import { Icon } from '@/components/Icon'
import { RecipeImage } from '@/components/RecipeImage'
import type { PlannedMeal, Recipe } from '@/data/types'
import { cn } from '@/lib/cn'

export interface MealRowProps {
  /** e.g. "breakfast", "snack" — shown as the overline label. */
  mealLabel: string
  /** e.g. "breakfast on Monday" — used in action aria-labels. */
  slotLabel: string
  meal: PlannedMeal | undefined
  recipe: Recipe | undefined
  onToggleLock: () => void
  onSwap: () => void
}

const actionButton = cn(
  'inline-flex min-h-touch min-w-touch items-center justify-center rounded-md border',
  'transition-colors duration-150 ease-out',
)

/**
 * One meal inside a day card: thumbnail → overline meal type → recipe name
 * (dominant) → muted meta. Lock/swap keep 44px touch targets.
 */
export function MealRow({ mealLabel, slotLabel, meal, recipe, onToggleLock, onSwap }: MealRowProps) {
  if (!meal || !recipe) {
    return (
      <div className="flex items-center gap-3 border-b border-divider py-3 last:border-0">
        <RecipeImage className="h-12 w-12 shrink-0 rounded-md" fallback="🤷" />
        <div className="min-w-0 flex-1">
          <span className="block text-xs font-semibold uppercase tracking-wide text-text-muted">
            {mealLabel}
          </span>
          <p className="text-sm font-medium text-text-muted">No safe recipe found</p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex items-center gap-3 border-b border-divider py-3 last:border-0 last:pb-0">
      <RecipeImage src={recipe.imageUrl} className="h-12 w-12 shrink-0 rounded-md" />

      <div className="min-w-0 flex-1">
        <span className="block text-xs font-semibold uppercase tracking-wide text-text-muted">
          {mealLabel}
        </span>
        <Link
          to={`/recipes/${recipe.id}`}
          className="block truncate text-sm font-semibold text-text transition-colors duration-150 ease-out hover:text-primary"
        >
          {recipe.name}
        </Link>
        <p className="mt-1 text-xs text-text-muted">
          {recipe.nutritionPerServing.calories * meal.servings} kcal ·{' '}
          {recipe.prepTimeMins + recipe.cookTimeMins} min
          {recipe.allergens.length > 0 && (
            <span className="font-semibold"> · contains {recipe.allergens.join(', ')}</span>
          )}
        </p>
      </div>

      <div className="flex shrink-0 items-center gap-1">
        <button
          type="button"
          aria-pressed={meal.locked}
          aria-label={`${meal.locked ? 'Unlock' : 'Lock'} ${slotLabel}`}
          onClick={onToggleLock}
          className={cn(
            actionButton,
            meal.locked
              ? 'border-primary bg-surface-secondary text-primary'
              : 'border-border bg-surface text-text-muted hover:bg-surface-secondary hover:text-text',
          )}
        >
          <Icon icon={meal.locked ? SquareLock02Icon : SquareUnlock02Icon} size={20} />
        </button>
        <button
          type="button"
          aria-label={`Swap ${slotLabel}`}
          onClick={onSwap}
          className={cn(
            actionButton,
            'border-border bg-surface text-text-muted hover:bg-surface-secondary hover:text-text',
          )}
        >
          <Icon icon={Exchange01Icon} size={20} />
        </button>
      </div>
    </div>
  )
}
