import { createBrowserRouter, Navigate } from 'react-router-dom'
import { AppShell } from '@/app/AppShell'
import { KitchenSinkPage } from '@/app/KitchenSinkPage'
import { RequireOnboarded } from '@/app/RequireOnboarded'
import { FridgePage } from '@/features/fridge/FridgePage'
import { OnboardingPage } from '@/features/onboarding/OnboardingPage'
import { ThisWeekPage } from '@/features/plan/ThisWeekPage'
import { ProfilePage } from '@/features/profile/ProfilePage'
import { RecipeDetailPage } from '@/features/recipes/RecipeDetailPage'
import { RecipesPage } from '@/features/recipes/RecipesPage'

export const router = createBrowserRouter([
  {
    path: '/onboarding',
    element: <OnboardingPage />,
  },
  {
    path: '/design',
    element: <KitchenSinkPage />,
  },
  {
    path: '/',
    element: (
      <RequireOnboarded>
        <AppShell />
      </RequireOnboarded>
    ),
    children: [
      { index: true, element: <ThisWeekPage /> },
      { path: 'recipes', element: <RecipesPage /> },
      { path: 'recipes/:id', element: <RecipeDetailPage /> },
      { path: 'fridge', element: <FridgePage /> },
      { path: 'profile', element: <ProfilePage /> },
    ],
  },
  {
    path: '*',
    element: <Navigate to="/" replace />,
  },
])
