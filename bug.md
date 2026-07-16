# Foodizo — Bug & Fix Catalog

> Every bug we hit, how we fixed it, and how to not repeat it.
> **Rule for all agents:** whenever a bug is found and fixed, add an entry here immediately — even "small" ones. Newest entries at the bottom. Use the next sequential ID.

**Entry template:**

```
## #NNN — Short title
- **Date:**
- **Area:** (build / styling / data / core-logic / feature-x / tests / tooling)
- **Symptom:** what was observed (exact error message if any)
- **Cause:** actual root cause
- **Fix:** what changed
- **Prevention:** how a future agent avoids this
```

---

## #001 — Build failed: `Cannot find module 'node:path'` in vite.config.ts
- **Date:** 2026-07-15
- **Area:** build / tooling
- **Symptom:** `npm run build` failed at type-check with:
  `vite.config.ts(3,18): error TS2307: Cannot find module 'node:path'` and
  `vite.config.ts(9,25): error TS2304: Cannot find name '__dirname'`.
- **Cause:** `vite.config.ts` uses Node APIs (`node:path`, `__dirname`) for the `@` → `src` alias, but `@types/node` was not installed, so `tsconfig.node.json`'s type-check had no Node type declarations.
- **Fix:** `npm install -D @types/node`. Build passed immediately after.
- **Prevention:** any config or script that imports Node built-ins (`node:path`, `node:fs`, `process`, `__dirname`) needs `@types/node` in devDependencies. Check for it before writing Node-flavored config/tooling code.

---

## #002 — `hugeicons-react` npm package is an empty stub
- **Date:** 2026-07-15
- **Area:** tooling / icons
- **Symptom:** `node_modules/hugeicons-react/` contained only LICENSE, README, and package.json — no `dist/`, no code, nothing importable. Its package.json even points `main` at files that don't exist.
- **Cause:** the package is deprecated; the vendor moved to `@hugeicons/react` (component) + `@hugeicons/core-free-icons` (icon data) and published the old name as a code-less stub.
- **Fix:** `npm uninstall hugeicons-react && npm install @hugeicons/react @hugeicons/core-free-icons`. Usage: `<HugeiconsIcon icon={Sun03Icon} size={24} strokeWidth={1.75} />`. We wrap this in `src/components/Icon.tsx` — always use that wrapper, not HugeiconsIcon directly.
- **Prevention:** after installing any package, confirm it actually ships code (`ls node_modules/<pkg>/`). Icon names can be verified in `node_modules/@hugeicons/core-free-icons/dist/types/index.d.ts` before importing — don't guess export names.

---

## #003 — HomePage test crashed after adding a router `<Link>`
- **Date:** 2026-07-15
- **Area:** tests
- **Symptom:** `TypeError: Cannot destructure property 'basename' of 'React__namespace.useContext(...)' as it is null` in `HomePage.test.tsx` once HomePage rendered a `<Link>`.
- **Cause:** react-router components/hooks require a Router context; plain `render(<HomePage />)` provides none.
- **Fix:** wrap the component in `<MemoryRouter>` in the test.
- **Prevention:** any test rendering a component that uses `Link`, `useNavigate`, `useParams`, etc. must wrap it in `MemoryRouter` (or use a router-aware render helper if we add one).

---

## #004 — ESLint react-refresh warning: hook exported from a component file
- **Date:** 2026-07-15
- **Area:** tooling / lint
- **Symptom:** `Fast refresh only works when a file only exports components` warning on `Toast.tsx`, which exported both `ToastProvider` (component) and `useToast` (hook).
- **Cause:** the react-refresh ESLint rule requires files to export only components for HMR to work reliably.
- **Fix:** moved the context, types, and `useToast` hook to `src/components/toastContext.ts`; `Toast.tsx` now only exports the provider component.
- **Prevention:** keep hooks/contexts/constants in separate files from components (e.g. `xContext.ts` alongside `X.tsx`).

---

## #005 — Allergen matcher missed "-es" plurals in free-text allergies
- **Date:** 2026-07-16
- **Area:** core-logic (allergen safety)
- **Symptom:** own test caught it pre-ship: a free-text allergy "mangoes" did not exclude a recipe whose ingredient was "mango" — naive singularization turned "mangoes" into "mangoe", which failed to match.
- **Cause:** `normalizeTerm` only stripped a trailing "s"; "-es" plurals (mangoes, tomatoes) stem differently.
- **Fix:** proper word-level stemming in `ruleBasedRecommender.ts` (`stem`: strip "es" then "s"; `wordsOf` tokenizes and stems both sides), with a ≥4-char guard on free-text word matching so generic short words ("oil") don't over-exclude. Declared `recipe.allergens` remain the primary gate; ingredient matching is defense-in-depth.
- **Prevention:** any change to allergen matching MUST keep the test block "hard filters" in `ruleBasedRecommender.test.ts` green, and new matcher logic should always err toward over-exclusion (false positive = a safe recipe hidden; false negative = an allergen served — never acceptable). Add a test case for every new normalization rule.

---

## #006 — Ingredient normalizer: pipeline-order bugs (units/synonyms)
- **Date:** 2026-07-16
- **Area:** core-logic (fridge matching)
- **Symptom:** caught by tests pre-ship: "2 cups rice" normalized to "cup rice" (plural "cups" not in the unit list checked before singularization), and "groundnut oil" didn't become "peanut oil" (synonyms were phrase-level only).
- **Cause:** normalization steps ran in the wrong order — unit filtering before singularization, and synonym mapping only on the final whole phrase.
- **Fix:** pipeline in `normalizeIngredient` is now: tokenize → singularize → filter units/descriptors → word-level synonyms → join → phrase-level synonyms.
- **Prevention:** when editing the normalizer, remember every step operates on the output of the previous one — add a test with a plural unit ("cups") and a compound word ("groundnut oil") for any new rule. The normalization test block in `fridgeMatcher.test.ts` must stay green.

---

## #007 — Onboarding completion screen never showed (redirect race)
- **Date:** 2026-07-16
- **Area:** feature-onboarding / react state
- **Symptom:** caught by tests pre-ship: after "Finish setup", the user was bounced straight to `/` instead of seeing the "You're all set — Generate my first week" screen.
- **Cause:** `OnboardingPage` renders `<Navigate to="/">` when `profile.onboardingComplete && !finished`. Saving the profile updates the Zustand store (flipping `onboardingComplete`) which re-renders the component **before** the local `setFinished(true)` after the `await` runs — the redirect fired in that window.
- **Fix:** set `finished` state *before* the async save (rolled back in `catch` if the save fails).
- **Prevention:** whenever a component both (a) redirects based on global store state and (b) mutates that same state, set the local "suppress redirect" flag before the mutation, not after the await. Watch for this pattern in Profile editing and future flows.

---

## #008 — Recharts crashes under jsdom: `ResizeObserver is not defined`
- **Date:** 2026-07-16
- **Area:** tests / charts
- **Symptom:** every test rendering a component containing Recharts' `ResponsiveContainer` threw `ReferenceError: ResizeObserver is not defined` (6 failures at once).
- **Cause:** jsdom doesn't implement ResizeObserver; ResponsiveContainer requires it on mount.
- **Fix:** no-op `ResizeObserver` stub in `src/test/setup.ts` (guarded, typed via a cast — a plain `'ResizeObserver' in window` check trips TS narrowing because lib.dom claims it always exists).
- **Prevention:** the stub is global now, so future chart components just work in tests. Don't assert on SVG chart internals in jsdom (containers measure 0×0) — assert on the HTML legend/table text instead, which our charts always ship.

---

## #008 — Day-card redesign draft used Tailwind classes our config doesn't generate
- **Date:** 2026-07-16
- **Area:** styling / design-system
- **Symptom:** a redesign draft of DayCard/MealRow looked right in the source but rendered broken: buttons collapsed to icon size, badges lost padding, tinted backgrounds missing entirely.
- **Cause:** two design-system constraints make "standard Tailwind" classes silently no-ops here: (1) the spacing scale is strictly registered (no `2.5`, `1.5`, `0.5`, `9` keys — so `py-2.5`, `h-9`, `gap-1.5` generate nothing), and (2) color tokens are plain `var(--x)` values, so alpha shortcuts like `bg-primary/10` or `border-border/40` can't be generated at all. `shadow-sm`/`shadow-inner` also don't exist (only `shadow-1/2/3`).
- **Fix:** rebuilt the same design on registered values: 44px `min-h-touch` action buttons, `p-3/p-4` spacing, solid token backgrounds (or the Tag primitive, which does its alpha via `color-mix` inline), `shadow-1`, and the `RecipeImage` fallback component instead of raw `<img>`.
- **Prevention:** when styling, only use spacing keys 0/px/1/2/3/4/5/6/8/10/11/12/16/20/24, shadows `shadow-1/2/3`, and NEVER `color/alpha` modifiers on token colors — if you need a tint, use `color-mix(in srgb, var(--token) N%, var(--surface))` (see Tag.tsx). If a class doesn't visibly change anything, check it exists in tailwind.config.ts before assuming a cache issue.

---

<!-- Add new entries below this line. -->
