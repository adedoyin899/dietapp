import { useEffect, type ReactNode } from 'react'
import { DARK_QUERY, useThemeStore } from '@/app/theme'

/**
 * Applies the persisted theme on mount and keeps 'system' mode in sync
 * with OS-level prefers-color-scheme changes. State itself lives in the
 * Zustand store (useThemeStore); this component only wires up effects.
 */
export function ThemeProvider({ children }: { children: ReactNode }) {
  const hydrate = useThemeStore((s) => s.hydrate)
  const syncWithSystem = useThemeStore((s) => s.syncWithSystem)

  useEffect(() => {
    void hydrate()

    const mql = window.matchMedia?.(DARK_QUERY)
    if (!mql) return
    const onChange = () => syncWithSystem()
    mql.addEventListener('change', onChange)
    return () => mql.removeEventListener('change', onChange)
  }, [hydrate, syncWithSystem])

  return <>{children}</>
}
