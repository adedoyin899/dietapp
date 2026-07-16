import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it } from 'vitest'
import { RequireOnboarded } from '@/app/RequireOnboarded'
import { useProfileStore } from '@/app/stores/profileStore'
import type { UserProfile } from '@/data/types'

const onboardedProfile = {
  id: 'primary',
  name: 'Amara',
  favoriteFoods: [],
  allergies: [],
  dietTags: [],
  goal: 'maintain',
  currency: 'NGN',
  includeSnacks: false,
  onboardingComplete: true,
  createdAt: '',
  updatedAt: '',
} satisfies UserProfile

function renderGuarded() {
  return render(
    <MemoryRouter initialEntries={['/']}>
      <Routes>
        <Route
          path="/"
          element={
            <RequireOnboarded>
              <p>Protected content</p>
            </RequireOnboarded>
          }
        />
        <Route path="/onboarding" element={<p>Onboarding screen</p>} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('RequireOnboarded', () => {
  beforeEach(() => {
    useProfileStore.setState({ profile: undefined, loaded: false, dailyTarget: undefined })
  })

  it('renders nothing while the profile is loading', () => {
    const { container } = renderGuarded()
    expect(container).toBeEmptyDOMElement()
  })

  it('redirects to /onboarding when no completed profile exists', () => {
    useProfileStore.setState({ loaded: true, profile: undefined })
    renderGuarded()
    expect(screen.getByText('Onboarding screen')).toBeInTheDocument()
  })

  it('redirects when a profile exists but onboarding is incomplete', () => {
    useProfileStore.setState({
      loaded: true,
      profile: { ...onboardedProfile, onboardingComplete: false },
    })
    renderGuarded()
    expect(screen.getByText('Onboarding screen')).toBeInTheDocument()
  })

  it('renders children for an onboarded profile', () => {
    useProfileStore.setState({ loaded: true, profile: onboardedProfile })
    renderGuarded()
    expect(screen.getByText('Protected content')).toBeInTheDocument()
  })
})
