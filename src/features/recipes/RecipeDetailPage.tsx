import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useProfileStore } from '@/app/stores/profileStore'
import { Button, Card, Stepper, Tag } from '@/components'
import { recipeContainsAllergen } from '@/core/ruleBasedRecommender'
import { getRecipeById } from '@/data/repo'
import type { Recipe } from '@/data/types'
import { AddToPlanModal } from '@/features/recipes/AddToPlanModal'
import { formatQuantity } from '@/features/recipes/filterRecipes'
import { NutritionPanel } from '@/features/recipes/NutritionPanel'
import { formatMoney } from '@/lib/format'

/** Recipe detail (PRD §4.3): scalable servings, nutrition, add-to-plan. */
export function RecipeDetailPage() {
  const { id } = useParams<{ id: string }>()
  const profile = useProfileStore((s) => s.profile)
  const [recipe, setRecipe] = useState<Recipe | null | undefined>(undefined)
  const [servings, setServings] = useState(1)
  const [addOpen, setAddOpen] = useState(false)

  useEffect(() => {
    if (!id) return
    void getRecipeById(id).then((r) => {
      setRecipe(r ?? null)
      if (r) setServings(r.servings)
    })
  }, [id])

  if (recipe === undefined) {
    return (
      <p role="status" className="py-12 text-center text-text-muted">
        Loading recipe…
      </p>
    )
  }
  if (recipe === null) {
    return (
      <Card className="text-center">
        <p className="font-semibold text-text">Recipe not found</p>
        <Link to="/recipes" className="mt-2 inline-block font-medium text-primary underline">
          Back to recipes
        </Link>
      </Card>
    )
  }

  const scale = servings / recipe.servings
  const unsafe = profile ? recipeContainsAllergen(recipe, profile.allergies) : false
  const totalCost = recipe.estimatedCostPerServing * servings

  return (
    <article>
      <Link to="/recipes" className="text-sm font-medium text-primary underline">
        ← All recipes
      </Link>

      <div className="mt-4 grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          {recipe.imageUrl && (
            <img
              src={recipe.imageUrl}
              alt=""
              className="aspect-video w-full rounded-lg border border-border object-cover"
            />
          )}
          <h1 className="mt-4 text-2xl font-bold text-text">{recipe.name}</h1>
          <p className="mt-2 text-text-muted">{recipe.description}</p>

          <div className="mt-4 flex flex-wrap gap-2">
            <Tag>{recipe.cuisine}</Tag>
            <Tag tone="primary">{recipe.difficulty}</Tag>
            <Tag>prep {recipe.prepTimeMins} min</Tag>
            <Tag>cook {recipe.cookTimeMins} min</Tag>
            {recipe.dietTags.map((t) => (
              <Tag key={t} tone="primary">
                {t.replace(/_/g, ' ')}
              </Tag>
            ))}
            {recipe.allergens.map((a) => (
              <Tag key={a} tone="warning">
                contains {a.replace(/_/g, ' ')}
              </Tag>
            ))}
          </div>

          {unsafe && (
            <Card
              role="alert"
              className="mt-4 border-danger"
            >
              <p className="font-semibold text-danger">Not safe for you</p>
              <p className="mt-1 text-sm text-text">
                This recipe contains something on your allergy list, so it can't be added to
                your plan.
              </p>
            </Card>
          )}

          <Card className="mt-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <h2 className="font-semibold text-text">Ingredients</h2>
              <Stepper label="Servings" value={servings} onChange={setServings} min={1} max={12} />
            </div>
            <ul className="mt-4 flex flex-col gap-2 text-sm text-text">
              {recipe.ingredients.map((ing) => (
                <li key={ing.name} className="flex justify-between gap-4 border-b border-divider pb-2 last:border-0">
                  <span>
                    {ing.name}
                    {ing.optional ? <span className="text-text-muted"> (optional)</span> : ''}
                  </span>
                  <span className="shrink-0 font-medium">
                    {formatQuantity(ing.quantity * scale)} {ing.unit}
                  </span>
                </li>
              ))}
            </ul>
          </Card>

          <Card className="mt-4">
            <h2 className="font-semibold text-text">Steps</h2>
            <ol className="mt-3 flex list-decimal flex-col gap-3 pl-5 text-sm text-text">
              {recipe.steps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
          </Card>
        </div>

        <div className="flex flex-col gap-4">
          <NutritionPanel nutritionPerServing={recipe.nutritionPerServing} servings={servings} />
          <Card>
            <h2 className="font-semibold text-text">Cost</h2>
            <p className="mt-1 text-sm text-text-muted">
              {formatMoney(recipe.estimatedCostPerServing, recipe.costCurrency)}/serving ·{' '}
              <span className="font-medium text-text">
                {formatMoney(totalCost, recipe.costCurrency)}
              </span>{' '}
              for {servings}
            </p>
          </Card>
          <Button disabled={unsafe} onClick={() => setAddOpen(true)}>
            Add to this week
          </Button>
        </div>
      </div>

      <AddToPlanModal recipe={recipe} open={addOpen} onClose={() => setAddOpen(false)} />
    </article>
  )
}
