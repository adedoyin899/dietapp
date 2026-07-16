import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it } from 'vitest'
import { usePlanStore } from '@/app/stores/planStore'
import { useProfileStore } from '@/app/stores/profileStore'
import { ToastProvider } from '@/components/Toast'
import { db } from '@/data/db'
import { ensureInitialized } from '@/data/init'
import { getProfile } from '@/data/repo'
import { RECIPE_SEED } from '@/data/seed'
import { OnboardingPage } from '@/features/onboarding/OnboardingPage'

function renderOnboarding() {
  return render(
    <ToastProvider>
      <MemoryRouter initialEntries={['/onboarding']}>
        <Routes>
          <Route path="/onboarding" element={<OnboardingPage />} />
          <Route path="/" element={<p>This Week screen</p>} />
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
  useProfileStore.setState({ profile: undefined, loaded: true, dailyTarget: undefined })
  usePlanStore.setState({ plan: undefined, loaded: true, generating: false })
  await ensureInitialized(RECIPE_SEED)
})

describe('OnboardingPage', () => {
  it('requires a name on step 1', async () => {
    renderOnboarding()
    await userEvent.click(screen.getByRole('button', { name: 'Next' }))
    expect(await screen.findByText('Please tell us your name')).toBeInTheDocument()
    expect(screen.getByText('Step 1 of 10')).toBeInTheDocument() // did not advance
  })

  it('walks the full flow, saves the profile and shows the first-week CTA', async () => {
    renderOnboarding()

    // 1. Name (required)
    await userEvent.type(screen.getByLabelText('What should we call you?'), 'Amara')
    await userEvent.click(screen.getByRole('button', { name: 'Next' }))

    // 2. Gender + age
    await userEvent.selectOptions(screen.getByLabelText('Gender'), 'female')
    await userEvent.type(screen.getByLabelText('Age'), '29')
    await userEvent.click(screen.getByRole('button', { name: 'Next' }))

    // 3. Height & weight — explicitly skippable
    expect(screen.getByText(/Totally optional/)).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Skip' }))

    // 4. Favorite foods (chip entry)
    await userEvent.type(screen.getByLabelText('Favorite foods'), 'jollof rice')
    await userEvent.click(screen.getByRole('button', { name: 'Add' }))
    expect(screen.getByText('jollof rice')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Next' }))

    // 5. Allergies: common chip + free entry
    await userEvent.click(screen.getByRole('button', { name: 'Peanuts' }))
    await userEvent.type(screen.getByLabelText('Other allergies'), 'mango')
    await userEvent.click(screen.getByRole('button', { name: 'Add' }))
    await userEvent.click(screen.getByRole('button', { name: 'Next' }))

    // 6. Diet
    await userEvent.click(screen.getByRole('button', { name: 'Halal' }))
    await userEvent.click(screen.getByRole('button', { name: 'Next' }))

    // 7. Activity
    await userEvent.click(screen.getByRole('radio', { name: /Moderately active/ }))
    await userEvent.click(screen.getByRole('button', { name: 'Next' }))

    // 8. Goal (required)
    await userEvent.click(screen.getByRole('radio', { name: /Weight loss/ }))
    await userEvent.click(screen.getByRole('button', { name: 'Next' }))

    // 9. Budget
    await userEvent.type(screen.getByLabelText('Monthly food budget'), '60000')
    await userEvent.click(screen.getByRole('button', { name: 'Next' }))

    // 10. Cooking style + finish
    await userEvent.selectOptions(screen.getByLabelText('Cooking skill'), 'beginner')
    await userEvent.click(screen.getByRole('switch', { name: 'Include snacks in my plans' }))
    await userEvent.click(screen.getByRole('button', { name: 'Finish setup' }))

    // Completion screen with CTA
    expect(await screen.findByText(/You're all set, Amara!/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Generate my first week' })).toBeInTheDocument()

    // Profile persisted correctly
    const stored = await getProfile()
    expect(stored).toMatchObject({
      name: 'Amara',
      gender: 'female',
      age: 29,
      favoriteFoods: ['jollof rice'],
      allergies: ['peanuts', 'mango'],
      dietTags: ['halal'],
      activityLevel: 'moderately_active',
      goal: 'weight_loss',
      monthlyBudget: 60000,
      currency: 'NGN',
      skillLevel: 'beginner',
      includeSnacks: true,
      onboardingComplete: true,
    })
    expect(stored?.heightCm).toBeUndefined() // skipped step stayed empty
  })

  it('blocks finishing without a goal and jumps back to the goal step', async () => {
    renderOnboarding()
    await userEvent.type(screen.getByLabelText('What should we call you?'), 'Sam')
    await userEvent.click(screen.getByRole('button', { name: 'Next' }))
    // Skip everything optional up to the goal step (steps 2–7)…
    for (let i = 0; i < 5; i++) {
      await userEvent.click(screen.getByRole('button', { name: 'Skip' }))
    }
    expect(screen.getByText('Step 7 of 10')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Skip' })) // activity → goal
    expect(screen.getByText('Step 8 of 10')).toBeInTheDocument()
    // Goal has no Skip button
    expect(screen.queryByRole('button', { name: 'Skip' })).not.toBeInTheDocument()
    // Try to advance without choosing
    await userEvent.click(screen.getByRole('button', { name: 'Next' }))
    expect(await screen.findByText('Choose a goal to continue')).toBeInTheDocument()
    expect(screen.getByText('Step 8 of 10')).toBeInTheDocument()
  })

  it('generates the first plan from the CTA and routes to This Week', async () => {
    renderOnboarding()
    await userEvent.type(screen.getByLabelText('What should we call you?'), 'Amara')
    await userEvent.click(screen.getByRole('button', { name: 'Next' }))
    for (let i = 0; i < 6; i++) {
      await userEvent.click(screen.getByRole('button', { name: 'Skip' }))
    }
    await userEvent.click(screen.getByRole('radio', { name: /General health/ }))
    await userEvent.click(screen.getByRole('button', { name: 'Next' }))
    await userEvent.click(screen.getByRole('button', { name: 'Skip' }))
    await userEvent.click(screen.getByRole('button', { name: 'Finish setup' }))

    await userEvent.click(await screen.findByRole('button', { name: 'Generate my first week' }))

    await waitFor(() => expect(screen.getByText('This Week screen')).toBeInTheDocument())
    const plan = usePlanStore.getState().plan
    expect(plan?.days).toHaveLength(7)
  })
})
