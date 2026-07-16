import { beforeEach, describe, expect, it } from 'vitest'
import { db } from '@/data/db'
import { resolveTheme, useThemeStore } from '@/app/theme'

describe('theme store', () => {
  beforeEach(async () => {
    await db.appMeta.clear()
    useThemeStore.setState({ preference: 'system', resolved: 'light', hydrated: false })
    document.documentElement.classList.remove('dark')
  })

  it('resolves explicit preferences directly', () => {
    expect(resolveTheme('light')).toBe('light')
    expect(resolveTheme('dark')).toBe('dark')
  })

  it('applies the dark class and persists the preference', async () => {
    useThemeStore.getState().setPreference('dark')
    expect(document.documentElement.classList.contains('dark')).toBe(true)
    // persistence is fire-and-forget; poll Dexie for the write
    await expect
      .poll(async () => (await db.appMeta.get('meta'))?.theme)
      .toBe('dark')
  })

  it('hydrates the persisted preference from Dexie', async () => {
    await db.appMeta.put({ id: 'meta', schemaVersion: 1, seedVersion: 0, theme: 'dark' })
    await useThemeStore.getState().hydrate()
    expect(useThemeStore.getState().preference).toBe('dark')
    expect(useThemeStore.getState().hydrated).toBe(true)
    expect(document.documentElement.classList.contains('dark')).toBe(true)
  })
})
