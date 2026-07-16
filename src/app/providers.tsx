import { useEffect, useState, type ReactNode } from 'react'
import { SplashScreen } from '@/app/SplashScreen'
import { ThemeProvider } from '@/app/ThemeProvider'
import { usePlanStore } from '@/app/stores/planStore'
import { useProfileStore } from '@/app/stores/profileStore'
import { ToastProvider } from '@/components/Toast'
import { ensureInitialized } from '@/data/init'
import { RECIPE_SEED } from '@/data/seed'

export function AppProviders({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false)

  // First-load bootstrap, strictly BEFORE routes render:
  // 1. idempotent meta init + recipe seeding, 2. store hydration.
  useEffect(() => {
    let cancelled = false
    void (async () => {
      await ensureInitialized(RECIPE_SEED)
      await Promise.all([useProfileStore.getState().load(), usePlanStore.getState().load()])
      if (!cancelled) setReady(true)
    })()
    return () => {
      cancelled = true
    }
  }, [])

  return (
    <ThemeProvider>
      <ToastProvider>{ready ? children : <SplashScreen />}</ToastProvider>
    </ThemeProvider>
  )
}
