import type { Allergen, DietTag, Recipe } from '@/data/types'
import type { RecommendationContext } from '@/core/providers'
import { hardFilter } from '@/core/ruleBasedRecommender'

/**
 * Cook-from-fridge matching (PRD §4.5) — pure functions, no I/O.
 * Pantry text → normalized ingredient list → recipes ranked by the share of
 * required ingredients the user already has, with the missing ones listed.
 * Allergy/diet/cuisine constraints reuse the recommender's hard filters, so
 * fridge results carry the same safety guarantee as the planner.
 */

export interface FridgeMatch {
  recipe: Recipe
  /** Required (non-optional, non-staple) ingredients the user has. */
  haveCount: number
  /** Required ingredients the recipe needs. */
  totalCount: number
  /** 0–100, rounded. */
  matchPct: number
  /** Display names of the required ingredients still missing. */
  missing: string[]
}

/** Constraints honored by matchRecipes; all optional. */
export interface FridgeContext {
  allergies?: Allergen[]
  dietTags?: DietTag[]
  cuisines?: string[]
}

// -------------------------------------------------------------- normalization

/** Tokens that describe quantity/packaging, never identity. */
const UNITS = new Set([
  'g', 'kg', 'mg', 'ml', 'cl', 'l', 'litre', 'liter', 'gram', 'kilo',
  'cup', 'tbsp', 'tsp', 'tablespoon', 'teaspoon', 'pinch', 'handful',
  'piece', 'pc', 'pcs', 'clove', 'slice', 'tin', 'can', 'pack', 'sachet', 'bunch',
])

/** Preparation/size adjectives that don't change what the ingredient is. */
const DESCRIPTORS = new Set([
  'fresh', 'ripe', 'raw', 'cooked', 'boiled', 'roasted', 'smoked', 'dried', 'frozen',
  'chopped', 'diced', 'sliced', 'minced', 'grated', 'shredded', 'crushed', 'ground',
  'large', 'medium', 'small', 'whole', 'boneless', 'skinless', 'peeled',
  'warm', 'hot', 'cold', 'of',
])

/**
 * Phrase-level synonyms applied AFTER tokenization/singularization.
 * Maps regional/alternate names onto one canonical form so pantry entries
 * and recipe normalizedNames land in the same space.
 */
const SYNONYMS: Record<string, string> = {
  'bell pepper': 'pepper',
  'red pepper': 'pepper',
  'green pepper': 'pepper',
  'sweet pepper': 'pepper',
  tatashe: 'pepper',
  groundnut: 'peanut',
  eggplant: 'aubergine',
  'garden egg': 'aubergine',
  cilantro: 'coriander',
  scallion: 'spring onion',
  garbanzo: 'chickpea',
  'garbanzo bean': 'chickpea',
  maggi: 'stock cube',
  'seasoning cube': 'stock cube',
  'bouillon cube': 'stock cube',
  courgette: 'zucchini',
}

/** Always-available staples — excluded from both sides of the count. */
const STAPLES = new Set(['salt', 'water'])

function singularize(word: string): string {
  if (word.endsWith('ies') && word.length > 4) return `${word.slice(0, -3)}y` // berries → berry
  if (word.endsWith('oes')) return word.slice(0, -2) // tomatoes → tomato
  if (/(ss|us)$/.test(word)) return word // glass, couscous
  if (/(s|x|z|ch|sh)es$/.test(word)) return word.slice(0, -2) // dishes → dish
  if (word.endsWith('s')) return word.slice(0, -1) // onions → onion
  return word
}

/**
 * "2 cups Ripe Tomatoes (diced)" → "tomato".
 * Lowercases, strips parentheticals/quantities/units/descriptors,
 * singularizes each word, then applies phrase synonyms.
 */
export function normalizeIngredient(raw: string): string {
  const cleaned = (raw.split(',')[0] ?? '')
    .toLowerCase()
    .replace(/\([^)]*\)/g, ' ') // parentheticals
    .replace(/[¼½¾]/g, ' ')
    .replace(/\d+([./]\d+)?/g, ' ') // numbers & fractions

  const words = cleaned
    .split(/[^a-z_]+/)
    .filter((w) => w.length > 0)
    .map(singularize) // singularize BEFORE unit filtering ("cups" → "cup")
    .filter((w) => !UNITS.has(w) && !DESCRIPTORS.has(w))
    .map((w) => SYNONYMS[w] ?? w) // word-level synonyms (groundnut → peanut)

  const phrase = words.join(' ').trim()
  return SYNONYMS[phrase] ?? phrase // phrase-level synonyms (bell pepper → pepper)
}

/**
 * Free-text pantry input → normalized, deduplicated ingredient list.
 * Splits on commas, newlines and semicolons; preserves first-seen order.
 */
export function parsePantryInput(text: string): string[] {
  const seen = new Set<string>()
  const result: string[] = []
  for (const chunk of text.split(/[\n;,]+/)) {
    const normalized = normalizeIngredient(chunk)
    if (normalized.length > 0 && !seen.has(normalized)) {
      seen.add(normalized)
      result.push(normalized)
    }
  }
  return result
}

// -------------------------------------------------------------------- matching

const wordsOf = (phrase: string): string[] => phrase.split(' ').filter(Boolean)

/**
 * A pantry item covers a recipe ingredient when the normalized phrases are
 * equal, or every word of the recipe ingredient appears in the pantry item
 * (so "chicken thigh" in the pantry covers a recipe's "chicken"). This can
 * be slightly generous ("tomato paste" covers "tomato") — acceptable for
 * suggestions, unlike allergen matching which must never be generous.
 */
function pantryCovers(pantryItem: string, recipeIngredient: string): boolean {
  if (pantryItem === recipeIngredient) return true
  const pantryWords = wordsOf(pantryItem)
  const recipeWords = wordsOf(recipeIngredient)
  return recipeWords.length > 0 && recipeWords.every((w) => pantryWords.includes(w))
}

/**
 * Ranks safe recipes by how much of them the pantry already covers.
 * - Optional ingredients and staples (salt, water) are excluded from counts.
 * - Recipes with zero matched ingredients are omitted.
 * - Sorted by matchPct desc, then haveCount desc, then id (deterministic).
 */
export function matchRecipes(
  pantry: string[],
  recipes: Recipe[],
  ctx: FridgeContext = {},
): FridgeMatch[] {
  const filterCtx: RecommendationContext = {
    allergies: ctx.allergies ?? [],
    dietTags: ctx.dietTags ?? [],
    cuisines: ctx.cuisines,
    goal: 'maintain',
    dailyCalorieTarget: 0,
    favoriteFoods: [],
  }
  const safe = hardFilter(recipes, filterCtx)
  const normalizedPantry = pantry.map(normalizeIngredient).filter((p) => p.length > 0)

  const matches: FridgeMatch[] = []
  for (const recipe of safe) {
    const required = recipe.ingredients.filter((ingredient) => {
      if (ingredient.optional) return false
      const normalized = normalizeIngredient(ingredient.normalizedName ?? ingredient.name)
      return !STAPLES.has(normalized)
    })
    if (required.length === 0) continue

    let haveCount = 0
    const missing: string[] = []
    for (const ingredient of required) {
      const normalized = normalizeIngredient(ingredient.normalizedName ?? ingredient.name)
      if (normalizedPantry.some((item) => pantryCovers(item, normalized))) {
        haveCount++
      } else {
        missing.push(ingredient.name)
      }
    }

    if (haveCount === 0) continue
    matches.push({
      recipe,
      haveCount,
      totalCount: required.length,
      matchPct: Math.round((haveCount / required.length) * 100),
      missing,
    })
  }

  return matches.sort(
    (a, b) =>
      b.matchPct - a.matchPct ||
      b.haveCount - a.haveCount ||
      a.recipe.id.localeCompare(b.recipe.id),
  )
}
