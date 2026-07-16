import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it } from 'vitest'
import { usePlanStore } from '@/app/stores/planStore'
import { useProfileStore } from '@/app/stores/profileStore'
import { ToastProvider } from '@/components/Toast'
import { db } from '@/data/db'
import { ensureInitialized } from '@/data/init'
import { RECIPE_SEED, SEED_RECIPES } from '@/data/seed'
import type { UserProfile } from '@/data/types'
import { RecipeDetailPage } from '@/features/recipes/RecipeDetailPage'
import { RecipesPage } from '@/features/recipes/RecipesPage'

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

function renderAt(path: string) {
  return render(
    <ToastProvider>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/recipes" element={<RecipesPage />} />
          <Route path="/recipes/:id" element={<RecipeDetailPage />} />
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

describe('RecipesPage', () => {
  it('lists the library and narrows by search', async () => {
    renderAt('/recipes')
    expect(await screen.findByText(`${SEED_RECIPES.length} of ${SEED_RECIPES.length} recipes`)).toBeInTheDocument()

    await userEvent.type(screen.getByRole('searchbox', { name: 'Search recipes' }), 'jollof')
    expect(screen.getByText('Party Jollof Rice')).toBeInTheDocument()
    expect(screen.getByText(/1 of \d+ recipes/)).toBeInTheDocument()
  })

  it('filters by cuisine and diet chips', async () => {
    renderAt('/recipes')
    await screen.findByText('Party Jollof Rice')

    await userEvent.selectOptions(screen.getByLabelText('Cuisine'), 'Italian')
    expect(screen.queryByText('Party Jollof Rice')).not.toBeInTheDocument()
    expect(screen.getByText('Spaghetti Marinara')).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Vegan' }))
    expect(screen.queryByText('Butter Chicken')).not.toBeInTheDocument()
  })

  it('hides allergen recipes for an allergic user by default; the toggle reveals them', async () => {
    await useProfileStore.getState().save(makeProfile({ allergies: ['peanuts'] }))
    renderAt('/recipes')
    await screen.findByText('Party Jollof Rice')

    expect(screen.queryByText('Beef Suya')).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('switch', { name: 'Safe for my allergies' }))
    expect(await screen.findByText('Beef Suya')).toBeInTheDocument()
  })
})

describe('RecipeDetailPage', () => {
  it('renders full detail and scales ingredients + total nutrition with the stepper', async () => {
    renderAt('/recipes/jollof-rice')
    expect(await screen.findByRole('heading', { name: 'Party Jollof Rice' })).toBeInTheDocument()
    expect(screen.getByText('Steps')).toBeInTheDocument()
    expect(screen.getByText('Nutrition per serving')).toBeInTheDocument()

    // Base: 500 g rice at 6 servings
    expect(screen.getByText(/^500 g$/)).toBeInTheDocument()
    expect(screen.getByText(/Total for 6 servings/)).toBeInTheDocument()

    // Scale to 12 servings → 1000 g rice, doubled total calories
    const increase = screen.getByRole('button', { name: 'Increase Servings' })
    for (let i = 0; i < 6; i++) await userEvent.click(increase)
    expect(screen.getByText(/^1000 g$/)).toBeInTheDocument()
    expect(screen.getByText(/Total for 12 servings/)).toBeInTheDocument()
    expect(screen.getByText(`${560 * 12} kcal`)).toBeInTheDocument()
  })

  it('adds the recipe to a chosen day and slot of the current plan', async () => {
    await usePlanStore.getState().generate()
    renderAt('/recipes/jollof-rice')
    await screen.findByRole('heading', { name: 'Party Jollof Rice' })

    await userEvent.click(screen.getByRole('button', { name: 'Add to this week' }))
    const dialog = await screen.findByRole('dialog', { name: 'Add to this week' })
    await userEvent.selectOptions(within(dialog).getByLabelText('Day'), '2') // Wednesday
    await userEvent.selectOptions(within(dialog).getByLabelText('Meal'), 'dinner')
    await userEvent.click(within(dialog).getByRole('button', { name: 'Add to plan' }))

    await waitFor(() =>
      expect(usePlanStore.getState().plan!.days[2]!.dinner!.recipeId).toBe('jollof-rice'),
    )
  })

  it('blocks adding an allergen-containing recipe for an allergic user', async () => {
    await useProfileStore.getState().save(makeProfile({ allergies: ['peanuts'] }))
    renderAt('/recipes/beef-suya')
    await screen.findByRole('heading', { name: 'Beef Suya' })

    expect(screen.getByRole('alert')).toHaveTextContent('Not safe for you')
    expect(screen.getByRole('button', { name: 'Add to this week' })).toBeDisabled()
  })
})
