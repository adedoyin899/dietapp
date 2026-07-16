import { beforeEach, describe, expect, it } from 'vitest'
import { usePantryStore } from '@/app/stores/pantryStore'
import { usePlanStore } from '@/app/stores/planStore'
import { useProfileStore } from '@/app/stores/profileStore'
import { useUiStore } from '@/app/stores/uiStore'
import { db } from '@/data/db'
import { getPlans } from '@/data/repo'
import { ensureInitialized } from '@/data/init'
import { RECIPE_SEED } from '@/data/seed'
import type { UserProfile } from '@/data/types'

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
    gender: 'female',
    heightCm: 165,
    weightKg: 60,
    activityLevel: 'moderately_active',
    currency: 'NGN',
    includeSnacks: false,
    onboardingComplete: true,
    createdAt: now,
    updatedAt: now,
    ...overrides,
  }
}

beforeEach(async () => {
  await Promise.all([
    db.appMeta.clear(),
    db.profile.clear(),
    db.recipes.clear(),
    db.mealPlans.clear(),
    db.pantry.clear(),
  ])
  useProfileStore.setState({ profile: undefined, loaded: false, dailyTarget: undefined })
  usePlanStore.setState({ plan: undefined, loaded: false, generating: false })
  usePantryStore.setState({ items: [], loaded: false })
  useUiStore.setState({ activeModal: null })
})

describe('useProfileStore', () => {
  it('loads with no profile before onboarding', async () => {
    await useProfileStore.getState().load()
    expect(useProfileStore.getState().loaded).toBe(true)
    expect(useProfileStore.getState().profile).toBeUndefined()
    expect(useProfileStore.getState().dailyTarget).toBeUndefined()
  })

  it('saves the profile, persists it, and derives the daily target', async () => {
    await useProfileStore.getState().save(makeProfile())
    const state = useProfileStore.getState()
    expect(state.profile?.name).toBe('Amara')
    expect(state.dailyTarget?.isEstimate).toBe(false)
    expect(state.dailyTarget?.calories).toBeGreaterThan(1200)

    // survives a reload
    useProfileStore.setState({ profile: undefined, loaded: false, dailyTarget: undefined })
    await useProfileStore.getState().load()
    expect(useProfileStore.getState().profile?.name).toBe('Amara')
  })

  it('flags the target as an estimate when body metrics are missing', async () => {
    await useProfileStore.getState().save(
      makeProfile({ heightCm: undefined, weightKg: undefined }),
    )
    expect(useProfileStore.getState().dailyTarget?.isEstimate).toBe(true)
  })
})

describe('usePlanStore', () => {
  beforeEach(async () => {
    await ensureInitialized(RECIPE_SEED)
    await useProfileStore.getState().save(makeProfile())
  })

  it('generates a plan, persists it, and reloads it as the current plan', async () => {
    await usePlanStore.getState().generate()
    const plan = usePlanStore.getState().plan
    expect(plan?.days).toHaveLength(7)
    expect(plan?.days.every((d) => d.breakfast && d.lunch && d.dinner)).toBe(true)
    expect(await getPlans()).toHaveLength(1)

    usePlanStore.setState({ plan: undefined, loaded: false })
    await usePlanStore.getState().load()
    expect(usePlanStore.getState().plan?.id).toBe(plan?.id)
  })

  it('throws without a profile', async () => {
    useProfileStore.setState({ profile: undefined, dailyTarget: undefined })
    await expect(usePlanStore.getState().generate()).rejects.toThrow(/profile/)
  })

  it('regenerating the same week reuses the plan id (one plan per week)', async () => {
    await usePlanStore.getState().generate()
    const firstId = usePlanStore.getState().plan?.id
    await usePlanStore.getState().generate({ regenerate: true })
    expect(usePlanStore.getState().plan?.id).toBe(firstId)
    expect(await getPlans()).toHaveLength(1)
  })

  it('toggleLock flips and persists; locked meal survives regeneration', async () => {
    await usePlanStore.getState().generate()
    const slot = { dayIndex: 2, mealType: 'lunch' as const }
    const lockedRecipeId = usePlanStore.getState().plan!.days[2]!.lunch!.recipeId

    await usePlanStore.getState().toggleLock(slot)
    expect(usePlanStore.getState().plan!.days[2]!.lunch!.locked).toBe(true)
    expect((await getPlans())[0]!.days[2]!.lunch!.locked).toBe(true)

    await usePlanStore.getState().generate({ regenerate: true })
    expect(usePlanStore.getState().plan!.days[2]!.lunch).toMatchObject({
      recipeId: lockedRecipeId,
      locked: true,
    })
  })

  it('applySwap replaces the slot recipe and persists', async () => {
    await usePlanStore.getState().generate()
    const slot = { dayIndex: 0, mealType: 'dinner' as const }
    const alternatives = await usePlanStore.getState().suggestSwaps(slot)
    expect(alternatives.length).toBeGreaterThan(0)

    const replacement = alternatives[0]!
    await usePlanStore.getState().applySwap(slot, replacement.id)
    expect(usePlanStore.getState().plan!.days[0]!.dinner!.recipeId).toBe(replacement.id)
    expect((await getPlans())[0]!.days[0]!.dinner!.recipeId).toBe(replacement.id)
  })
})

describe('usePantryStore', () => {
  it('adds parsed, deduped items from free text and persists them', async () => {
    await usePantryStore.getState().addFromText('Tomatoes, rice\ntomato; Bell peppers')
    const names = usePantryStore.getState().items.map((i) => i.normalizedName)
    expect(names).toEqual(['tomato', 'rice', 'pepper'])

    usePantryStore.setState({ items: [], loaded: false })
    await usePantryStore.getState().load()
    expect(usePantryStore.getState().items).toHaveLength(3)
  })

  it('skips items already in the pantry', async () => {
    await usePantryStore.getState().addFromText('rice')
    await usePantryStore.getState().addFromText('Rice, beans')
    expect(usePantryStore.getState().items.map((i) => i.normalizedName)).toEqual(['rice', 'bean'])
  })

  it('removes and clears', async () => {
    await usePantryStore.getState().addFromText('rice, beans')
    const first = usePantryStore.getState().items[0]!
    await usePantryStore.getState().remove(first.id)
    expect(usePantryStore.getState().items).toHaveLength(1)
    await usePantryStore.getState().clear()
    expect(usePantryStore.getState().items).toHaveLength(0)
  })
})

describe('useUiStore', () => {
  it('tracks the active modal', () => {
    expect(useUiStore.getState().activeModal).toBeNull()
    useUiStore.getState().openModal('swap-meal')
    expect(useUiStore.getState().activeModal).toBe('swap-meal')
    useUiStore.getState().closeModal()
    expect(useUiStore.getState().activeModal).toBeNull()
  })
})
