# Foodizo — Meal & Recipe Planner (PRD)

**Product name (working):** Foodizo
**Version:** 1.0 (MVP)
**Owner:** KayKav Academy
**Status:** Ready for build
**Platform:** Web (responsive, mobile-first)
**Last updated:** 2026-07-01

---

## 1. Summary

Foodizo is a local-first web app that turns a short onboarding questionnaire into a personalized weekly meal plan. It recommends recipes that respect the user's diet, allergies, budget, cooking ability, and health goals, tells them what each meal costs and contains nutritionally, and can suggest recipes from ingredients they already have.

The MVP ships with a **curated recipe dataset** and **rule-based recommendations**, but every recommendation and nutrition calculation sits behind a provider interface so an AI/LLM backend can be dropped in later without a rewrite.

---

## 2. Goals & non-goals

### Goals (v1)
- Get a user from zero to a usable weekly meal plan in under 3 minutes.
- Personalize plans across diet, allergies, budget, skill, and goal.
- Show calorie and macro information for every meal and every day.
- Let users find "what can I cook right now" from ingredients on hand.
- Feel premium, minimal, and accessible — including a genuinely accessible dark mode.
- No login, no server: everything persists in the browser.

### Non-goals (deferred to v2+)
These appear in the discovery board but are **out of MVP scope**:
- Restaurant/chef recommendations and "buy pre-cooked from specific restaurants."
- Weather-based suggestions (e.g. ice cream when hot) and water reminders.
- Meal-plan sharing / export to others.
- "Food shuffle" (random meal) and non-repetitive timetable generation as standalone features (basic variety is handled by the planner, but these are not surfaced as features yet).
- Multi-user accounts, cloud sync, social features.

---

## 3. Target user

A busy individual who wants to eat according to a goal (health, weight, fitness) without spending mental energy on planning. They may cook a little, a lot, or reluctantly, and they care about staying within a monthly food budget. Regional focus is **both Nigerian/local and international**, with the user filtering by cuisine.

---

## 4. MVP feature set

### 4.1 Onboarding & profile
A guided, multi-step questionnaire (with progress indicator) that builds the user profile. All answers are editable later from a Profile screen.

**Collected fields:**
- Name
- Gender
- Age
- **Height & weight** *(added; optional — see note below)*
- Favorite foods (free multi-entry)
- Allergies (multi-select + free entry; e.g. peanuts, shellfish, gluten, dairy, eggs, soy)
- Diet type(s) (multi-select): None, Vegetarian, Vegan, Pescatarian, Diabetic-friendly, Kosher, Halal, Gluten-free, Keto, Low-carb, Dairy-free
- Activity level: Sedentary, Lightly active, Moderately active, Very active, Athlete
- Goal: General health, Weight loss, Weight gain, Muscle/fitness, Maintain
- Monthly food budget (amount + currency; default ₦, NGN)
- Cooking skill level: Beginner, Intermediate, Advanced
- Willingness to cook: Prefer not to, Sometimes, Love to cook
- Cooking frequency: Rarely, A few times a week, Daily

> **Engineering note — height & weight.** The original brief didn't include height/weight, but accurate per-day calorie targets (Mifflin-St Jeor) require them. Decision: include them as **optional** fields. When provided, we compute BMR → TDEE → goal-adjusted target. When skipped, we fall back to an age/gender/activity heuristic band and clearly label the target as an estimate. This keeps onboarding short while enabling real nutrition math.

**Onboarding rules**
- Each step is skippable except Name and Goal.
- Onboarding completion sets `onboardingComplete = true` and triggers the first plan generation offer.
- Re-running onboarding never destroys existing meal plans.

### 4.2 Weekly meal plan generation
- Generates a **7-day plan** (breakfast, lunch, dinner; snacks optional per user preference).
- Each day targets the user's daily calorie goal within a tolerance band (±10%).
- Total plan cost is estimated and compared against the **weekly slice of the monthly budget** (monthly ÷ 4.33). Over-budget days are flagged, not blocked.
- Respects: allergies (hard exclude), diet types (hard exclude), cuisine filter, cooking skill (recipe difficulty ≤ skill), and prep time (bounded by willingness/frequency).
- Users can **lock** a meal they like and **regenerate** the rest; locked meals are preserved.
- Users can **swap** any single meal for an alternative that fits the same constraints.
- Variety rule: avoid repeating the same recipe more than once per plan unless the pool is too small.

### 4.3 Recipe browse & filter
- Browsable recipe library with search.
- Filters: cuisine, meal type, diet tags, max prep time, difficulty, max cost per serving, and "safe for my allergies" toggle.
- Recipe detail view: image, description, ingredients (with quantities), steps, prep/cook time, servings, difficulty, cuisine, per-serving nutrition, estimated cost, allergen and diet tags. Serving size adjustable (scales ingredients).
- "Add to this week's plan" action from any recipe.

### 4.4 Calorie & nutrition information
- Per-serving nutrition on every recipe: calories, protein, carbs, fat, fiber, sugar, sodium.
- Daily plan roll-up: total calories and macro breakdown vs. target, shown as a compact chart.
- Weekly summary: average daily calories, macro split, and estimated weekly spend.

### 4.5 Cook-from-fridge (ingredient matching)
- Text input (comma- or newline-separated) where the user lists ingredients they have.
- Matches against the recipe library, ranked by percentage of a recipe's ingredients the user already has.
- Each result shows what's missing so the user can decide.
- Optional: save a "pantry" list so it persists between sessions.
- Respects allergy/diet constraints in results.

---

## 5. UX / Design Direction

### 5.1 Design Philosophy

Foodizo should feel calm, healthy, premium, and effortless.

The interface should reduce decision fatigue and make meal planning feel simple rather than overwhelming. Every interaction should communicate clarity, warmth, and confidence.

Rather than resembling a recipe website or grocery marketplace, Foodizo should feel closer to modern productivity products like Linear, Notion, and Headspace—minimal, structured, and intentionally spacious—with subtle food-inspired warmth.

Core principles:

- Reduce cognitive load.
- Prioritize readability over decoration.
- Every screen should have one clear primary action.
- Use whitespace generously.
- Motion should reinforce feedback, never distract.
- Content should always be more prominent than UI chrome.

### 5.2 Brand Palette

Foodizo uses a modern, accessibility-first color system inspired by fresh ingredients while maintaining strong visual contrast for long-term usability.

| Color | Name | Hex | Usage |
|---|---|---|---|
| Primary | Fresh Green | **#2F7D4A** | Buttons, navigation, active states |
| Secondary | Warm Cream | **#FAF7F0** | Background |
| Accent | Tangerine | **#F97316** | Calls to action |
| Highlight | Harvest Yellow | **#FBBF24** | Warnings, highlights |
| Success | Fresh Lime | **#65A30D** | Success states |
| Error | Tomato Red | **#DC2626** | Errors |

### 5.3 Semantic Color Tokens

#### Light Theme

```css
--bg: #FAF7F0;
--surface: #FFFFFF;
--surface-secondary: #F3F1EA;

--text: #1F2937;
--text-muted: #4B5563;

--primary: #2F7D4A;
--primary-hover: #25653C;
--primary-fg: #FFFFFF;

--accent: #F97316;
--accent-hover: #EA580C;

--success: #65A30D;
--success-fg: #FFFFFF;

--warning: #FBBF24;
--warning-fg: #1F2937;

--danger: #DC2626;
--danger-fg: #FFFFFF;

--border: #E5E7EB;
--divider: #F3F4F6;

--focus: #2563EB;
```

#### Dark Theme

```css
--bg: #111827;
--surface: #1F2937;
--surface-secondary: #374151;

--text: #F9FAFB;
--text-muted: #D1D5DB;

--primary: #4ADE80;
--primary-hover: #22C55E;
--primary-fg: #052E16;

--accent: #FB923C;
--accent-hover: #F97316;

--success: #84CC16;
--success-fg: #052E16;

--warning: #FBBF24;
--warning-fg: #111827;

--danger: #F87171;
--danger-fg: #111827;

--border: #374151;
--divider: #4B5563;

--focus: #60A5FA;
```

These semantic tokens should be the single source of truth for every component in the application.

### 5.4 Typography

Foodizo uses **Spline Sans** from Google Fonts across the entire product.

The goal is to create a modern, approachable, and highly legible interface without introducing unnecessary visual complexity through multiple font families.

Spline Sans provides enough personality for a consumer wellness product while maintaining excellent readability across dashboards, forms, recipes, nutritional information, and dense UI. Font weights from 400–700 establish hierarchy, eliminating the need for a secondary display font and creating a more cohesive visual system.

```css
font-family: "Spline Sans", sans-serif;
```

#### Typography Scale

| Style | Size | Weight |
|---|---|---|
| Display | 40–48px | 700 |
| H1 | 32px | 700 |
| H2 | 28px | 600 |
| H3 | 24px | 600 |
| H4 | 20px | 600 |
| Body Large | 18px | 400 |
| Body | 16px | 400 |
| Small | 14px | 400 |
| Caption | 12px | 400 |

Use a comfortable line-height between **140%–160%**. Avoid font weights lighter than **400**.

### 5.5 Spacing System

Use an **8-point spacing system** throughout the application.

```
4  8  12  16  24  32  40  48  64  80  96
```

Components should align to this spacing scale whenever possible.

### 5.6 Border Radius

Maintain soft but structured corners.

| Token | Radius |
|---|---|
| xs | 4px |
| sm | 8px |
| md | 12px |
| lg | 16px |
| xl | 24px |
| pill | 999px |

Cards use **16px**. Buttons use **12px**. Inputs use **12px**.

### 5.7 Elevation

Keep elevation subtle; it should come primarily from spacing rather than heavy shadows.

| Level | Usage | Shadow |
|---|---|---|
| 1 | Cards | `0 1px 3px rgba(0,0,0,.08)` |
| 2 | Floating cards | `0 8px 24px rgba(0,0,0,.10)` |
| 3 | Modal | `0 24px 48px rgba(0,0,0,.18)` |

### 5.8 Motion

Animations should feel natural and lightweight.

- Standard durations: **150ms**, **200ms**, **300ms**.
- Use `ease-out` and `ease-in-out`.
- Avoid bounce, elastic, and overshoot.

The only major motion moment is **Weekly Meal Plan Generation**. Everything else should use subtle opacity and transform transitions. Always respect `prefers-reduced-motion`.

### 5.9 Component States

Every interactive component must support: Default, Hover, Focus, Active, Disabled, Loading, Success, and Error.

Focus rings use `#2563EB` and must always remain visible.

### 5.10 Iconography

Use **Hugeicons React**.

| Size | Usage |
|---|---|
| 16 | Inline |
| 20 | Inputs |
| 24 | Buttons |
| 32 | Cards |
| 48 | Empty states |

Icons should use **1.75–2px** stroke weight where available.

### 5.11 Grid & Layout

Mobile-first. Container widths:

| Breakpoint | Width |
|---|---|
| Mobile | 100% |
| Tablet | 768px |
| Desktop | 1200px |
| Large Desktop | 1440px |

Recommended content width: **1200px**. Cards should breathe. Avoid more than three levels of nested containers.

### 5.12 Accessibility

Accessibility is a first-class requirement, not a post-build validation step. Foodizo must meet **WCAG 2.2 AA** across all supported devices.

- Minimum **4.5:1** contrast for normal text.
- Minimum **3:1** contrast for large text and UI elements.
- Full keyboard navigation with logical tab order.
- Clearly visible focus indicators.
- Semantic HTML structure.
- Proper ARIA roles and labels where required.
- Touch targets of at least **44×44 px**.
- Support for screen readers.
- Support for `prefers-color-scheme`.
- Support for `prefers-reduced-motion`.
- No information should rely solely on color to communicate meaning.

### 5.13 Responsive Breakpoints

```
xs   320px
sm   640px
md   768px
lg   1024px
xl   1280px
2xl  1536px
```

Design mobile-first. All layouts should scale gracefully from **320px** to large desktop displays without horizontal scrolling.

### 5.14 Design Principles

Every screen should satisfy these principles before implementation:

- **Clarity over decoration** — remove unnecessary visual noise.
- **Content first** — recipes, plans, and nutrition data take precedence over interface chrome.
- **One primary action** — each screen has a single obvious next step.
- **Consistent hierarchy** — typography, spacing, and color clearly communicate importance.
- **Progressive disclosure** — reveal advanced options only when needed.
- **Accessibility by default** — every component is usable by everyone.
- **Delight through restraint** — subtle animation and thoughtful spacing over excessive visual effects.

---

## 6. Technical stack

| Concern | Choice | Notes |
|---|---|---|
| Framework | **React 18** | |
| Build tool | **Vite** | Fast dev, PWA-ready |
| Language | **TypeScript** | Strict mode |
| Styling | **Tailwind CSS** | Semantic tokens via CSS variables; class-based dark mode |
| State | **Zustand** | Profile, plan, UI state |
| Local storage | **Dexie.js (IndexedDB)** | Profile, plans, recipes, pantry |
| Routing | **React Router** | |
| Forms & validation | **react-hook-form + zod** | Onboarding + profile edit |
| Charts | **Recharts** | Nutrition roll-ups |
| Icons | **Hugeicons** | React package |
| Fonts | **Spline Sans** | Single family across the product; self-host or Google Fonts |
| PWA (optional) | **vite-plugin-pwa** | Installable, offline shell |

### 6.1 Architecture principles
- **Local-first:** no backend, no auth. All data in IndexedDB. Seed recipes bundled and loaded on first run.
- **AI-ready via provider interfaces:** define `RecommendationProvider` and `NutritionProvider` interfaces. Ship `RuleBasedRecommendationProvider` and `StaticNutritionProvider` now; an `AIRecommendationProvider` (Anthropic API) can be added later behind the same interface with zero UI changes.
- **Pure, testable core:** the planning/scoring/nutrition logic is framework-agnostic pure functions, unit-testable independent of React.

### 6.2 Recommendation logic (rule-based, v1)
1. **Hard filters:** remove recipes containing user allergens; remove recipes violating any active diet tag; apply cuisine filter if set.
2. **Scoring** (weighted): goal/calorie fit, budget fit (cost/serving vs daily budget), skill fit (difficulty ≤ skill), time fit (prep time vs willingness/frequency), favorite-food match, and variety penalty for repeats within the plan.
3. **Assembly:** fill 7 days × meal slots, honoring locked meals, keeping each day within the calorie tolerance band and the plan within the weekly budget where possible.

### 6.3 Nutrition target logic
- If height + weight present: Mifflin-St Jeor BMR → × activity factor → TDEE → goal adjustment (e.g. −500 kcal weight loss, +300–500 gain, maintenance = TDEE). Macro split by goal.
- If absent: heuristic band from age/gender/activity, labelled "estimate."

---

## 7. Data model

TypeScript-oriented schema. Stored in IndexedDB via Dexie tables: `profile`, `recipes`, `mealPlans`, `pantry`, `appMeta`.

```ts
// ---------- Enums / unions ----------
type Gender = 'female' | 'male' | 'non_binary' | 'prefer_not_to_say';

type DietTag =
  | 'none' | 'vegetarian' | 'vegan' | 'pescatarian'
  | 'diabetic_friendly' | 'kosher' | 'halal'
  | 'gluten_free' | 'keto' | 'low_carb' | 'dairy_free';

type Allergen =
  | 'peanuts' | 'tree_nuts' | 'shellfish' | 'fish'
  | 'gluten' | 'dairy' | 'eggs' | 'soy' | 'sesame' | string; // free entries allowed

type ActivityLevel =
  | 'sedentary' | 'lightly_active' | 'moderately_active' | 'very_active' | 'athlete';

type Goal =
  | 'general_health' | 'weight_loss' | 'weight_gain' | 'fitness' | 'maintain';

type SkillLevel = 'beginner' | 'intermediate' | 'advanced';
type Willingness = 'prefer_not' | 'sometimes' | 'love';
type CookFrequency = 'rarely' | 'few_per_week' | 'daily';
type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack';
type Difficulty = 'easy' | 'medium' | 'hard';

// ---------- UserProfile ----------
interface UserProfile {
  id: 'primary';                 // single local user
  name: string;
  gender?: Gender;
  age?: number;
  heightCm?: number;             // optional — improves calorie accuracy
  weightKg?: number;             // optional
  favoriteFoods: string[];
  allergies: Allergen[];
  dietTags: DietTag[];
  activityLevel?: ActivityLevel;
  goal: Goal;
  monthlyBudget?: number;
  currency: string;              // e.g. 'NGN'
  skillLevel?: SkillLevel;
  willingnessToCook?: Willingness;
  cookFrequency?: CookFrequency;
  includeSnacks: boolean;        // default false
  onboardingComplete: boolean;
  createdAt: string;             // ISO
  updatedAt: string;             // ISO
}

// ---------- Nutrition ----------
interface Nutrition {
  calories: number;              // kcal
  protein: number;               // g
  carbs: number;                 // g
  fat: number;                   // g
  fiber?: number;                // g
  sugar?: number;                // g
  sodium?: number;               // mg
}

// ---------- Recipe ----------
interface Ingredient {
  name: string;
  quantity: number;
  unit: string;                  // 'g' | 'ml' | 'cup' | 'tbsp' | 'piece' | ...
  optional?: boolean;
  normalizedName?: string;       // for fridge matching
}

interface Recipe {
  id: string;
  name: string;
  description: string;
  cuisine: string;               // e.g. 'Nigerian', 'Italian', 'Indian'
  imageUrl?: string;
  mealTypes: MealType[];
  ingredients: Ingredient[];
  steps: string[];
  prepTimeMins: number;
  cookTimeMins: number;
  servings: number;              // base servings the recipe yields
  nutritionPerServing: Nutrition;
  dietTags: DietTag[];           // diets this recipe satisfies
  allergens: Allergen[];         // allergens present
  estimatedCostPerServing: number; // in a base currency; scaled for display
  costCurrency: string;          // base currency of the cost figure, e.g. 'NGN'
  difficulty: Difficulty;
  tags: string[];                // free-form ('quick', 'high_protein', 'one_pot')
}

// ---------- Meal Plan ----------
interface PlannedMeal {
  recipeId: string;
  servings: number;              // for this planned instance
  locked: boolean;               // preserved across regenerations
}

interface MealPlanDay {
  date: string;                  // ISO date
  dayOfWeek: number;             // 0-6
  breakfast?: PlannedMeal;
  lunch?: PlannedMeal;
  dinner?: PlannedMeal;
  snacks?: PlannedMeal[];
}

interface MealPlan {
  id: string;
  weekStartDate: string;         // ISO (Monday)
  days: MealPlanDay[];           // length 7
  targetCaloriesPerDay: number;
  estimatedWeeklyCost: number;
  createdAt: string;
  // snapshot of the constraints used, so a plan is reproducible/explainable
  profileSnapshot: Pick<
    UserProfile,
    'dietTags' | 'allergies' | 'goal' | 'skillLevel' | 'monthlyBudget' | 'currency'
  >;
}

// ---------- Pantry (cook-from-fridge) ----------
interface PantryItem {
  id: string;
  name: string;
  normalizedName: string;
  addedAt: string;
}

// ---------- App meta ----------
interface AppMeta {
  id: 'meta';
  schemaVersion: number;
  seedVersion: number;           // which recipe seed is loaded
  theme: 'light' | 'dark' | 'system';
}
```

### 7.1 Derived values (computed, not stored)
- `dailyCalorieTarget` — from profile (Mifflin-St Jeor or heuristic).
- `macroTargets` — from goal.
- `weeklyBudgetSlice` — `monthlyBudget / 4.33`.
- `dayNutritionRollup` / `weekNutritionRollup` — summed from planned meals.

---

## 8. Screens (MVP)

1. **Onboarding** — multi-step questionnaire with progress.
2. **Home / This Week** — the current 7-day plan, day cards, daily calorie/cost roll-up, regenerate + per-meal swap/lock.
3. **Recipes** — browse, search, filter; recipe detail.
4. **Cook from Fridge** — ingredient input, ranked matches, missing-ingredient display, optional saved pantry.
5. **Profile** — view/edit all onboarding answers, theme toggle, reset data.

---

## 9. Success criteria (MVP)
- User completes onboarding and receives a valid, constraint-respecting weekly plan.
- Zero recipes containing declared allergens ever appear in a generated plan.
- Nutrition and cost figures display correctly per meal, per day, per week.
- Cook-from-fridge returns sensibly ranked matches.
- Both themes pass automated WCAG AA contrast checks; keyboard-navigable throughout.
- Fully responsive from 320px up.

---

## 10. Open questions / future (v2)
- Restaurant & chef sourcing (needs location + places data).
- Weather-aware suggestions + hydration reminders (needs geolocation + weather API + notifications).
- Plan sharing/export (PDF or link).
- AI provider swap-in (Anthropic API) for free-form and pantry-aware recommendations.
- Grocery list generation from the weekly plan.
- Multiple saved plans / plan history.
