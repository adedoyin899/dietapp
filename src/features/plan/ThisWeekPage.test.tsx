import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it } from 'vitest'
import { usePlanStore } from '@/app/stores/planStore'
import { useProfileStore } from '@/app/stores/profileStore'
import { ToastProvider } from '@/components/Toast'
import { db } from '@/data/db'
import { ensureInitialized } from '@/data/init'
import { RECIPE_SEED, SEED_RECIPES } from '@/data/seed'
import type { UserProfile } from '@/data/types'
import { ThisWeekPage } from '@/features/plan/ThisWeekPage'

function makeProfile(overrides: Partial<UserProfile> = {}): UserProfile {
  const now = new Date().toISOString()
  return {
    id: 'primary',
    name: 'Amara',
    favoriteFoods: [],
    allergies: [],
    dietTags: [],
    goal: 'maintain',
    age: 30,
    gender: 'female',
    heightCm: 165,
    weightKg: 60,
    activityLevel: 'moderately_active',
    monthlyBudget: 80000,
    currency: 'NGN',
    includeSnacks: false,
    onboardingComplete: true,
    createdAt: now,
    updatedAt: now,
    ...overrides,
  }
}

function renderPage() {
  return render(
    <ToastProvider>
      <MemoryRouter>
        <ThisWeekPage />
      </MemoryRouter>
    </ToastProvider>,
  )
}

beforeEach(async () => {
  await Promise.all([
    db.appMeta.clear(),
    db.profile.clear(),
    db.recipes.clear(),
    db.mealPlans.clear(),
    db.pantry.clear(),
  ])
  usePlanStore.setState({ plan: undefined, loaded: true, generating: false })
  await ensureInitialized(RECIPE_SEED)
  await useProfileStore.getState().save(makeProfile())
})

describe('ThisWeekPage', () => {
  it('shows the empty state and generates a full week from it', async () => {
    renderPage()
    expect(screen.getByText("Let's plan your week")).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Generate my week' }))

    const cards = await screen.findAllByRole('article')
    expect(cards).toHaveLength(7)
    // Each card lists the three main meals
    expect(within(cards[0]!).getByText('breakfast')).toBeInTheDocument()
    expect(within(cards[0]!).getByText('lunch')).toBeInTheDocument()
    expect(within(cards[0]!).getByText('dinner')).toBeInTheDocument()
    // Per-day calorie roll-up and mini progress bar exist
    expect(within(cards[0]!).getAllByText(/kcal/).length).toBeGreaterThan(0)
    expect(within(cards[0]!).getByRole('progressbar', { name: /Calories for/ })).toBeInTheDocument()
  })

  it('renders the weekly summary: avg calories, macro legend and spend vs budget', async () => {
    renderPage()
    await userEvent.click(screen.getByRole('button', { name: 'Generate my week' }))
    await screen.findAllByRole('article')

    expect(screen.getByText('Avg daily calories')).toBeInTheDocument()
    expect(screen.getByText(/Protein:/)).toBeInTheDocument()
    expect(screen.getByText(/Carbs:/)).toBeInTheDocument()
    expect(screen.getByText(/Fat:/)).toBeInTheDocument()
    expect(screen.getByText('Weekly spend')).toBeInTheDocument()
    expect(screen.getByRole('progressbar', { name: 'Weekly budget used' })).toBeInTheDocument()
  })

  it('locks a meal (persisted) and keeps it through regeneration', async () => {
    renderPage()
    await userEvent.click(screen.getByRole('button', { name: 'Generate my week' }))
    await screen.findAllByRole('article')

    const lockButton = screen.getByRole('button', { name: /Lock lunch on Monday/ })
    await userEvent.click(lockButton)
    await waitFor(() =>
      expect(screen.getByRole('button', { name: /Unlock lunch on Monday/ })).toHaveAttribute(
        'aria-pressed',
        'true',
      ),
    )
    const lockedId = usePlanStore.getState().plan!.days[0]!.lunch!.recipeId

    await userEvent.click(screen.getByRole('button', { name: 'Regenerate week' }))
    await waitFor(() =>
      expect(usePlanStore.getState().plan!.days[0]!.lunch).toMatchObject({
        recipeId: lockedId,
        locked: true,
      }),
    )
  })

  it('swaps a meal through the modal of safe alternatives', async () => {
    renderPage()
    await userEvent.click(screen.getByRole('button', { name: 'Generate my week' }))
    await screen.findAllByRole('article')

    const before = usePlanStore.getState().plan!.days[0]!.dinner!.recipeId
    await userEvent.click(screen.getByRole('button', { name: /Swap dinner on Monday/ }))

    const dialog = await screen.findByRole('dialog', { name: /Swap dinner on Monday/ })
    const chooseButtons = await within(dialog).findAllByRole('button', { name: 'Choose' })
    expect(chooseButtons.length).toBeGreaterThan(0)

    await userEvent.click(chooseButtons[0]!)
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    const after = usePlanStore.getState().plan!.days[0]!.dinner!.recipeId
    expect(after).not.toBe(before)
  })

  it('never renders an allergen-containing recipe for an allergic user', async () => {
    await useProfileStore.getState().save(makeProfile({ allergies: ['peanuts', 'dairy'] }))
    renderPage()
    await userEvent.click(screen.getByRole('button', { name: 'Generate my week' }))
    await screen.findAllByRole('article')

    const byId = new Map(SEED_RECIPES.map((r) => [r.id, r]))
    const plan = usePlanStore.getState().plan!
    const plannedIds = plan.days.flatMap((d) =>
      [d.breakfast, d.lunch, d.dinner, ...(d.snacks ?? [])]
        .filter((m): m is NonNullable<typeof m> => m != null)
        .map((m) => m.recipeId),
    )
    expect(plannedIds.length).toBeGreaterThan(0)
    for (const id of plannedIds) {
      const recipe = byId.get(id)!
      expect(recipe.allergens, recipe.name).not.toContain('peanuts')
      expect(recipe.allergens, recipe.name).not.toContain('dairy')
      // and the UI never shows those names as planned meals
      expect(recipe.name).not.toMatch(/suya|boli/i)
    }
  })

  it('includes snack rows when the profile enables snacks', async () => {
    await useProfileStore.getState().save(makeProfile({ includeSnacks: true }))
    renderPage()
    await userEvent.click(screen.getByRole('button', { name: 'Generate my week' }))
    const cards = await screen.findAllByRole('article')
    expect(within(cards[0]!).getByText('snack')).toBeInTheDocument()
  })
})
