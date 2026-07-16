import { describe, expect, it } from 'vitest'
import { matchRecipes, normalizeIngredient, parsePantryInput } from '@/core/fridgeMatcher'
import { SEED_RECIPES } from '@/data/seed'
import type { Ingredient, Recipe } from '@/data/types'

// ------------------------------------------------------------------ fixtures

const ing = (name: string, normalizedName?: string, optional?: boolean): Ingredient => ({
  name,
  quantity: 1,
  unit: 'piece',
  ...(normalizedName ? { normalizedName } : {}),
  ...(optional ? { optional } : {}),
})

let counter = 0
function makeRecipe(overrides: Partial<Recipe> = {}): Recipe {
  const id = overrides.id ?? `f${counter++}`
  return {
    id,
    name: `Recipe ${id}`,
    description: 'test',
    cuisine: 'Nigerian',
    mealTypes: ['dinner'],
    ingredients: [ing('Rice', 'rice')],
    steps: ['Cook.'],
    prepTimeMins: 10,
    cookTimeMins: 20,
    servings: 2,
    nutritionPerServing: { calories: 500, protein: 20, carbs: 60, fat: 15 },
    dietTags: [],
    allergens: [],
    estimatedCostPerServing: 500,
    costCurrency: 'NGN',
    difficulty: 'easy',
    tags: [],
    ...overrides,
  }
}

// -------------------------------------------------------------- normalization

describe('normalizeIngredient', () => {
  it('lowercases, trims and singularizes', () => {
    expect(normalizeIngredient('  Tomatoes ')).toBe('tomato')
    expect(normalizeIngredient('Onions')).toBe('onion')
    expect(normalizeIngredient('Berries')).toBe('berry')
    expect(normalizeIngredient('Dishes')).toBe('dish')
    expect(normalizeIngredient('Couscous')).toBe('couscous') // not "couscou"
  })

  it('strips quantities, units and fractions', () => {
    expect(normalizeIngredient('2 cups rice')).toBe('rice')
    expect(normalizeIngredient('500g chicken')).toBe('chicken')
    expect(normalizeIngredient('1/2 tsp nutmeg')).toBe('nutmeg')
    expect(normalizeIngredient('½ tbsp honey')).toBe('honey')
  })

  it('strips preparation descriptors and parentheticals', () => {
    expect(normalizeIngredient('Ripe plantains (sliced)')).toBe('plantain')
    expect(normalizeIngredient('fresh ground crayfish')).toBe('crayfish')
    expect(normalizeIngredient('Tomatoes, diced')).toBe('tomato')
  })

  it('applies synonyms onto canonical forms', () => {
    expect(normalizeIngredient('Bell peppers')).toBe('pepper')
    expect(normalizeIngredient('red pepper')).toBe('pepper')
    expect(normalizeIngredient('Groundnuts')).toBe('peanut')
    expect(normalizeIngredient('eggplants')).toBe('aubergine')
    expect(normalizeIngredient('cilantro')).toBe('coriander')
    expect(normalizeIngredient('Maggi')).toBe('stock cube')
  })

  it('does not confuse groundnut with the descriptor "ground"', () => {
    expect(normalizeIngredient('groundnut oil')).toBe('peanut oil')
  })
})

describe('parsePantryInput', () => {
  it('splits on commas, newlines and semicolons, normalizing each entry', () => {
    expect(parsePantryInput('Tomatoes, rice\nonions; Bell peppers')).toEqual([
      'tomato',
      'rice',
      'onion',
      'pepper',
    ])
  })

  it('drops empties and dedupes after normalization', () => {
    expect(parsePantryInput('tomato, Tomatoes,, \n , tomato paste')).toEqual([
      'tomato',
      'tomato paste',
    ])
  })

  it('returns [] for blank input', () => {
    expect(parsePantryInput('   \n , ; ')).toEqual([])
  })
})

// -------------------------------------------------------------------- matching

describe('matchRecipes', () => {
  const stewIngredients = [
    ing('Chicken', 'chicken'),
    ing('Tomatoes', 'tomato'),
    ing('Onions', 'onion'),
    ing('Vegetable oil', 'vegetable oil'),
  ]

  it('computes counts, percentage and missing list for partial matches', () => {
    const stew = makeRecipe({ id: 'stew', ingredients: stewIngredients })
    const [match] = matchRecipes(['chicken', 'tomato'], [stew])
    expect(match).toMatchObject({
      haveCount: 2,
      totalCount: 4,
      matchPct: 50,
      missing: ['Onions', 'Vegetable oil'],
    })
  })

  it('reports 100% with empty missing when everything is on hand', () => {
    const stew = makeRecipe({ id: 'stew', ingredients: stewIngredients })
    const [match] = matchRecipes(
      parsePantryInput('chicken, tomatoes, onions, vegetable oil'),
      [stew],
    )
    expect(match?.matchPct).toBe(100)
    expect(match?.missing).toEqual([])
  })

  it('ignores optional ingredients and staples (salt, water) in both counts', () => {
    const recipe = makeRecipe({
      id: 'r',
      ingredients: [
        ing('Rice', 'rice'),
        ing('Salt', 'salt'),
        ing('Water', 'water'),
        ing('Spinach', 'spinach', true), // optional
      ],
    })
    const [match] = matchRecipes(['rice'], [recipe])
    expect(match).toMatchObject({ haveCount: 1, totalCount: 1, matchPct: 100, missing: [] })
  })

  it('matches through synonyms and plurals end-to-end', () => {
    const suya = makeRecipe({
      id: 'suya',
      ingredients: [ing('Roasted groundnuts', 'peanuts'), ing('Beef', 'beef')],
    })
    const [match] = matchRecipes(parsePantryInput('Peanuts\nbeef'), [suya])
    expect(match?.matchPct).toBe(100)
  })

  it('covers a general recipe ingredient with a more specific pantry item', () => {
    const recipe = makeRecipe({ id: 'r', ingredients: [ing('Chicken', 'chicken')] })
    const [match] = matchRecipes(['chicken thighs'], [recipe])
    expect(match?.matchPct).toBe(100)
  })

  it('omits recipes with zero matched ingredients', () => {
    const stew = makeRecipe({ id: 'stew', ingredients: stewIngredients })
    expect(matchRecipes(['quinoa'], [stew])).toEqual([])
  })

  it('ranks by match percentage, then have-count, deterministically', () => {
    const a = makeRecipe({ id: 'a', ingredients: [ing('Rice', 'rice'), ing('Beans', 'beans')] })
    const b = makeRecipe({ id: 'b', ingredients: [ing('Rice', 'rice')] })
    const c = makeRecipe({
      id: 'c',
      ingredients: [ing('Rice', 'rice'), ing('Beans', 'beans'), ing('Fish', 'fish'), ing('Okra', 'okra')],
    })
    const results = matchRecipes(['rice', 'beans'], [c, a, b])
    expect(results.map((m) => m.recipe.id)).toEqual(['a', 'b', 'c']) // 100%, 100% (fewer), 50%
  })

  it('NEVER returns a recipe containing a user allergen, even at 100% match', () => {
    const peanutStew = makeRecipe({
      id: 'peanut-stew',
      allergens: ['peanuts'],
      ingredients: [ing('Peanuts', 'peanuts')],
    })
    expect(matchRecipes(['peanuts'], [peanutStew], { allergies: ['peanuts'] })).toEqual([])
  })

  it('respects diet and cuisine constraints via the shared hard filters', () => {
    const meaty = makeRecipe({ id: 'meaty', dietTags: [], ingredients: [ing('Rice', 'rice')] })
    const veganNg = makeRecipe({
      id: 'vegan-ng',
      dietTags: ['vegan', 'vegetarian', 'dairy_free'],
      ingredients: [ing('Rice', 'rice')],
    })
    const veganIt = makeRecipe({
      id: 'vegan-it',
      cuisine: 'Italian',
      dietTags: ['vegan', 'vegetarian', 'dairy_free'],
      ingredients: [ing('Rice', 'rice')],
    })
    const results = matchRecipes(['rice'], [meaty, veganNg, veganIt], {
      dietTags: ['vegan'],
      cuisines: ['Nigerian'],
    })
    expect(results.map((m) => m.recipe.id)).toEqual(['vegan-ng'])
  })

  it('works over the real seed: common Nigerian staples surface real matches', () => {
    const pantry = parsePantryInput(
      'rice, tomatoes, bell peppers, onions, vegetable oil, scotch bonnet',
    )
    const results = matchRecipes(pantry, SEED_RECIPES)
    expect(results.length).toBeGreaterThan(0)
    expect(results[0]!.matchPct).toBeGreaterThanOrEqual(results[results.length - 1]!.matchPct)
    const jollof = results.find((m) => m.recipe.id === 'jollof-rice')
    expect(jollof).toBeDefined()
    expect(jollof!.matchPct).toBeGreaterThanOrEqual(50)
    expect(jollof!.missing.length).toBeGreaterThan(0) // stock, curry, thyme, bay leaves…
  })
})
