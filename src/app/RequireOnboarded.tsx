import type { ReactNode } from 'react'
import { Navigate } from 'react-router-dom'
import { useProfileStore } from '@/app/stores/profileStore'

/**
 * Route guard: sends users without a completed onboarding to /onboarding.
 * The profile store is hydrated during bootstrap (before routes render),
 * so `loaded` is normally already true here.
 */
export function RequireOnboarded({ children }: { children: ReactNode }) {
  const loaded = useProfileStore((s) => s.loaded)
  const profile = useProfileStore((s) => s.profile)

  if (!loaded) return null // bootstrap splash is still on screen
  if (!profile?.onboardingComplete) return <Navigate to="/onboarding" replace />
  return <>{children}</>
}
