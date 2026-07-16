import { useEffect, useId, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Cancel01Icon, RefrigeratorIcon } from '@hugeicons/core-free-icons'
import { usePantryStore } from '@/app/stores/pantryStore'
import { useProfileStore } from '@/app/stores/profileStore'
import { Button, Card, Icon, RecipeImage, Switch, Tag, useToast } from '@/components'
import { matchRecipes, parsePantryInput, type FridgeMatch } from '@/core/fridgeMatcher'
import { getRecipes } from '@/data/repo'
import type { Recipe } from '@/data/types'
import { AddToPlanModal } from '@/features/recipes/AddToPlanModal'
import { cn } from '@/lib/cn'

/**
 * Cook from Fridge (PRD §4.5). Matching = typed ingredients ∪ saved pantry,
 * through core/fridgeMatcher — which reuses the planner's hard filters, so
 * the safety toggle carries the same allergen guarantee.
 */
export function FridgePage() {
  const toast = useToast()
  const inputId = useId()
  const profile = useProfileStore((s) => s.profile)
  const pantryItems = usePantryStore((s) => s.items)
  const pantryLoaded = usePantryStore((s) => s.loaded)
  const loadPantry = usePantryStore((s) => s.load)
  const addFromText = usePantryStore((s) => s.addFromText)
  const removeItem = usePantryStore((s) => s.remove)
  const clearPantry = usePantryStore((s) => s.clear)

  const [recipes, setRecipes] = useState<Recipe[]>([])
  const [text, setText] = useState('')
  /** Snapshot of the input at the last "Find recipes" click; null = not searched yet. */
  const [activeText, setActiveText] = useState<string | null>(null)
  const [safeMode, setSafeMode] = useState(true)
  const [addTarget, setAddTarget] = useState<Recipe | null>(null)

  useEffect(() => {
    void getRecipes().then(setRecipes)
    if (!pantryLoaded) void loadPantry()
  }, [pantryLoaded, loadPantry])

  const results: FridgeMatch[] | null = useMemo(() => {
    if (activeText === null) return null
    const ingredients = [
      ...parsePantryInput(activeText),
      ...pantryItems.map((i) => i.normalizedName),
    ]
    if (ingredients.length === 0) return []
    const ctx = safeMode
      ? { allergies: profile?.allergies ?? [], dietTags: profile?.dietTags ?? [] }
      : {}
    return matchRecipes(ingredients, recipes, ctx)
  }, [activeText, pantryItems, safeMode, profile, recipes])

  const saveToPantry = async () => {
    if (!text.trim()) return
    await addFromText(text)
    setText('')
    toast({ tone: 'success', title: 'Saved to your pantry' })
  }

  const nothingToSearch = !text.trim() && pantryItems.length === 0

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold text-text">Cook from Fridge</h1>
        <Switch
          label="Match my diet & allergies"
          checked={safeMode}
          onChange={setSafeMode}
        />
      </div>

      <Card className="mt-6">
        <label htmlFor={inputId} className="block text-sm font-medium text-text">
          What's in your kitchen?
        </label>
        <textarea
          id={inputId}
          rows={3}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={'e.g. rice, tomatoes, onions\nchicken'}
          className={cn(
            'mt-2 w-full rounded-md border border-border bg-surface p-3 text-base text-text',
            'placeholder:text-text-muted transition-colors duration-150 ease-out hover:border-text-muted',
          )}
        />
        <p className="mt-1 text-sm text-text-muted">
          Separate ingredients with commas or new lines. Salt and water are always assumed.
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <Button disabled={nothingToSearch} onClick={() => setActiveText(text)}>
            Find recipes
          </Button>
          <Button variant="ghost" disabled={!text.trim()} onClick={() => void saveToPantry()}>
            Save to pantry
          </Button>
        </div>

        {pantryItems.length > 0 && (
          <div className="mt-6 border-t border-divider pt-4">
            <div className="flex items-center justify-between gap-4">
              <h2 className="text-sm font-medium text-text">
                Saved pantry ({pantryItems.length}) — always included in matches
              </h2>
              <Button variant="ghost" onClick={() => void clearPantry()}>
                Clear all
              </Button>
            </div>
            <ul className="mt-3 flex flex-wrap gap-2">
              {pantryItems.map((item) => (
                <li
                  key={item.id}
                  className="inline-flex items-center gap-1 rounded-pill bg-surface-secondary py-1 pl-3 pr-1 text-sm font-medium text-text"
                >
                  {item.name}
                  {/* p-3 + 16px icon = 40px hit area (inline-target exception ≥ WCAG 24px). */}
                  <button
                    type="button"
                    aria-label={`Remove ${item.name} from pantry`}
                    onClick={() => void removeItem(item.id)}
                    className="inline-flex items-center justify-center rounded-full p-3 text-text-muted transition-colors duration-150 ease-out hover:bg-surface hover:text-text"
                  >
                    <Icon icon={Cancel01Icon} size={16} />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </Card>

      {results === null ? (
        <Card className="mt-6 flex flex-col items-center gap-3 py-12 text-center">
          <span className="text-primary">
            <Icon icon={RefrigeratorIcon} size={48} />
          </span>
          <p className="text-lg font-semibold text-text">What can I cook right now?</p>
          <p className="max-w-md text-text-muted">
            List what you have — even a few items. We'll rank every recipe by how much of it
            you already own and tell you exactly what's missing.
          </p>
        </Card>
      ) : results.length === 0 ? (
        <Card className="mt-6 py-12 text-center">
          <p className="text-lg font-semibold text-text">No matches yet</p>
          <p className="mx-auto mt-1 max-w-md text-text-muted">
            Try adding a protein (chicken, beans, fish) or a base (rice, yam, pasta) — most
            recipes are built around one of each.
            {safeMode ? ' You can also turn off diet matching above to widen the pool.' : ''}
          </p>
        </Card>
      ) : (
        <div className="mt-6">
          <p aria-live="polite" className="text-sm text-text-muted">
            {results.length} {results.length === 1 ? 'recipe' : 'recipes'}, best match first
          </p>
          <ul className="mt-3 flex flex-col gap-3">
            {results.map(({ recipe, haveCount, totalCount, matchPct, missing }) => (
              <li key={recipe.id}>
                <Card className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center">
                  <RecipeImage
                    src={recipe.imageUrl}
                    className="h-16 w-16 shrink-0 rounded-md"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        to={`/recipes/${recipe.id}`}
                        className="font-semibold text-text underline-offset-2 hover:text-primary hover:underline"
                      >
                        {recipe.name}
                      </Link>
                      <Tag tone={matchPct === 100 ? 'success' : 'primary'}>{matchPct}% match</Tag>
                    </div>
                    <p className="mt-1 text-sm text-text-muted">
                      You have {haveCount} of {totalCount} ingredients ·{' '}
                      {recipe.prepTimeMins + recipe.cookTimeMins} min ·{' '}
                      {recipe.nutritionPerServing.calories} kcal/serving
                    </p>
                    {missing.length > 0 ? (
                      <p className="mt-1 text-sm">
                        <span className="font-semibold text-text">Missing:</span>{' '}
                        <span className="text-text-muted">{missing.join(', ')}</span>
                      </p>
                    ) : (
                      <p className="mt-1 text-sm font-medium text-text">
                        ✓ You have everything — cook it now!
                      </p>
                    )}
                  </div>
                  <Button
                    variant="ghost"
                    className="shrink-0"
                    onClick={() => setAddTarget(recipe)}
                  >
                    Add to this week
                  </Button>
                </Card>
              </li>
            ))}
          </ul>
        </div>
      )}

      {addTarget && (
        <AddToPlanModal recipe={addTarget} open onClose={() => setAddTarget(null)} />
      )}
    </div>
  )
}
