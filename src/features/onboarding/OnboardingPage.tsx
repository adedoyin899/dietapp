import { useEffect, useRef, useState } from 'react'
import { FormProvider, useForm, type FieldErrors } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Navigate, useNavigate } from 'react-router-dom'
import { usePlanStore } from '@/app/stores/planStore'
import { useProfileStore } from '@/app/stores/profileStore'
import { Button, Card, ProgressBar, useToast } from '@/components'
import type { UserProfile } from '@/data/types'
import { onboardingSchema, type OnboardingForm } from '@/features/onboarding/schema'
import { STEPS } from '@/features/onboarding/steps'

/**
 * Multi-step onboarding (PRD §4.1). One RHF form spans all steps; Next
 * validates only the current step's fields. Only name and goal are required.
 * Finishing saves the profile (never touching existing plans) and offers
 * first plan generation.
 */
export function OnboardingPage() {
  const navigate = useNavigate()
  const toast = useToast()
  const profile = useProfileStore((s) => s.profile)
  const dailyTarget = useProfileStore((s) => s.dailyTarget)
  const saveProfile = useProfileStore((s) => s.save)
  const generatePlan = usePlanStore((s) => s.generate)
  const generating = usePlanStore((s) => s.generating)

  const [step, setStep] = useState(0)
  const [finished, setFinished] = useState(false)
  const [saving, setSaving] = useState(false)
  const headingRef = useRef<HTMLHeadingElement>(null)

  const form = useForm<OnboardingForm>({
    resolver: zodResolver(onboardingSchema),
    mode: 'onTouched',
    defaultValues: {
      name: '',
      favoriteFoods: [],
      allergies: [],
      dietTags: [],
      currency: 'NGN',
      includeSnacks: false,
    },
  })

  // Move focus to the step heading on step change (SR + keyboard context).
  useEffect(() => {
    headingRef.current?.focus()
  }, [step])

  // Already onboarded (and not mid-celebration)? Nothing to do here.
  if (profile?.onboardingComplete && !finished) return <Navigate to="/" replace />

  const current = STEPS[step]!
  const isLast = step === STEPS.length - 1

  const goNext = async () => {
    const valid = await form.trigger(current.fields)
    if (valid) setStep((s) => Math.min(s + 1, STEPS.length - 1))
  }

  const onFinish = async (data: OnboardingForm) => {
    setSaving(true)
    // Set BEFORE saving: the store update flips onboardingComplete, which
    // would otherwise trigger the redirect guard before we can celebrate.
    setFinished(true)
    try {
      const now = new Date().toISOString()
      const nextProfile: UserProfile = {
        id: 'primary',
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
        createdAt: profile?.createdAt ?? now,
        updatedAt: now,
      }
      await saveProfile(nextProfile)
    } catch {
      setFinished(false)
      toast({
        tone: 'error',
        title: "Couldn't save your answers",
        description: 'Nothing was lost — press Finish setup to try again.',
      })
    } finally {
      setSaving(false)
    }
  }

  /** Invalid submit: jump back to the first step that has an error. */
  const onInvalid = (errors: FieldErrors<OnboardingForm>) => {
    const errorStep = STEPS.findIndex((s) => s.fields.some((f) => f in errors))
    if (errorStep >= 0) setStep(errorStep)
  }

  const generateFirstWeek = async () => {
    try {
      await generatePlan()
      toast({ tone: 'success', title: 'Your first week is ready!' })
      navigate('/', { replace: true })
    } catch {
      toast({ tone: 'error', title: 'Could not generate a plan', description: 'Please try again.' })
    }
  }

  if (finished) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-bg p-4 sm:p-6">
        <Card className="w-full max-w-md text-center">
          <span aria-hidden="true" className="text-4xl">
            🎉
          </span>
          <h1 ref={headingRef} tabIndex={-1} className="mt-4 text-2xl font-bold text-text">
            You're all set, {profile?.name}!
          </h1>
          {dailyTarget && (
            <p className="mt-2 text-text-muted">
              Your daily target is{' '}
              <strong className="text-text">{dailyTarget.calories.toLocaleString()} kcal</strong>
              {dailyTarget.isEstimate ? ' (an estimate — add height & weight for precision)' : ''}.
            </p>
          )}
          <Button className="mt-6 w-full" loading={generating} onClick={() => void generateFirstWeek()}>
            Generate my first week
          </Button>
          <Button variant="ghost" className="mt-3 w-full" onClick={() => navigate('/', { replace: true })}>
            Maybe later
          </Button>
        </Card>
      </main>
    )
  }

  return (
    <main className="flex min-h-screen justify-center bg-bg p-4 sm:p-6">
      <div className="w-full max-w-lg py-8">
        <header>
          <p className="text-sm font-semibold text-primary">
            <span aria-hidden="true">🥗</span> Foodizo
          </p>
          <p className="mt-4 text-sm text-text-muted">
            Step {step + 1} of {STEPS.length}
          </p>
          <ProgressBar
            className="mt-2"
            label="Onboarding progress"
            value={step + 1}
            max={STEPS.length}
          />
        </header>

        <FormProvider {...form}>
          <form onSubmit={form.handleSubmit(onFinish, onInvalid)} noValidate>
            <Card className="mt-6">
              <h1 ref={headingRef} tabIndex={-1} className="text-xl font-bold text-text">
                {current.title}
              </h1>
              <p className="mt-1 text-sm text-text-muted">{current.description}</p>
              <div className="mt-6">
                <current.Component />
              </div>
            </Card>

            <div className="mt-6 flex items-center justify-between gap-3">
              <Button variant="ghost" disabled={step === 0} onClick={() => setStep((s) => s - 1)}>
                Back
              </Button>
              <div className="flex gap-3">
                {current.skippable && !isLast && (
                  <Button variant="ghost" onClick={() => setStep((s) => s + 1)}>
                    Skip
                  </Button>
                )}
                {isLast ? (
                  <Button type="submit" loading={saving}>
                    Finish setup
                  </Button>
                ) : (
                  <Button onClick={() => void goNext()}>Next</Button>
                )}
              </div>
            </div>
          </form>
        </FormProvider>
      </div>
    </main>
  )
}
