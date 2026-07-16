import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it } from 'vitest'
import { usePlanStore } from '@/app/stores/planStore'
import { useProfileStore } from '@/app/stores/profileStore'
import { ToastProvider } from '@/components/Toast'
import { db } from '@/data/db'
import { ensureInitialized } from '@/data/init'
import { getPlans, getProfile, getRecipes } from '@/data/repo'
import { RECIPE_SEED, SEED_RECIPES } from '@/data/seed'
import type { UserProfile } from '@/data/types'
import { ProfilePage } from '@/features/profile/ProfilePage'

function makeProfile(overrides: Partial<UserProfile> = {}): UserProfile {
  const now = new Date().toISOString()
  return {
    id: 'primary',
    name: 'Amara',
    favoriteFoods: ['jollof rice'],
    allergies: ['peanuts'],
    dietTags: ['halal'],
    goal: 'maintain',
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
      <MemoryRouter initialEntries={['/profile']}>
        <Routes>
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/onboarding" element={<p>Onboarding screen</p>} />
        </Routes>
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

describe('ProfilePage', () => {
  it('shows current values, targets flagged as estimate, and the theme control', () => {
    renderPage()
    expect(screen.getByLabelText('What should we call you?')).toHaveValue('Amara')
    expect(screen.getByText('Estimate')).toBeInTheDocument() // no height/weight
    expect(screen.getByText(/kcal\/day/)).toBeInTheDocument()
    expect(screen.getByText('Protein')).toBeInTheDocument()
    expect(screen.getByRole('radiogroup', { name: 'Theme' })).toBeInTheDocument()
  })

  it('drops the estimate flag once height/weight are provided', async () => {
    await useProfileStore.getState().save(
      makeProfile({ age: 30, gender: 'female', heightCm: 165, weightKg: 60 }),
    )
    renderPage()
    expect(screen.queryByText('Estimate')).not.toBeInTheDocument()
  })

  it('saves edits, recomputes the target, and never touches plans', async () => {
    await usePlanStore.getState().generate()
    const planId = usePlanStore.getState().plan!.id
    renderPage()

    const nameInput = screen.getByLabelText('What should we call you?')
    await userEvent.clear(nameInput)
    await userEvent.type(nameInput, 'Chidinma')
    await userEvent.type(screen.getByLabelText('Height (cm)'), '170')
    await userEvent.type(screen.getByLabelText('Weight (kg)'), '65')
    await userEvent.type(screen.getByLabelText('Age'), '28')
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }))

    await waitFor(async () => {
      const stored = await getProfile()
      expect(stored?.name).toBe('Chidinma')
      expect(stored?.heightCm).toBe(170)
    })
    expect(useProfileStore.getState().dailyTarget?.isEstimate).toBe(false)
    const plans = await getPlans()
    expect(plans).toHaveLength(1)
    expect(plans[0]?.id).toBe(planId) // untouched
  })

  it('blocks saving an empty name', async () => {
    renderPage()
    await userEvent.clear(screen.getByLabelText('What should we call you?'))
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }))
    expect(await screen.findByText('Please tell us your name')).toBeInTheDocument()
    expect((await getProfile())?.name).toBe('Amara')
  })

  it('regenerates the seed library', async () => {
    await db.recipes.delete('jollof-rice')
    expect(await getRecipes()).toHaveLength(SEED_RECIPES.length - 1)
    renderPage()

    await userEvent.click(screen.getByRole('button', { name: 'Regenerate seed recipes' }))
    await waitFor(async () => expect(await getRecipes()).toHaveLength(SEED_RECIPES.length))
  })

  it('reset flow: confirm modal wipes user data, reseeds recipes, routes to onboarding', async () => {
    await usePlanStore.getState().generate()
    renderPage()

    await userEvent.click(screen.getByRole('button', { name: 'Reset all data' }))
    const dialog = await screen.findByRole('dialog', { name: 'Reset all data?' })
    await userEvent.click(screen.getByRole('button', { name: 'Delete everything' }))

    await waitFor(() => expect(screen.getByText('Onboarding screen')).toBeInTheDocument())
    expect(dialog).not.toBeInTheDocument()
    expect(await getProfile()).toBeUndefined()
    expect(await getPlans()).toHaveLength(0)
    expect(await getRecipes()).toHaveLength(SEED_RECIPES.length) // reseeded
    expect(useProfileStore.getState().profile).toBeUndefined()
  })

  it('cancel leaves everything intact', async () => {
    renderPage()
    await userEvent.click(screen.getByRole('button', { name: 'Reset all data' }))
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(await getProfile()).toBeDefined()
  })
})
