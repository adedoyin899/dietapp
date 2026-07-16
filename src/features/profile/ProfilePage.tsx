import { useState } from 'react'
import { FormProvider, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useNavigate } from 'react-router-dom'
import { nutritionProvider } from '@/app/services'
import { usePantryStore } from '@/app/stores/pantryStore'
import { usePlanStore } from '@/app/stores/planStore'
import { useProfileStore } from '@/app/stores/profileStore'
import { useThemeStore } from '@/app/theme'
import { Button, Card, Modal, Tag, ThemeToggle, useToast } from '@/components'
import { bulkAddRecipes, resetAllData, updateMeta } from '@/data/repo'
import { ensureInitialized } from '@/data/init'
import { RECIPE_SEED, SEED_RECIPES, SEED_VERSION } from '@/data/seed'
import type { UserProfile } from '@/data/types'
import { onboardingSchema, type OnboardingForm } from '@/features/onboarding/schema'
import { STEPS } from '@/features/onboarding/steps'

/** UserProfile → form values (round-trips every onboarding field). */
function toFormValues(profile: UserProfile): OnboardingForm {
  return {
    name: profile.name,
    gender: profile.gender,
    age: profile.age,
    heightCm: profile.heightCm,
    weightKg: profile.weightKg,
    favoriteFoods: profile.favoriteFoods,
    allergies: profile.allergies,
    dietTags: profile.dietTags,
    activityLevel: profile.activityLevel,
    goal: profile.goal,
    monthlyBudget: profile.monthlyBudget,
    currency: profile.currency,
    skillLevel: profile.skillLevel,
    willingnessToCook: profile.willingnessToCook,
    cookFrequency: profile.cookFrequency,
    includeSnacks: profile.includeSnacks,
  }
}

/**
 * Profile (PRD §8.5): every onboarding field editable (the onboarding step
 * components are reused verbatim inside one form), computed targets, theme
 * control, and data controls. Saving never touches meal plans.
 */
export function ProfilePage() {
  const navigate = useNavigate()
  const toast = useToast()
  const profile = useProfileStore((s) => s.profile)
  const dailyTarget = useProfileStore((s) => s.dailyTarget)
  const saveProfile = useProfileStore((s) => s.save)

  const [saving, setSaving] = useState(false)
  const [resetOpen, setResetOpen] = useState(false)
  const [resetting, setResetting] = useState(false)

  const form = useForm<OnboardingForm>({
    resolver: zodResolver(onboardingSchema),
    mode: 'onTouched',
    defaultValues: profile ? toFormValues(profile) : undefined,
  })

  if (!profile || !dailyTarget) return null // route guard makes this unreachable

  const macros = nutritionProvider.macroTargets(dailyTarget.calories, profile.goal)

  const onSave = form.handleSubmit(
    async (data) => {
      setSaving(true)
      try {
        await saveProfile({
          ...profile,
          name: data.name.trim(),
          gender: data.gender,
          age: data.age,
          heightCm: data.heightCm,
          weightKg: data.weightKg,
          favoriteFoods: data.favoriteFoods,
          allergies: data.allergies,
          dietTags: data.dietTags,
          activityLevel: data.activityLevel,
          goal: data.goal,
          monthlyBudget: data.monthlyBudget,
          currency: data.currency,
          skillLevel: data.skillLevel,
          willingnessToCook: data.willingnessToCook,
          cookFrequency: data.cookFrequency,
          includeSnacks: data.includeSnacks,
          onboardingComplete: true,
        })
        toast({ tone: 'success', title: 'Profile saved', description: 'Your targets were updated.' })
      } catch {
        toast({
          tone: 'error',
          title: "Couldn't save your profile",
          description: 'Nothing was changed — please try again.',
        })
      } finally {
        setSaving(false)
      }
    },
    () => toast({ tone: 'error', title: 'Check the highlighted fields' }),
  )

  const regenerateSeed = async () => {
    await bulkAddRecipes(SEED_RECIPES)
    await updateMeta({ seedVersion: SEED_VERSION })
    toast({ tone: 'success', title: 'Recipe library restored', description: `${SEED_RECIPES.length} recipes refreshed.` })
  }

  const confirmReset = async () => {
    setResetting(true)
    try {
      await resetAllData()
      await ensureInitialized(RECIPE_SEED) // fresh meta + recipes for the next run
      useProfileStore.setState({ profile: undefined, loaded: true, dailyTarget: undefined })
      usePlanStore.setState({ plan: undefined, loaded: true, generating: false })
      usePantryStore.setState({ items: [], loaded: true })
      await useThemeStore.getState().hydrate()
      toast({ tone: 'success', title: 'All data erased' })
      navigate('/onboarding', { replace: true })
    } finally {
      setResetting(false)
      setResetOpen(false)
    }
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-text">Profile</h1>

      {/* Computed targets */}
      <Card className="mt-6">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="font-semibold text-text">Your daily targets</h2>
          {dailyTarget.isEstimate && <Tag tone="warning">Estimate</Tag>}
        </div>
        <p className="mt-2 text-3xl font-bold text-text">
          {dailyTarget.calories.toLocaleString()}{' '}
          <span className="text-base font-medium text-text-muted">kcal/day</span>
        </p>
        <dl className="mt-4 grid grid-cols-3 gap-2 border-t border-divider pt-3 text-sm">
          <div>
            <dt className="text-text-muted">Protein</dt>
            <dd className="font-medium text-text">{macros.proteinG} g</dd>
          </div>
          <div>
            <dt className="text-text-muted">Carbs</dt>
            <dd className="font-medium text-text">{macros.carbsG} g</dd>
          </div>
          <div>
            <dt className="text-text-muted">Fat</dt>
            <dd className="font-medium text-text">{macros.fatG} g</dd>
          </div>
        </dl>
        {dailyTarget.isEstimate && (
          <p className="mt-3 text-sm text-text-muted">
            This is an estimate — add your height and weight below for a precise target.
          </p>
        )}
      </Card>

      {/* Theme */}
      <Card className="mt-4">
        <h2 className="font-semibold text-text">Appearance</h2>
        <div className="mt-3">
          <ThemeToggle />
        </div>
      </Card>

      {/* Editable onboarding fields, reusing the step components */}
      <FormProvider {...form}>
        <form onSubmit={(e) => void onSave(e)} noValidate>
          {STEPS.map((step, index) => (
            <Card key={step.title} className="mt-4">
              <h2 className="font-semibold text-text">
                {index === 0 ? 'Your name' : step.title}
              </h2>
              <div className="mt-4">
                <step.Component />
              </div>
            </Card>
          ))}
          <div className="sticky bottom-20 mt-6 flex justify-end md:bottom-4">
            <Button type="submit" loading={saving}>
              Save changes
            </Button>
          </div>
        </form>
      </FormProvider>

      {/* Data controls */}
      <Card className="mt-4">
        <h2 className="font-semibold text-text">Your data</h2>
        <p className="mt-1 text-sm text-text-muted">
          Everything Foodizo knows lives in this browser — nothing is ever uploaded.
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <Button variant="ghost" onClick={() => void regenerateSeed()}>
            Regenerate seed recipes
          </Button>
          <Button variant="danger" onClick={() => setResetOpen(true)}>
            Reset all data
          </Button>
        </div>
      </Card>

      <Modal
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        title="Reset all data?"
        footer={
          <>
            <Button variant="ghost" onClick={() => setResetOpen(false)}>
              Cancel
            </Button>
            <Button variant="danger" loading={resetting} onClick={() => void confirmReset()}>
              Delete everything
            </Button>
          </>
        }
      >
        This erases your profile, meal plans and pantry from this device. The recipe library
        is restored automatically. This cannot be undone.
      </Modal>
    </div>
  )
}
