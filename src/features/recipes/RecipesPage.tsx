import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Search01Icon } from '@hugeicons/core-free-icons'
import { useProfileStore } from '@/app/stores/profileStore'
import { Button, Card, ChipGroup, Icon, Select, Switch, Tag } from '@/components'
import { getRecipes } from '@/data/repo'
import type { DietTag, Difficulty, MealType, Recipe } from '@/data/types'
import { DIET_OPTIONS } from '@/features/onboarding/schema'
import { EMPTY_FILTERS, filterRecipes, type RecipeFilters } from '@/features/recipes/filterRecipes'
import { formatMoney } from '@/lib/format'

const MEAL_TYPES: MealType[] = ['breakfast', 'lunch', 'dinner', 'snack']
const PREP_TIMES = [10, 15, 20, 25, 30]
const MAX_COSTS = [500, 1000, 1500, 2000]
const DIFFICULTIES: Difficulty[] = ['easy', 'medium', 'hard']

export function RecipesPage() {
  const profile = useProfileStore((s) => s.profile)
  const [recipes, setRecipes] = useState<Recipe[] | null>(null)
  const [filters, setFilters] = useState<RecipeFilters>(EMPTY_FILTERS)

  useEffect(() => {
    void getRecipes().then(setRecipes)
  }, [])

  const cuisines = useMemo(
    () => [...new Set((recipes ?? []).map((r) => r.cuisine))].sort((a, b) => a.localeCompare(b)),
    [recipes],
  )
  const results = useMemo(
    () => filterRecipes(recipes ?? [], filters, profile?.allergies ?? []),
    [recipes, filters, profile],
  )

  if (recipes === null) {
    return (
      <p role="status" className="py-12 text-center text-text-muted">
        Loading your recipe library…
      </p>
    )
  }

  const set = <K extends keyof RecipeFilters>(key: K, value: RecipeFilters[K]) =>
    setFilters((f) => ({ ...f, [key]: value }))

  const activeFilterCount =
    (filters.cuisine ? 1 : 0) +
    (filters.mealType ? 1 : 0) +
    filters.dietTags.length +
    (filters.maxPrepTime != null ? 1 : 0) +
    (filters.difficulty ? 1 : 0) +
    (filters.maxCost != null ? 1 : 0) +
    (filters.search ? 1 : 0)

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold text-text">Recipes</h1>
        <Switch
          label="Safe for my allergies"
          checked={filters.allergySafe}
          onChange={(v) => set('allergySafe', v)}
        />
      </div>

      <div className="relative mt-6">
        <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-muted">
          <Icon icon={Search01Icon} size={20} />
        </span>
        <input
          type="search"
          aria-label="Search recipes"
          placeholder="Search recipes…"
          value={filters.search}
          onChange={(e) => set('search', e.target.value)}
          className="w-full min-h-touch rounded-md border border-border bg-surface pl-10 pr-4 text-base text-text placeholder:text-text-muted transition-colors duration-150 ease-out hover:border-text-muted"
        />
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <Select
          label="Cuisine"
          value={filters.cuisine}
          onChange={(e) => set('cuisine', e.target.value)}
        >
          <option value="">Any</option>
          {cuisines.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </Select>
        <Select
          label="Meal"
          value={filters.mealType}
          onChange={(e) => set('mealType', e.target.value as MealType | '')}
        >
          <option value="">Any</option>
          {MEAL_TYPES.map((m) => (
            <option key={m} value={m} className="capitalize">
              {m}
            </option>
          ))}
        </Select>
        <Select
          label="Difficulty"
          value={filters.difficulty}
          onChange={(e) => set('difficulty', e.target.value as Difficulty | '')}
        >
          <option value="">Any</option>
          {DIFFICULTIES.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </Select>
        <Select
          label="Max prep time"
          value={filters.maxPrepTime ?? ''}
          onChange={(e) => set('maxPrepTime', e.target.value ? Number(e.target.value) : null)}
        >
          <option value="">Any</option>
          {PREP_TIMES.map((t) => (
            <option key={t} value={t}>
              ≤ {t} min
            </option>
          ))}
        </Select>
        <Select
          label="Max cost/serving"
          value={filters.maxCost ?? ''}
          onChange={(e) => set('maxCost', e.target.value ? Number(e.target.value) : null)}
        >
          <option value="">Any</option>
          {MAX_COSTS.map((c) => (
            <option key={c} value={c}>
              ≤ {formatMoney(c, profile?.currency ?? 'NGN')}
            </option>
          ))}
        </Select>
      </div>

      <ChipGroup
        className="mt-4"
        legend="Diet"
        options={DIET_OPTIONS.filter((o) => o.value !== 'none').map((o) => ({
          value: o.value,
          label: o.label,
        }))}
        value={filters.dietTags}
        onChange={(next) => set('dietTags', next as DietTag[])}
      />

      <div className="mt-6 flex items-center justify-between gap-4">
        <p aria-live="polite" className="text-sm text-text-muted">
          {results.length} of {recipes.length} recipes
        </p>
        {activeFilterCount > 0 && (
          <Button variant="ghost" onClick={() => setFilters((f) => ({ ...EMPTY_FILTERS, allergySafe: f.allergySafe }))}>
            Clear filters
          </Button>
        )}
      </div>

      {results.length === 0 ? (
        <Card className="mt-4 py-12 text-center">
          <p className="font-semibold text-text">No recipes match</p>
          <p className="mt-1 text-text-muted">Try removing a filter or two.</p>
        </Card>
      ) : (
        <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {results.map((recipe) => (
            <li key={recipe.id}>
              <Link to={`/recipes/${recipe.id}`} className="block h-full rounded-lg">
                <Card className="flex h-full flex-col overflow-hidden p-0 transition-colors duration-150 ease-out hover:border-primary">
                  {recipe.imageUrl && (
                    <img
                      src={recipe.imageUrl}
                      alt=""
                      loading="lazy"
                      className="aspect-video w-full object-cover"
                    />
                  )}
                  <div className="flex flex-1 flex-col p-4">
                    <h2 className="font-semibold text-text">{recipe.name}</h2>
                    <div className="mt-2 flex flex-wrap gap-1">
                      <Tag>{recipe.cuisine}</Tag>
                      <Tag tone="primary">{recipe.difficulty}</Tag>
                      {recipe.dietTags.slice(0, 2).map((t) => (
                        <Tag key={t}>{t.replace(/_/g, ' ')}</Tag>
                      ))}
                    </div>
                    <p className="mt-3 text-sm text-text-muted">
                      {recipe.nutritionPerServing.calories} kcal ·{' '}
                      {formatMoney(recipe.estimatedCostPerServing, recipe.costCurrency)}/serving ·{' '}
                      {recipe.prepTimeMins + recipe.cookTimeMins} min
                    </p>
                  </div>
                </Card>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
