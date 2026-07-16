import { create } from 'zustand'
import { nutritionProvider } from '@/app/services'
import type { CalorieTarget } from '@/core/providers'
import { getProfile, saveProfile } from '@/data/repo'
import type { UserProfile } from '@/data/types'

interface ProfileState {
  profile: UserProfile | undefined
  /** True once the initial Dexie read finished (profile may still be undefined). */
  loaded: boolean
  /** Derived via the NutritionProvider; undefined until a profile exists. */
  dailyTarget: CalorieTarget | undefined
  load: () => Promise<void>
  /** Upserts the profile and recomputes the daily target. */
  save: (profile: UserProfile) => Promise<void>
}

const targetFor = (profile: UserProfile | undefined): CalorieTarget | undefined =>
  profile ? nutritionProvider.dailyTarget(profile) : undefined

export const useProfileStore = create<ProfileState>()((set) => ({
  profile: undefined,
  loaded: false,
  dailyTarget: undefined,

  load: async () => {
    const profile = await getProfile()
    set({ profile, dailyTarget: targetFor(profile), loaded: true })
  },

  save: async (profile) => {
    const stored = await saveProfile(profile)
    set({ profile: stored, dailyTarget: targetFor(stored), loaded: true })
  },
}))
