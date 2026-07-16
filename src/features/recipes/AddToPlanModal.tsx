import { useState } from 'react'
import { Link } from 'react-router-dom'
import { usePlanStore } from '@/app/stores/planStore'
import { Button, Modal, Select, useToast } from '@/components'
import type { MealType, Recipe } from '@/data/types'
import { weekdayName } from '@/lib/format'

export interface AddToPlanModalProps {
  recipe: Recipe
  open: boolean
  onClose: () => void
}

/** "Add to this week": pick a day + slot; replaces (or fills) that meal. */
export function AddToPlanModal({ recipe, open, onClose }: AddToPlanModalProps) {
  const toast = useToast()
  const plan = usePlanStore((s) => s.plan)
  const applySwap = usePlanStore((s) => s.applySwap)
  const [dayIndex, setDayIndex] = useState(0)

  // Only slots this recipe is suited for; snack only when the plan uses snacks.
  const planHasSnacks = plan?.days.some((d) => (d.snacks?.length ?? 0) > 0) ?? false
  const slotOptions = recipe.mealTypes.filter((m) => m !== 'snack' || planHasSnacks)
  const [mealType, setMealType] = useState<MealType>(slotOptions[0] ?? 'lunch')

  const add = async () => {
    await applySwap({ dayIndex, mealType, snackIndex: 0 }, recipe.id)
    const day = plan ? weekdayName(plan.days[dayIndex]?.date ?? '') : ''
    toast({ tone: 'success', title: 'Added to your week', description: `${recipe.name} — ${day} ${mealType}.` })
    onClose()
  }

  return (
    <Modal open={open} onClose={onClose} title="Add to this week">
      {!plan ? (
        <div className="py-2 text-center">
          <p className="text-text-muted">You don't have a plan yet.</p>
          <Link to="/" className="mt-2 inline-block font-medium text-primary underline">
            Generate your week first
          </Link>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          <Select
            label="Day"
            value={dayIndex}
            onChange={(e) => setDayIndex(Number(e.target.value))}
          >
            {plan.days.map((day, i) => (
              <option key={day.date} value={i}>
                {weekdayName(day.date)}
              </option>
            ))}
          </Select>
          <Select
            label="Meal"
            value={mealType}
            onChange={(e) => setMealType(e.target.value as MealType)}
          >
            {slotOptions.map((m) => (
              <option key={m} value={m} className="capitalize">
                {m}
              </option>
            ))}
          </Select>
          <Button onClick={() => void add()}>Add to plan</Button>
        </div>
      )}
    </Modal>
  )
}
