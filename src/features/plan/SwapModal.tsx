import { useEffect, useState } from 'react'
import { usePlanStore } from '@/app/stores/planStore'
import { Button, Modal, Tag, useToast } from '@/components'
import type { PlanSlot } from '@/core/providers'
import type { Recipe } from '@/data/types'
import { formatMoney } from '@/lib/format'

export interface SwapModalProps {
  /** null = closed. */
  slot: PlanSlot | null
  slotLabel: string
  onClose: () => void
}

/**
 * Constraint-valid alternatives for one meal slot, from suggestSwap —
 * so everything offered here already passed the allergen/diet hard filters.
 */
export function SwapModal({ slot, slotLabel, onClose }: SwapModalProps) {
  const toast = useToast()
  const suggestSwaps = usePlanStore((s) => s.suggestSwaps)
  const applySwap = usePlanStore((s) => s.applySwap)
  const [alternatives, setAlternatives] = useState<Recipe[] | null>(null)

  useEffect(() => {
    if (!slot) {
      setAlternatives(null)
      return
    }
    let cancelled = false
    void suggestSwaps(slot).then((result) => {
      if (!cancelled) setAlternatives(result)
    })
    return () => {
      cancelled = true
    }
  }, [slot, suggestSwaps])

  const choose = async (recipe: Recipe) => {
    if (!slot) return
    await applySwap(slot, recipe.id)
    toast({ tone: 'success', title: `Swapped in ${recipe.name}` })
    onClose()
  }

  return (
    <Modal open={slot !== null} onClose={onClose} title={`Swap ${slotLabel}`}>
      {alternatives === null ? (
        <p className="py-4 text-center text-text-muted" role="status">
          Finding alternatives…
        </p>
      ) : alternatives.length === 0 ? (
        <p className="py-4 text-center text-text-muted">
          No alternatives fit your constraints right now.
        </p>
      ) : (
        <ul className="flex max-h-96 flex-col gap-3 overflow-y-auto">
          {alternatives.map((recipe) => (
            <li
              key={recipe.id}
              className="flex items-center gap-3 rounded-md border border-border p-3"
            >
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium text-text">{recipe.name}</p>
                <p className="mt-1 text-sm text-text-muted">
                  {recipe.nutritionPerServing.calories} kcal ·{' '}
                  {formatMoney(recipe.estimatedCostPerServing, recipe.costCurrency)} ·{' '}
                  {recipe.prepTimeMins + recipe.cookTimeMins} min
                </p>
                <div className="mt-2 flex flex-wrap gap-1">
                  {recipe.dietTags.slice(0, 3).map((tag) => (
                    <Tag key={tag} tone="primary" className="text-xs">
                      {tag.replace(/_/g, ' ')}
                    </Tag>
                  ))}
                  {recipe.allergens.map((allergen) => (
                    <Tag key={allergen} tone="warning" className="text-xs">
                      {allergen.replace(/_/g, ' ')}
                    </Tag>
                  ))}
                </div>
              </div>
              <Button variant="ghost" onClick={() => void choose(recipe)}>
                Choose
              </Button>
            </li>
          ))}
        </ul>
      )}
    </Modal>
  )
}
