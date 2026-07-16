import { create } from 'zustand'
import { getMeta, updateMeta } from '@/data/repo'
import type { ThemePreference } from '@/data/types'

export type ResolvedTheme = 'light' | 'dark'

const DARK_QUERY = '(prefers-color-scheme: dark)'

function systemPrefersDark(): boolean {
  return typeof window !== 'undefined' && !!window.matchMedia?.(DARK_QUERY).matches
}

export function resolveTheme(preference: ThemePreference): ResolvedTheme {
  if (preference === 'system') return systemPrefersDark() ? 'dark' : 'light'
  return preference
}

function applyThemeToDom(resolved: ResolvedTheme): void {
  document.documentElement.classList.toggle('dark', resolved === 'dark')
}

function persistPreference(preference: ThemePreference): Promise<void> {
  return updateMeta({ theme: preference })
}

interface ThemeState {
  /** What the user chose (persisted). */
  preference: ThemePreference
  /** What is actually rendered right now. */
  resolved: ResolvedTheme
  /** True once the persisted preference has been loaded from Dexie. */
  hydrated: boolean
  setPreference: (preference: ThemePreference) => void
  /** Load persisted preference from Dexie (called once by ThemeProvider). */
  hydrate: () => Promise<void>
  /** Re-resolve after an OS prefers-color-scheme change. */
  syncWithSystem: () => void
}

export const useThemeStore = create<ThemeState>((set, get) => ({
  // Initial paint follows the OS preference; Dexie may override on hydrate.
  preference: 'system',
  resolved: resolveTheme('system'),
  hydrated: false,

  setPreference: (preference) => {
    const resolved = resolveTheme(preference)
    set({ preference, resolved })
    applyThemeToDom(resolved)
    void persistPreference(preference)
  },

  hydrate: async () => {
    const meta = await getMeta()
    const preference = meta?.theme ?? 'system'
    const resolved = resolveTheme(preference)
    set({ preference, resolved, hydrated: true })
    applyThemeToDom(resolved)
  },

  syncWithSystem: () => {
    const { preference } = get()
    if (preference !== 'system') return
    const resolved = resolveTheme('system')
    set({ resolved })
    applyThemeToDom(resolved)
  },
}))

export { DARK_QUERY }
