import type {
  Allergen,
  DietTag,
  MealPlan,
  MealPlanDay,
  MealType,
  PlannedMeal,
  Recipe,
} from '@/data/types'
import type {
  PlanInput,
  PlanSlot,
  RecommendationContext,
  RecommendationProvider,
  ScoredRecipe,
  SwapContext,
} from '@/core/providers'

/**
 * Rule-based RecommendationProvider (PRD §6.2) — pure logic, no I/O.
 *
 * Pipeline: HARD FILTERS (safety: allergens, diets, cuisine) → weighted
 * SCORING → plan ASSEMBLY (7 days × slots, locks honored, ±10% calorie band,
 * budget-aware, variety rule).
 */

// ============================================================= HARD FILTERS

const stem = (w: string): string =>
  w.endsWith('es') ? w.slice(0, -2) : w.endsWith('s') ? w.slice(0, -1) : w

const normalizeTerm = (s: string): string => stem(s.trim().toLowerCase())

/** Lowercased, stemmed word tokens ("Ripe mangoes" → ["ripe", "mango"]). */
const wordsOf = (s: string): string[] =>
  s
    .toLowerCase()
    .split(/[^a-z_]+/)
    .filter(Boolean)
    .map(stem)

/**
 * Defense-in-depth synonyms for free-text allergies. Matching errs toward
 * exclusion — a false positive removes a safe recipe (acceptable), a false
 * negative would surface an allergen (never acceptable).
 */
const ALLERGEN_SYNONYMS: Record<string, string[]> = {
  peanut: ['groundnut'],
  groundnut: ['peanut'],
  shellfish: ['crayfish', 'prawn', 'shrimp', 'crab', 'lobster'],
  crayfish: ['shellfish'],
  tree_nut: ['almond', 'cashew', 'walnut', 'hazelnut'],
}

const expandAllergenTerms = (allergies: Allergen[]): string[] => {
  const terms = new Set<string>()
  for (const allergy of allergies) {
    const base = normalizeTerm(allergy)
    terms.add(base)
    for (const synonym of ALLERGEN_SYNONYMS[base] ?? []) terms.add(synonym)
  }
  return [...terms]
}

/**
 * True when a recipe contains any user allergen. Checks the recipe's declared
 * allergen list first, then (defense-in-depth, mainly for free-text allergies)
 * the ingredient names/normalizedNames by word inclusion.
 */
export function recipeContainsAllergen(recipe: Recipe, allergies: Allergen[]): boolean {
  if (allergies.length === 0) return false
  const terms = expandAllergenTerms(allergies)
  const declared = recipe.allergens.map(normalizeTerm)
  if (terms.some((t) => declared.includes(t))) return true
  return recipe.ingredients.some((ingredient) => {
    const hay = normalizeTerm(ingredient.normalizedName ?? ingredient.name)
    const hayWords = wordsOf(hay)
    return terms.some((t) => {
      if (hay === t) return true
      // Word-level match; terms shorter than 4 chars are skipped here to
      // avoid over-matching (e.g. "oil") — the declared-allergen check above
      // remains the primary gate for standard allergens.
      return wordsOf(t)
        .filter((w) => w.length >= 4)
        .some((w) => hayWords.includes(w))
    })
  })
}

/** Every active user diet (except 'none') must be satisfied by the recipe. */
export function satisfiesDietTags(recipe: Recipe, dietTags: DietTag[]): boolean {
  return dietTags.filter((t) => t !== 'none').every((t) => recipe.dietTags.includes(t))
}

export function matchesCuisine(recipe: Recipe, cuisines?: string[]): boolean {
  if (!cuisines || cuisines.length === 0) return true
  const wanted = cuisines.map((c) => c.trim().toLowerCase())
  return wanted.includes(recipe.cuisine.trim().toLowerCase())
}

/** The safety gate: allergens (hard), diets (hard), cuisine, meal slot. */
export function hardFilter(recipes: Recipe[], ctx: RecommendationContext): Recipe[] {
  return recipes.filter(
    (r) =>
      !recipeContainsAllergen(r, ctx.allergies) &&
      satisfiesDietTags(r, ctx.dietTags) &&
      matchesCuisine(r, ctx.cuisines) &&
      (ctx.mealType ? r.mealTypes.includes(ctx.mealType) : true),
  )
}

// ================================================================== SCORING

/**
 * Component weights (sum = 1). Rationale:
 *   calorieFit .30 — hitting the daily target is the plan's main promise
 *   budgetFit  .20 — over-budget is flagged, but prevention beats flagging
 *   skillFit   .15 — respect the cook's ability (difficulty ≤ skill)
 *   timeFit    .15 — respect willingness/frequency (prep+cook time)
 *   favorite   .10 — personal taste nudge
 *   variety    .10 — discourage repeats within a plan
 */
export const SCORE_WEIGHTS = {
  calorieFit: 0.3,
  budgetFit: 0.2,
  skillFit: 0.15,
  timeFit: 0.15,
  favoriteFood: 0.1,
  variety: 0.1,
} as const

const clamp01 = (n: number) => Math.min(Math.max(n, 0), 1)

/** Share of the daily calorie target each slot should carry. */
function mealShare(mealType: MealType | undefined, withSnacks: boolean): number {
  if (!mealType) return 1 / 3
  const shares: Record<MealType, number> = withSnacks
    ? { breakfast: 0.25, lunch: 0.35, dinner: 0.3, snack: 0.1 }
    : { breakfast: 0.3, lunch: 0.35, dinner: 0.35, snack: 0.1 }
  return shares[mealType]
}

const DIFFICULTY_RANK = { easy: 1, medium: 2, hard: 3 } as const
const SKILL_RANK = { beginner: 1, intermediate: 2, advanced: 3 } as const

/** Max comfortable prep+cook minutes by willingness, scaled by frequency. */
function timeAllowanceMins(ctx: RecommendationContext): number {
  const base =
    ctx.willingnessToCook === 'prefer_not' ? 30 : ctx.willingnessToCook === 'love' ? 120 : 60
  const factor = ctx.cookFrequency === 'rarely' ? 0.75 : ctx.cookFrequency === 'daily' ? 1.25 : 1
  return base * factor
}

function scoreComponents(
  recipe: Recipe,
  ctx: RecommendationContext,
  withSnacks: boolean,
): Record<keyof typeof SCORE_WEIGHTS, number> {
  const share = mealShare(ctx.mealType, withSnacks)
  const idealCalories = ctx.dailyCalorieTarget * share
  const calorieFit =
    idealCalories > 0
      ? clamp01(1 - Math.abs(recipe.nutritionPerServing.calories - idealCalories) / idealCalories)
      : 0

  let budgetFit = 1 // no budget set → neutral
  if (ctx.dailyBudget != null && ctx.dailyBudget > 0) {
    const mealBudget = ctx.dailyBudget * share
    budgetFit =
      recipe.estimatedCostPerServing <= mealBudget
        ? 1
        : clamp01(1 - (recipe.estimatedCostPerServing - mealBudget) / mealBudget)
  }

  const skill = SKILL_RANK[ctx.skillLevel ?? 'intermediate']
  const difficulty = DIFFICULTY_RANK[recipe.difficulty]
  const skillFit = difficulty <= skill ? 1 : difficulty - skill === 1 ? 0.25 : 0

  const allowance = timeAllowanceMins(ctx)
  const totalTime = recipe.prepTimeMins + recipe.cookTimeMins
  const timeFit = totalTime <= allowance ? 1 : clamp01(1 - (totalTime - allowance) / allowance)

  const favorites = ctx.favoriteFoods.map(normalizeTerm).filter((f) => f.length > 0)
  const haystack = [
    normalizeTerm(recipe.name),
    ...recipe.tags.map(normalizeTerm),
    ...recipe.ingredients.map((i) => normalizeTerm(i.normalizedName ?? i.name)),
  ]
  const favoriteFood =
    favorites.length > 0 && favorites.some((f) => haystack.some((h) => h.includes(f))) ? 1 : 0

  const uses = (ctx.usedRecipeIds ?? []).filter((id) => id === recipe.id).length
  const variety = uses === 0 ? 1 : uses === 1 ? 0.15 : 0

  return { calorieFit, budgetFit, skillFit, timeFit, favoriteFood, variety }
}

// ================================================================== PLANNER

const CALORIE_TOLERANCE = 0.1 // ±10% (PRD §4.2)
const ADJUSTMENT_ITERATIONS = 4

function addDaysISO(isoDate: string, days: number): string {
  const d = new Date(`${isoDate}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

type MainMeal = 'breakfast' | 'lunch' | 'dinner'
const MAIN_MEALS: MainMeal[] = ['breakfast', 'lunch', 'dinner']

function plannedMealsOfDay(day: MealPlanDay): PlannedMeal[] {
  return [day.breakfast, day.lunch, day.dinner, ...(day.snacks ?? [])].filter(
    (m): m is PlannedMeal => m != null,
  )
}

function newId(): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `plan-${Math.random().toString(36).slice(2)}`
}

export class RuleBasedRecommendationProvider implements RecommendationProvider {
  scoreRecipes(candidates: Recipe[], ctx: RecommendationContext): ScoredRecipe[] {
    const withSnacks = false // slot share default; planner passes mealType explicitly
    const safe = hardFilter(candidates, ctx)
    const scored = safe.map((recipe) => {
      const breakdown = scoreComponents(recipe, ctx, withSnacks)
      const score = (Object.keys(SCORE_WEIGHTS) as Array<keyof typeof SCORE_WEIGHTS>).reduce(
        (sum, key) => sum + SCORE_WEIGHTS[key] * breakdown[key],
        0,
      )
      return { recipe, score, breakdown }
    })
    // Deterministic: score desc, then id asc.
    return scored.sort((a, b) => b.score - a.score || a.recipe.id.localeCompare(b.recipe.id))
  }

  generateWeeklyPlan(input: PlanInput): MealPlan {
    const { profile, recipes, weekStartDate, targetCaloriesPerDay, previousPlan } = input
    const withSnacks = input.includeSnacks ?? profile.includeSnacks
    const baseCtx: RecommendationContext = {
      allergies: profile.allergies,
      dietTags: profile.dietTags,
      cuisines: input.cuisines,
      goal: profile.goal,
      dailyCalorieTarget: targetCaloriesPerDay,
      dailyBudget:
        profile.monthlyBudget != null && profile.monthlyBudget > 0
          ? profile.monthlyBudget / 4.33 / 7
          : undefined,
      skillLevel: profile.skillLevel,
      willingnessToCook: profile.willingnessToCook,
      cookFrequency: profile.cookFrequency,
      favoriteFoods: profile.favoriteFoods,
    }

    // Safety gate once for the whole pool; everything downstream is safe.
    const safePool = hardFilter(recipes, baseCtx)
    const recipeById = new Map(safePool.map((r) => [r.id, r]))
    const poolFor = (meal: MealType) => safePool.filter((r) => r.mealTypes.includes(meal))

    const usedIds: string[] = []
    const days: MealPlanDay[] = []

    for (let dayIndex = 0; dayIndex < 7; dayIndex++) {
      const date = addDaysISO(weekStartDate, dayIndex)
      const day: MealPlanDay = {
        date,
        dayOfWeek: new Date(`${date}T00:00:00Z`).getUTCDay(),
      }

      // 1) Carry over locked meals from the previous plan (matched by day index).
      const prevDay = previousPlan?.days[dayIndex]
      for (const meal of MAIN_MEALS) {
        const prev = prevDay?.[meal]
        if (prev?.locked && recipeById.has(prev.recipeId)) {
          day[meal] = { ...prev }
          usedIds.push(prev.recipeId)
        }
      }
      const lockedSnacks = (prevDay?.snacks ?? []).filter(
        (s) => s.locked && recipeById.has(s.recipeId),
      )
      if (lockedSnacks.length > 0) {
        day.snacks = lockedSnacks.map((s) => ({ ...s }))
        usedIds.push(...lockedSnacks.map((s) => s.recipeId))
      }

      // 2) Fill the open slots.
      for (const meal of MAIN_MEALS) {
        if (day[meal]) continue
        const pick = this.pickBest(poolFor(meal), baseCtx, meal, usedIds, withSnacks)
        if (pick) {
          day[meal] = { recipeId: pick.id, servings: 1, locked: false }
          usedIds.push(pick.id)
        }
      }
      if (withSnacks && (day.snacks?.length ?? 0) === 0) {
        const pick = this.pickBest(poolFor('snack'), baseCtx, 'snack', usedIds, withSnacks)
        if (pick) {
          day.snacks = [{ recipeId: pick.id, servings: 1, locked: false }]
          usedIds.push(pick.id)
        }
      }

      // 3) Nudge the day into the ±10% calorie band where the pool allows.
      this.adjustDayToBand(day, poolFor, recipeById, targetCaloriesPerDay, usedIds)

      days.push(day)
    }

    const estimatedWeeklyCost = days
      .flatMap(plannedMealsOfDay)
      .reduce((sum, meal) => {
        const recipe = recipeById.get(meal.recipeId)
        return sum + (recipe ? recipe.estimatedCostPerServing * meal.servings : 0)
      }, 0)

    return {
      id: newId(),
      weekStartDate,
      days,
      targetCaloriesPerDay,
      estimatedWeeklyCost: Math.round(estimatedWeeklyCost),
      createdAt: new Date().toISOString(),
      profileSnapshot: {
        dietTags: [...profile.dietTags],
        allergies: [...profile.allergies],
        goal: profile.goal,
        skillLevel: profile.skillLevel,
        monthlyBudget: profile.monthlyBudget,
        currency: profile.currency,
      },
    }
  }

  suggestSwap(slot: PlanSlot, plan: MealPlan, ctx: SwapContext): Recipe[] {
    const day = plan.days[slot.dayIndex]
    const current =
      slot.mealType === 'snack'
        ? day?.snacks?.[slot.snackIndex ?? 0]
        : day?.[slot.mealType as MainMeal]

    // Variety: everything else already in the plan counts as used.
    const usedRecipeIds = plan.days
      .flatMap(plannedMealsOfDay)
      .map((m) => m.recipeId)
      .filter((id) => id !== current?.recipeId)

    const alternatives = ctx.candidates.filter((r) => r.id !== current?.recipeId)
    const scored = this.scoreRecipes(alternatives, {
      ...ctx,
      mealType: slot.mealType,
      usedRecipeIds,
    })
    return scored.slice(0, ctx.limit ?? 5).map((s) => s.recipe)
  }

  // ------------------------------------------------------------- internals

  /** Best-scoring candidate, preferring unused recipes (variety rule §4.2). */
  private pickBest(
    candidates: Recipe[],
    baseCtx: RecommendationContext,
    mealType: MealType,
    usedIds: string[],
    withSnacks: boolean,
  ): Recipe | undefined {
    const fresh = candidates.filter((c) => !usedIds.includes(c.id))
    // Pool too small → allow repeats rather than leaving the slot empty.
    const pool = fresh.length > 0 ? fresh : candidates
    const ctx = { ...baseCtx, mealType, usedRecipeIds: usedIds }
    const scored = pool.map((recipe) => {
      const breakdown = scoreComponents(recipe, ctx, withSnacks)
      const score = (Object.keys(SCORE_WEIGHTS) as Array<keyof typeof SCORE_WEIGHTS>).reduce(
        (sum, key) => sum + SCORE_WEIGHTS[key] * breakdown[key],
        0,
      )
      return { recipe, score }
    })
    scored.sort((a, b) => b.score - a.score || a.recipe.id.localeCompare(b.recipe.id))
    return scored[0]?.recipe
  }

  /**
   * Greedy corrective pass: while the day is outside target ±10%, replace the
   * unlocked slot whose best alternative moves the total closest to target.
   * Locked meals are never touched; only safe-pool candidates are considered.
   */
  private adjustDayToBand(
    day: MealPlanDay,
    poolFor: (meal: MealType) => Recipe[],
    recipeById: Map<string, Recipe>,
    target: number,
    usedIds: string[],
  ): void {
    const band = target * CALORIE_TOLERANCE
    const caloriesOf = (meal: PlannedMeal) =>
      (recipeById.get(meal.recipeId)?.nutritionPerServing.calories ?? 0) * meal.servings
    const dayTotal = () => plannedMealsOfDay(day).reduce((sum, m) => sum + caloriesOf(m), 0)

    for (let iteration = 0; iteration < ADJUSTMENT_ITERATIONS; iteration++) {
      const total = dayTotal()
      if (Math.abs(total - target) <= band) return

      let best:
        | { meal: MainMeal; candidate: Recipe; oldId: string; diff: number }
        | undefined
      let bestDiff = Math.abs(total - target)

      for (const meal of MAIN_MEALS) {
        const current = day[meal]
        if (!current || current.locked) continue
        const currentCalories = caloriesOf(current)
        for (const candidate of poolFor(meal)) {
          if (candidate.id === current.recipeId || usedIds.includes(candidate.id)) continue
          const newTotal = total - currentCalories + candidate.nutritionPerServing.calories
          const diff = Math.abs(newTotal - target)
          if (diff < bestDiff) {
            bestDiff = diff
            best = { meal, candidate, oldId: current.recipeId, diff }
          }
        }
      }

      if (!best) return // pool doesn't allow improvement
      day[best.meal] = { recipeId: best.candidate.id, servings: 1, locked: false }
      const oldIndex = usedIds.indexOf(best.oldId)
      if (oldIndex >= 0) usedIds.splice(oldIndex, 1)
      usedIds.push(best.candidate.id)
    }
  }
}

/** Shared singleton — the app's default recommendation provider. */
export const ruleBasedRecommender: RecommendationProvider = new RuleBasedRecommendationProvider()
