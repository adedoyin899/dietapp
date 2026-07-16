import { z } from 'zod'

/**
 * Onboarding form schema (PRD §4.1). Only name and goal are required;
 * everything else is optional or defaulted.
 */

export const GENDER_OPTIONS = [
  { value: 'female', label: 'Female' },
  { value: 'male', label: 'Male' },
  { value: 'non_binary', label: 'Non-binary' },
  { value: 'prefer_not_to_say', label: 'Prefer not to say' },
] as const

export const ALLERGEN_OPTIONS = [
  { value: 'peanuts', label: 'Peanuts' },
  { value: 'tree_nuts', label: 'Tree nuts' },
  { value: 'shellfish', label: 'Shellfish' },
  { value: 'fish', label: 'Fish' },
  { value: 'gluten', label: 'Gluten' },
  { value: 'dairy', label: 'Dairy' },
  { value: 'eggs', label: 'Eggs' },
  { value: 'soy', label: 'Soy' },
  { value: 'sesame', label: 'Sesame' },
] as const

export const DIET_OPTIONS = [
  { value: 'none', label: 'No specific diet' },
  { value: 'vegetarian', label: 'Vegetarian' },
  { value: 'vegan', label: 'Vegan' },
  { value: 'pescatarian', label: 'Pescatarian' },
  { value: 'diabetic_friendly', label: 'Diabetic-friendly' },
  { value: 'kosher', label: 'Kosher' },
  { value: 'halal', label: 'Halal' },
  { value: 'gluten_free', label: 'Gluten-free' },
  { value: 'keto', label: 'Keto' },
  { value: 'low_carb', label: 'Low-carb' },
  { value: 'dairy_free', label: 'Dairy-free' },
] as const

export const ACTIVITY_OPTIONS = [
  { value: 'sedentary', label: 'Sedentary', description: 'Mostly sitting; little exercise' },
  { value: 'lightly_active', label: 'Lightly active', description: 'Light exercise 1–3 days a week' },
  { value: 'moderately_active', label: 'Moderately active', description: 'Exercise 3–5 days a week' },
  { value: 'very_active', label: 'Very active', description: 'Hard exercise 6–7 days a week' },
  { value: 'athlete', label: 'Athlete', description: 'Training twice a day or physical job' },
] as const

export const GOAL_OPTIONS = [
  { value: 'general_health', label: 'General health', description: 'Eat better, feel better' },
  { value: 'weight_loss', label: 'Weight loss', description: 'A steady, sustainable deficit' },
  { value: 'weight_gain', label: 'Weight gain', description: 'Build up with a calorie surplus' },
  { value: 'fitness', label: 'Muscle & fitness', description: 'Fuel training and recovery' },
  { value: 'maintain', label: 'Maintain', description: 'Keep things as they are' },
] as const

export const SKILL_OPTIONS = [
  { value: 'beginner', label: 'Beginner' },
  { value: 'intermediate', label: 'Intermediate' },
  { value: 'advanced', label: 'Advanced' },
] as const

export const WILLINGNESS_OPTIONS = [
  { value: 'prefer_not', label: 'Prefer not to cook' },
  { value: 'sometimes', label: 'Sometimes' },
  { value: 'love', label: 'Love to cook' },
] as const

export const FREQUENCY_OPTIONS = [
  { value: 'rarely', label: 'Rarely' },
  { value: 'few_per_week', label: 'A few times a week' },
  { value: 'daily', label: 'Daily' },
] as const

export const CURRENCY_OPTIONS = [
  { value: 'NGN', label: '₦ Nigerian Naira (NGN)' },
  { value: 'USD', label: '$ US Dollar (USD)' },
  { value: 'EUR', label: '€ Euro (EUR)' },
  { value: 'GBP', label: '£ British Pound (GBP)' },
  { value: 'GHS', label: '₵ Ghanaian Cedi (GHS)' },
  { value: 'KES', label: 'KSh Kenyan Shilling (KES)' },
  { value: 'ZAR', label: 'R South African Rand (ZAR)' },
] as const

const values = <T extends readonly { value: string }[]>(options: T) =>
  options.map((o) => o.value) as [T[number]['value'], ...Array<T[number]['value']>]

export const onboardingSchema = z.object({
  name: z.string().trim().min(1, 'Please tell us your name'),
  gender: z.enum(values(GENDER_OPTIONS)).optional(),
  age: z
    .number({ invalid_type_error: 'Enter your age as a number' })
    .int('Enter a whole number')
    .min(10, 'Age must be at least 10')
    .max(120, 'Age must be 120 or less')
    .optional(),
  heightCm: z
    .number({ invalid_type_error: 'Enter your height in cm' })
    .min(100, 'Height should be 100–250 cm')
    .max(250, 'Height should be 100–250 cm')
    .optional(),
  weightKg: z
    .number({ invalid_type_error: 'Enter your weight in kg' })
    .min(30, 'Weight should be 30–300 kg')
    .max(300, 'Weight should be 30–300 kg')
    .optional(),
  favoriteFoods: z.array(z.string()),
  allergies: z.array(z.string()),
  dietTags: z.array(z.enum(values(DIET_OPTIONS))),
  activityLevel: z.enum(values(ACTIVITY_OPTIONS)).optional(),
  goal: z.enum(values(GOAL_OPTIONS), {
    required_error: 'Choose a goal to continue',
    invalid_type_error: 'Choose a goal to continue',
  }),
  monthlyBudget: z
    .number({ invalid_type_error: 'Enter your budget as a number' })
    .positive('Enter an amount above 0')
    .optional(),
  currency: z.string().min(1),
  skillLevel: z.enum(values(SKILL_OPTIONS)).optional(),
  willingnessToCook: z.enum(values(WILLINGNESS_OPTIONS)).optional(),
  cookFrequency: z.enum(values(FREQUENCY_OPTIONS)).optional(),
  includeSnacks: z.boolean(),
})

export type OnboardingForm = z.infer<typeof onboardingSchema>

/** setValueAs helper: empty inputs become undefined instead of NaN. */
export const numberOrUndefined = (v: unknown): number | undefined => {
  if (v === '' || v == null) return undefined
  const n = Number(v)
  return Number.isNaN(n) ? undefined : n
}

/** setValueAs helper for optional selects: '' becomes undefined. */
export const stringOrUndefined = (v: unknown): string | undefined =>
  v === '' || v == null ? undefined : String(v)
