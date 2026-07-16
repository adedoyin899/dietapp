/* eslint-disable react-refresh/only-export-components -- step registry: components + STEPS config live together by design */
import { Controller, useFormContext } from 'react-hook-form'
import { ChipGroup, ChipInput, Input, RadioGroup, Select, Switch } from '@/components'
import {
  ACTIVITY_OPTIONS,
  ALLERGEN_OPTIONS,
  CURRENCY_OPTIONS,
  DIET_OPTIONS,
  FREQUENCY_OPTIONS,
  GENDER_OPTIONS,
  GOAL_OPTIONS,
  SKILL_OPTIONS,
  WILLINGNESS_OPTIONS,
  numberOrUndefined,
  stringOrUndefined,
  type OnboardingForm,
} from '@/features/onboarding/schema'

/** One onboarding step: title/description for the card, fields for validation. */
export interface StepConfig {
  title: string
  description: string
  fields: Array<keyof OnboardingForm>
  skippable: boolean
  Component: () => JSX.Element
}

function NameStep() {
  const { register, formState } = useFormContext<OnboardingForm>()
  return (
    <Input
      label="What should we call you?"
      placeholder="e.g. Amara"
      autoComplete="given-name"
      error={formState.errors.name?.message}
      {...register('name')}
    />
  )
}

function AboutYouStep() {
  const { register, formState } = useFormContext<OnboardingForm>()
  return (
    <div className="flex flex-col gap-6">
      <Select
        label="Gender"
        hint="Used only to estimate your calorie needs."
        {...register('gender', { setValueAs: stringOrUndefined })}
      >
        <option value="">Choose…</option>
        {GENDER_OPTIONS.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </Select>
      <Input
        label="Age"
        type="number"
        inputMode="numeric"
        placeholder="e.g. 28"
        error={formState.errors.age?.message}
        {...register('age', { setValueAs: numberOrUndefined })}
      />
    </div>
  )
}

function BodyMetricsStep() {
  const { register, formState } = useFormContext<OnboardingForm>()
  return (
    <div className="flex flex-col gap-6">
      <p className="rounded-md bg-surface-secondary p-4 text-sm text-text">
        Sharing height and weight lets us calculate your daily calorie target with a proper
        formula instead of a rough estimate. <strong>Totally optional</strong> — skip if you
        prefer.
      </p>
      <Input
        label="Height (cm)"
        type="number"
        inputMode="numeric"
        placeholder="e.g. 170"
        error={formState.errors.heightCm?.message}
        {...register('heightCm', { setValueAs: numberOrUndefined })}
      />
      <Input
        label="Weight (kg)"
        type="number"
        inputMode="numeric"
        placeholder="e.g. 68"
        error={formState.errors.weightKg?.message}
        {...register('weightKg', { setValueAs: numberOrUndefined })}
      />
    </div>
  )
}

function FavoriteFoodsStep() {
  const { control } = useFormContext<OnboardingForm>()
  return (
    <Controller
      control={control}
      name="favoriteFoods"
      render={({ field }) => (
        <ChipInput
          label="Favorite foods"
          placeholder="e.g. jollof rice"
          hint="Add as many as you like — we'll favor them in your plans."
          value={field.value}
          onChange={field.onChange}
        />
      )}
    />
  )
}

function AllergiesStep() {
  const { control } = useFormContext<OnboardingForm>()
  const common = ALLERGEN_OPTIONS.map((o) => o.value as string)
  return (
    <Controller
      control={control}
      name="allergies"
      render={({ field }) => {
        const selectedCommon = field.value.filter((v) => common.includes(v))
        const custom = field.value.filter((v) => !common.includes(v))
        return (
          <div className="flex flex-col gap-6">
            <ChipGroup
              legend="Common allergies"
              options={ALLERGEN_OPTIONS.map((o) => ({ value: o.value, label: o.label }))}
              value={selectedCommon}
              onChange={(next) => field.onChange([...next, ...custom])}
            />
            <ChipInput
              label="Other allergies"
              placeholder="e.g. mango"
              hint="Anything else you need us to keep out of your plans."
              value={custom}
              onChange={(next) => field.onChange([...selectedCommon, ...next])}
            />
          </div>
        )
      }}
    />
  )
}

function DietStep() {
  const { control } = useFormContext<OnboardingForm>()
  return (
    <Controller
      control={control}
      name="dietTags"
      render={({ field }) => (
        <ChipGroup
          legend="Diet types"
          options={DIET_OPTIONS.map((o) => ({ value: o.value, label: o.label }))}
          value={field.value}
          onChange={(next) => {
            const selected = field.value as string[]
            const added = next.filter((v) => !selected.includes(v))
            // "No specific diet" is exclusive of everything else.
            if (added.includes('none')) field.onChange(['none'])
            else field.onChange(next.filter((v) => v !== 'none'))
          }}
        />
      )}
    />
  )
}

function ActivityStep() {
  const { control } = useFormContext<OnboardingForm>()
  return (
    <Controller
      control={control}
      name="activityLevel"
      render={({ field }) => (
        <RadioGroup
          label="Activity level"
          options={[...ACTIVITY_OPTIONS]}
          value={field.value}
          onChange={field.onChange}
        />
      )}
    />
  )
}

function GoalStep() {
  const { control, formState } = useFormContext<OnboardingForm>()
  return (
    <Controller
      control={control}
      name="goal"
      render={({ field }) => (
        <RadioGroup
          label="Your goal"
          options={[...GOAL_OPTIONS]}
          value={field.value}
          onChange={field.onChange}
          error={formState.errors.goal?.message}
        />
      )}
    />
  )
}

function BudgetStep() {
  const { register, formState } = useFormContext<OnboardingForm>()
  return (
    <div className="flex flex-col gap-6">
      <Input
        label="Monthly food budget"
        type="number"
        inputMode="numeric"
        placeholder="e.g. 60000"
        hint="We'll flag days that push past its weekly share — never block them."
        error={formState.errors.monthlyBudget?.message}
        {...register('monthlyBudget', { setValueAs: numberOrUndefined })}
      />
      <Select label="Currency" {...register('currency')}>
        {CURRENCY_OPTIONS.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </Select>
    </div>
  )
}

function CookingStep() {
  const { register, control } = useFormContext<OnboardingForm>()
  return (
    <div className="flex flex-col gap-6">
      <Select label="Cooking skill" {...register('skillLevel', { setValueAs: stringOrUndefined })}>
        <option value="">Choose…</option>
        {SKILL_OPTIONS.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </Select>
      <Select
        label="How do you feel about cooking?"
        {...register('willingnessToCook', { setValueAs: stringOrUndefined })}
      >
        <option value="">Choose…</option>
        {WILLINGNESS_OPTIONS.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </Select>
      <Select
        label="How often do you cook?"
        {...register('cookFrequency', { setValueAs: stringOrUndefined })}
      >
        <option value="">Choose…</option>
        {FREQUENCY_OPTIONS.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </Select>
      <Controller
        control={control}
        name="includeSnacks"
        render={({ field }) => (
          <Switch label="Include snacks in my plans" checked={field.value} onChange={field.onChange} />
        )}
      />
    </div>
  )
}

export const STEPS: StepConfig[] = [
  {
    title: 'Welcome to Foodizo',
    description: "Let's set up your meal planning in about two minutes.",
    fields: ['name'],
    skippable: false,
    Component: NameStep,
  },
  {
    title: 'About you',
    description: 'Helps us estimate your daily calorie needs.',
    fields: ['gender', 'age'],
    skippable: true,
    Component: AboutYouStep,
  },
  {
    title: 'Height & weight (optional)',
    description: 'For a more accurate calorie target.',
    fields: ['heightCm', 'weightKg'],
    skippable: true,
    Component: BodyMetricsStep,
  },
  {
    title: 'Favorite foods',
    description: "Tell us what you love — we'll plan more of it.",
    fields: ['favoriteFoods'],
    skippable: true,
    Component: FavoriteFoodsStep,
  },
  {
    title: 'Allergies',
    description: 'Anything listed here will never appear in your plans.',
    fields: ['allergies'],
    skippable: true,
    Component: AllergiesStep,
  },
  {
    title: 'Diet',
    description: 'Pick every diet your meals must satisfy.',
    fields: ['dietTags'],
    skippable: true,
    Component: DietStep,
  },
  {
    title: 'Activity level',
    description: 'How active is a typical week?',
    fields: ['activityLevel'],
    skippable: true,
    Component: ActivityStep,
  },
  {
    title: 'Your goal',
    description: 'The one thing your plan is built around.',
    fields: ['goal'],
    skippable: false,
    Component: GoalStep,
  },
  {
    title: 'Budget',
    description: 'So your plan respects your wallet too.',
    fields: ['monthlyBudget', 'currency'],
    skippable: true,
    Component: BudgetStep,
  },
  {
    title: 'Cooking style',
    description: 'Last one — how you like to cook.',
    fields: ['skillLevel', 'willingnessToCook', 'cookFrequency', 'includeSnacks'],
    skippable: true,
    Component: CookingStep,
  },
]
