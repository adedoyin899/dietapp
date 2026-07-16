# 🥗 Foodizo

A **local-first** meal & recipe planner. Answer a short questionnaire and get a
personalized 7-day meal plan that respects your allergies, diet, budget, cooking
skill and health goal — with per-meal nutrition and cost, plus a "what can I cook
right now?" fridge matcher. No account, no server: everything lives in your
browser's IndexedDB, and the app shell works offline after the first load (PWA).

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
```

| Script | What it does |
|---|---|
| `npm run dev` | Dev server with hot reload |
| `npm run build` | Type-check (strict) + production build + service worker |
| `npm run preview` | Serve the production build (http://localhost:4173) |
| `npm test` | Full Vitest suite (unit + integration + axe + contrast) |
| `npm run test:watch` | Vitest in watch mode |
| `npm run lint` | ESLint |

First run seeds 40 recipes (Nigerian + international) into IndexedDB and routes
you to onboarding. To start over at any time: **Profile → Reset all data**.

## Architecture

```
src/
  app/          Router, providers, theme, app shell, Zustand stores,
                services.ts ← THE COMPOSITION ROOT (see below)
  components/   Design-system primitives (Button, Modal, Tag, charts helpers…)
  features/     One folder per screen: onboarding, plan, recipes, fridge, profile
  core/         PURE logic — no React, no Dexie, fully unit-tested:
                  nutrition.ts               calorie/macro math (Mifflin-St Jeor)
                  providers.ts               RecommendationProvider/NutritionProvider interfaces
                  ruleBasedRecommender.ts    hard filters → scoring → 7-day planner → swaps
                  fridgeMatcher.ts           ingredient normalization + %-match ranking
  data/         Dexie database, typed repository (repo.ts — the ONLY Dexie
                access point), PRD types, seed dataset (zod-validated at load)
  styles/       globals.css — semantic CSS-variable tokens, the single source
                of truth for color in BOTH themes (contrast-tested)
```

Principles:

- **Local-first** — five Dexie tables (`profile`, `recipes`, `mealPlans`,
  `pantry`, `appMeta`), schema-versioned with tested migrations.
- **Pure core** — planning/scoring/nutrition are framework-agnostic functions.
  The absolute invariant, enforced by tests over the real seed data: *a recipe
  containing a user's allergen can never appear in any plan, swap or match.*
- **Token-driven UI** — components only use semantic tokens; WCAG 2.2 AA
  contrast is asserted by unit tests that parse `globals.css`, and axe scans
  every screen in CI.

## Plugging in an AI recommender (zero UI changes)

Every screen and store depends on two interfaces, never on implementations:

```ts
// src/core/providers.ts
interface RecommendationProvider { scoreRecipes(…); generateWeeklyPlan(…); suggestSwap(…) }
interface NutritionProvider      { dailyTarget(…); macroTargets(…) }
```

The **only** place concrete implementations are chosen is the composition root:

```ts
// src/app/services.ts  ← edit exactly this file
export const recommendationProvider: RecommendationProvider = ruleBasedRecommender
export const nutritionProvider: NutritionProvider = staticNutritionProvider
```

To ship an AI version: implement the interface (e.g.
`src/core/aiRecommender.ts` calling the Claude API), then swap the assignment
above. Contract requirements for any implementation:

1. `scoreRecipes` **must apply the hard safety filters before scoring** —
   reuse `hardFilter` / `recipeContainsAllergen` from
   `core/ruleBasedRecommender.ts` rather than reimplementing them.
2. `generateWeeklyPlan` must honor `previousPlan`'s locked meals and record a
   `profileSnapshot`.
3. Keep it transport-agnostic: return plain data; no React, no Dexie inside.

The integration tests in `src/integration/mvpFlows.test.ts` and the recommender
suite will validate any new provider — point them at your implementation.

## Project journals

- `log.md` — session-by-session build log + remaining work (start here to contribute)
- `bug.md` — every bug with root cause and prevention rule
- `process.md` — the plain-language story for non-technical readers
- `Foodizo_Foodizo-2.md` — the PRD (source of truth for requirements)
