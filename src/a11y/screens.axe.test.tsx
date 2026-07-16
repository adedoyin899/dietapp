import { render, screen, type RenderResult } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { axe } from 'vitest-axe'
import * as axeMatchers from 'vitest-axe/matchers'
import { beforeEach, describe, expect, it } from 'vitest'
import type { ReactNode } from 'react'
import { usePantryStore } from '@/app/stores/pantryStore'
import { usePlanStore } from '@/app/stores/planStore'
import { useProfileStore } from '@/app/stores/profileStore'
import { ToastProvider } from '@/components/Toast'
import { db } from '@/data/db'
import { ensureInitialized } from '@/data/init'
import { RECIPE_SEED } from '@/data/seed'
import type { UserProfile } from '@/data/types'
import { FridgePage } from '@/features/fridge/FridgePage'
import { OnboardingPage } from '@/features/onboarding/OnboardingPage'
import { ThisWeekPage } from '@/features/plan/ThisWeekPage'
import { ProfilePage } from '@/features/profile/ProfilePage'
import { RecipeDetailPage } from '@/features/recipes/RecipeDetailPage'
import { RecipesPage } from '@/features/recipes/RecipesPage'

expect.extend(axeMatchers)

/**
 * axe-core scan of every main screen. jsdom cannot compute color contrast —
 * that axis is covered computationally by src/styles/tokenContrast.test.ts.
 */

function makeProfile(overrides: Partial<UserProfile> = {}): UserProfile {
  const now = new Date().toISOString()
  return {
    id: 'primary',
    name: 'Amara',
    favoriteFoods: [],
    allergies: ['peanuts'],
    dietTags: [],
    goal: 'maintain',
    age: 30,
    heightCm: 165,
    weightKg: 60,
    monthlyBudget: 80000,
    currency: 'NGN',
    includeSnacks: false,
    onboardingComplete: true,
    createdAt: now,
    updatedAt: now,
    ...overrides,
  }
}

/** Pages normally rendered inside the AppShell's <main> get one here too. */
function renderInShell(children: ReactNode, path = '/', routePath = path): RenderResult {
  return render(
    <ToastProvider>
      <MemoryRouter initialEntries={[path]}>
        <main>
          <Routes>
            <Route path={routePath} element={children} />
          </Routes>
        </main>
      </MemoryRouter>
    </ToastProvider>,
  )
}

async function expectNoViolations(container: HTMLElement, label: string) {
  const results = await axe(container)
  console.log(`axe [${label}]: ${results.violations.length} violations`)
  expect(results).toHaveNoViolations()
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
  usePantryStore.setState({ items: [], loaded: false })
  await ensureInitialized(RECIPE_SEED)
})

describe('axe: main screens', () => {
  it('Onboarding (first step)', async () => {
    const { container } = render(
      <ToastProvider>
        <MemoryRouter initialEntries={['/onboarding']}>
          <Routes>
            <Route path="/onboarding" element={<OnboardingPage />} />
          </Routes>
        </MemoryRouter>
      </ToastProvider>,
    )
    await screen.findByLabelText('What should we call you?')
    await expectNoViolations(container, 'onboarding')
  })

  it('This Week (with a generated plan)', async () => {
    await useProfileStore.getState().save(makeProfile())
    await usePlanStore.getState().generate()
    const { container } = renderInShell(<ThisWeekPage />)
    await screen.findAllByRole('article')
    await expectNoViolations(container, 'this-week')
  })

  it('Recipes browse', async () => {
    await useProfileStore.getState().save(makeProfile())
    const { container } = renderInShell(<RecipesPage />, '/recipes')
    await screen.findByText('Party Jollof Rice')
    await expectNoViolations(container, 'recipes')
  })

  it('Recipe detail', async () => {
    await useProfileStore.getState().save(makeProfile())
    const { container } = renderInShell(<RecipeDetailPage />, '/recipes/jollof-rice', '/recipes/:id')
    await screen.findByRole('heading', { name: 'Party Jollof Rice' })
    await expectNoViolations(container, 'recipe-detail')
  })

  it('Cook from Fridge (with results)', async () => {
    await useProfileStore.getState().save(makeProfile())
    const { container } = renderInShell(<FridgePage />, '/fridge')
    await userEvent.type(
      screen.getByLabelText("What's in your kitchen?"),
      'rice, tomatoes, onions',
    )
    await userEvent.click(screen.getByRole('button', { name: 'Find recipes' }))
    await screen.findByText(/best match first/)
    await expectNoViolations(container, 'fridge')
  })

  it('Profile (including an open confirm modal)', async () => {
    await useProfileStore.getState().save(makeProfile())
    const { container } = renderInShell(<ProfilePage />, '/profile')
    await screen.findByText('Your daily targets')
    await userEvent.click(screen.getByRole('button', { name: 'Reset all data' }))
    await screen.findByRole('dialog', { name: 'Reset all data?' })
    // Modal portals to document.body — scan the whole body.
    await expectNoViolations(document.body, 'profile+modal')
    void container
  })
})
