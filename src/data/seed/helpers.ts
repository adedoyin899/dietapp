import type { Ingredient, Nutrition } from '@/data/types'

/** Ingredient shorthand. normalizedName is mandatory in the seed (fridge matching). */
export function ing(
  name: string,
  quantity: number,
  unit: string,
  normalizedName: string,
  optional?: boolean,
): Ingredient {
  return optional
    ? { name, quantity, unit, normalizedName, optional }
    : { name, quantity, unit, normalizedName }
}

/** Nutrition shorthand — fiber/sugar/sodium are required for seed recipes. */
export function nut(
  calories: number,
  protein: number,
  carbs: number,
  fat: number,
  fiber: number,
  sugar: number,
  sodium: number,
): Nutrition {
  return { calories, protein, carbs, fat, fiber, sugar, sodium }
}

/** Deterministic royalty-free placeholder image, keyed by recipe id. */
export function placeholderImage(id: string): string {
  return `https://picsum.photos/seed/foodizo-${id}/640/480`
}
