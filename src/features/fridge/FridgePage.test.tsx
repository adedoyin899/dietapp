import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it } from 'vitest'
import { usePantryStore } from '@/app/stores/pantryStore'
import { usePlanStore } from '@/app/stores/planStore'
import { useProfileStore } from '@/app/stores/profileStore'
import { ToastProvider } from '@/components/Toast'
import { db } from '@/data/db'
import { ensureInitialized } from '@/data/init'
import { RECIPE_SEED } from '@/data/seed'
import type { UserProfile } from '@/data/types'
import { FridgePage } from '@/features/fridge/FridgePage'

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
    heightCm: 165,
    weightKg: 60,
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
        <FridgePage />
      </MemoryRouter>
    </ToastProvider>,
  )
}

const searchWith = async (text: string) => {
  await userEvent.type(screen.getByLabelText("What's in your kitchen?"), text)
  await userEvent.click(screen.getByRole('button', { name: 'Find recipes' }))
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
  usePantryStore.setState({ items: [], loaded: false })
  await ensureInitialized(RECIPE_SEED)
  await useProfileStore.getState().save(makeProfile())
})

describe('FridgePage', () => {
  it('shows the invitation state before any search', () => {
    renderPage()
    expect(screen.getByText('What can I cook right now?')).toBeInTheDocument()
  })

  it('ranks matches with have-count and missing ingredients', async () => {
    renderPage()
    await searchWith('rice, tomatoes, onions, vegetable oil, scotch bonnet')

    expect(await screen.findByText(/recipes, best match first/)).toBeInTheDocument()
    const jollofCard = screen.getByText('Party Jollof Rice').closest('li')!
    expect(within(jollofCard).getByText(/You have \d+ of \d+ ingredients/)).toBeInTheDocument()
    expect(within(jollofCard).getByText('Missing:')).toBeInTheDocument()
    expect(within(jollofCard).getByText(/match/)).toBeInTheDocument()
  })

  it('offers a directed no-match state', async () => {
    renderPage()
    await searchWith('dragonfruit')
    expect(await screen.findByText('No matches yet')).toBeInTheDocument()
    expect(screen.getByText(/Try adding a protein/)).toBeInTheDocument()
  })

  it('respects allergies by default; the toggle reveals unsafe matches', async () => {
    await useProfileStore.getState().save(makeProfile({ allergies: ['peanuts'] }))
    renderPage()
    await searchWith('plantain, peanuts')

    await screen.findByText(/best match first/)
    expect(screen.queryByText(/Boli & Epa/)).not.toBeInTheDocument()

    await userEvent.click(screen.getByRole('switch', { name: 'Match my diet & allergies' }))
    expect(await screen.findByText(/Boli & Epa/)).toBeInTheDocument()
  })

  it('saves input to the pantry, includes pantry in matches, and removes items', async () => {
    renderPage()
    await userEvent.type(screen.getByLabelText("What's in your kitchen?"), 'rice, tomatoes')
    await userEvent.click(screen.getByRole('button', { name: 'Save to pantry' }))

    expect(await screen.findByText(/Saved pantry \(2\)/)).toBeInTheDocument()
    expect(usePantryStore.getState().items.map((i) => i.normalizedName)).toEqual([
      'rice',
      'tomato',
    ])

    // Search with EMPTY input — pantry alone should drive matches
    await userEvent.click(screen.getByRole('button', { name: 'Find recipes' }))
    expect(await screen.findByText(/best match first/)).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Remove rice from pantry' }))
    await waitFor(() => expect(screen.getByText(/Saved pantry \(1\)/)).toBeInTheDocument())
  })

  it('adds a result to this week via the modal', async () => {
    await usePlanStore.getState().generate()
    renderPage()
    await searchWith('rice, tomatoes, onions, vegetable oil')
    await screen.findByText(/best match first/)

    const jollofCard = screen.getByText('Party Jollof Rice').closest('li')!
    await userEvent.click(within(jollofCard).getByRole('button', { name: 'Add to this week' }))

    const dialog = await screen.findByRole('dialog', { name: 'Add to this week' })
    await userEvent.click(within(dialog).getByRole('button', { name: 'Add to plan' }))

    await waitFor(() => {
      const day0 = usePlanStore.getState().plan!.days[0]!
      const planned = [day0.breakfast, day0.lunch, day0.dinner].map((m) => m?.recipeId)
      expect(planned).toContain('jollof-rice')
    })
  })
})
