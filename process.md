# Foodizo — The Project, Explained Simply

> This document explains what Foodizo is, what has been built so far, and what is still left — in plain language, for anyone. No technical background needed.
> (Technical readers: see [log.md](log.md) for the detailed build log and [bug.md](bug.md) for the bug catalog.)

**Last updated:** 2026-07-15

---

## What is Foodizo?

Foodizo is a website that plans your meals for you. You answer a short questionnaire — what you like to eat, any allergies, your diet, your budget, how well you cook, and your health goal — and it builds you a personalized 7-day meal plan. For every meal it shows you the calories and nutrients, and roughly what it costs. There's also a handy "what can I cook right now?" feature: type in the ingredients you have at home, and it suggests recipes you can make.

Two important things make Foodizo different:

1. **Everything stays on your device.** There is no account, no password, no company server storing your data. All your information lives inside your own web browser. It even works offline.
2. **It's built to get smarter later.** Right now the recommendations follow carefully written rules. The app is deliberately structured so that a real AI can be plugged in later without rebuilding anything.

---

## What has been done so far

### Step 1: The foundation (done ✅)

Think of building this app like building a house. Before any rooms exist, you need a plot, a foundation, plumbing, and wiring. That's what has been completed:

- **The workshop is set up.** All the tools and building materials (the software libraries the app will be made from) are installed and confirmed to be working together.
- **The design rulebook is in place.** The app's colors (fresh green, warm cream, a tangerine accent), its single typeface (called "Spline Sans"), and its spacing rules are defined in one central place. Every future screen will pull from this one rulebook, so the whole app stays consistent — like a brand style guide that the building materials enforce automatically. This includes a "dark mode" (a night-friendly color scheme).
- **The rooms are marked out, but empty.** There are labeled folders for each future part of the app — the questionnaire, the meal plan, the recipe library, the "cook from fridge" tool, and your profile — waiting to be built.
- **A quality-check machine is running.** Automatic checks confirm the app still builds and behaves correctly every time something changes. Like a smoke detector: it doesn't build the house, but it tells us immediately if something's wrong.
- **A placeholder front page works.** If you start the app right now, you see a simple "Foodizo — coming together soon" page. It proves the foundation works end to end.

### Step 2: The design kit (done ✅)

The reusable building blocks of the app are now built — think of it as the furniture and fittings, all made to one style guide:

- **The official color palette is locked in.** Every color the app uses — in both normal (light) and night (dark) mode — is defined once, in one place, exactly as the product brief specifies. Change a color there, and it changes everywhere at once.
- **Light and dark mode work.** The app follows your device's setting automatically, and you can override it with a three-way switch (Light / System / Dark). Your choice is remembered on your device.
- **A full set of controls exists:** buttons (including "busy/loading" spinners), text boxes, dropdown menus, tap-to-select chips, a plus/minus counter, a slider, an on/off switch, labels, progress bars, pop-up dialogs, and small corner notifications ("toasts").
- **Accessibility is built into each piece, not bolted on:** everything can be operated with a keyboard alone, shows a clear blue outline when selected via keyboard, is comfortably large for fingers on a touchscreen (at least 44 pixels), and every color pairing was checked against the international readability standard (WCAG AA) — with the results written down next to the colors themselves.
- **A showroom page exists.** Visiting the app's `/design` page displays every building block working, with a side-by-side light/dark preview — useful for spotting visual problems at a glance.

One hiccup worth knowing about: the icon package named in the plan turned out to be an abandoned, empty shell on the package registry. We switched to the same vendor's current package — same icons, working code. It's written up in the bug catalog so nobody trips on it again.

### Step 3: The filing cabinet (done ✅)

The app now has its complete "filing system" — the part that safely stores everything on your own device:

- **Every kind of record is defined.** The app now knows exactly what a "recipe", a "user profile", a "weekly meal plan", and a "pantry item" look like — down to every field (calories, allergens, cost, cooking time, and so on), exactly as the product brief specifies.
- **The storage drawers are built.** Five labeled compartments in your browser's built-in storage hold your profile, the recipe collection, your meal plans, your pantry list, and the app's settings.
- **There's one trusted librarian.** All saving and loading goes through a single, well-tested gateway — no part of the app can scribble into storage on its own. This prevents a whole class of data-corruption mistakes.
- **First-open setup is automatic and safe.** The first time the app opens, it prepares its settings and will stock the recipe collection (once the recipes are written — that's the very next step). Cleverly, it remembers which "edition" of the recipe collection it has, so reopening the app never duplicates recipes or overwrites your changes.
- **Future-proofing is in place.** When the storage layout needs to change in a future version, there's a tested upgrade route that carries your existing data across — verified by an automated test that simulates an old install being upgraded.

One judgment call worth knowing: the task instructions asked for the database to be named "productport" — clearly a leftover from a different project's template. We kept the existing name ("foodizo") because renaming would have silently disconnected data already saved on the device. It's documented in the technical log.

### Step 4: The recipe cookbook & the first "brain" module (done ✅)

- **40 starter recipes are written and loaded.** Half are Nigerian/West African (jollof rice, egusi soup, moi moi, suya, akara, pepper soups and more), half international (Italian, Indian, Mediterranean, American, Mexican, Asian). Every recipe carries real ingredient quantities, step-by-step instructions, cooking times, full nutrition (calories, protein, carbs, fat, fiber, sugar, salt), an estimated cost per serving in naira, allergy warnings, and diet labels (vegan, halal, gluten-free, diabetic-friendly and so on).
- **A strict quality gate guards the cookbook.** Every recipe is machine-checked against the official recipe format each time the app builds — one wrong field and the build fails loudly rather than storing bad data. Automated tests also verify the collection has enough variety: every meal type, every difficulty level, plenty of budget options, and enough choices for each diet.
- **The calorie calculator is built.** The first piece of the app's "brain": science-based math (the Mifflin-St Jeor formula) that works out how many calories you personally need each day from your details and goal — with a sensible estimating fallback when height/weight aren't provided (clearly labeled as an estimate), a safety floor so it never recommends starvation-level numbers, and targets for protein, carbs and fat. All of it covered by tests.

### Step 5: The decision-making brain (done ✅)

The app can now actually *plan meals*. Three connected pieces were built and heavily tested:

- **The safety gate.** Before anything else, recipes are filtered: anything containing one of your allergens is removed — checked against the recipe's allergy labels *and* its actual ingredient list, including common name variations (it knows "groundnut" and "peanut" are the same thing, and that "mangoes" means "mango"). The same gate enforces your diet (a vegan never sees a meat dish) and your cuisine choices. Our tests prove this is absolute: in a plan generated for someone allergic to peanuts, gluten and dairy, not one offending recipe can appear — ever. When in doubt, the gate over-excludes rather than risks it.
- **The judge.** Every safe recipe then gets a score out of 100, weighing: how well it fits your daily calorie needs (30%), your budget (20%), your cooking skill (15%), how much time you're willing to spend (15%), whether it matches your favorite foods (10%), and whether it's already in this week's plan (10% — for variety).
- **The planner.** It assembles the full week — breakfast, lunch and dinner for 7 days (plus snacks if you want them) — keeping each day within 10% of your calorie target, staying budget-aware, avoiding repeats, and respecting meals you've "locked" when you ask it to regenerate: your locked favorites stay exactly where they are. It can also suggest smart swaps for any single meal.
- **The AI socket.** All of this sits behind a plug-shaped interface: when a real AI takes over recommendations one day, it plugs into the same socket and no screen has to change.

### Step 6: The fridge matcher (done ✅) — the brain is complete

The last thinking module: type what's in your kitchen ("2 cups rice, tomatoes, bell peppers…") and the app finds recipes you can cook right now.

- It understands messy input: quantities, plurals and alternate names are handled ("groundnuts" and "peanuts" are the same; "bell pepper" counts as "pepper"; "2 cups rice" is just rice).
- Results are ranked by how much of the recipe you already have, and each one lists exactly what you're missing so you can decide if it's worth a shop run.
- It doesn't nitpick: salt, water and optional garnishes are never counted against you.
- The same safety gate applies here too — a recipe with your allergen can never appear, even if you have every single ingredient for it.

With this, **all of the app's decision-making machinery is built and tested** (115 automated checks pass). Everything that remains is what you *see*: the screens.

### Step 7: The app's skeleton — you can now walk through it (done ✅)

The app is now a real, navigable application you can open and click around:

- **Navigation is in place.** On a phone you get a bottom tab bar (This Week, Recipes, Fridge, Profile); on a computer, a top navigation bar. Both work with a keyboard and clearly show where you are.
- **The front door works.** New visitors are sent to a welcome screen first; once you have a profile, you land on your weekly plan. (The full questionnaire is next — for now there's a one-tap "starter profile" so everything is explorable.)
- **The screens exist in simple form.** You can browse all 40 recipes, open any recipe to see its ingredients and steps, and — the big one — **press "Generate my week" and watch the planner build a real 7-day meal plan** before your eyes, saved on your device.
- **Behind the scenes**, each screen talks to a small set of well-tested "managers" (for your profile, your plan, your pantry, and the interface itself), and the smart modules are connected through one central socket — the future AI swap-in point.
- On first open, the app quietly sets up its storage and loads the recipe collection **before** showing anything, so there's never a half-ready screen.

### Step 8: The welcome questionnaire (done ✅)

The app's real front door is open. New users are walked through a friendly 10-step questionnaire — name, a bit about you, optional height and weight (with a plain explanation of why sharing them helps), favorite foods, allergies, diets, activity level, your goal, budget, and cooking style.

- **Only two answers are mandatory** — your name and your goal. Every other step has a Skip button.
- Each answer is checked as you go (an age of 900 or a budget of −5 gets a polite correction), with a progress bar showing how far along you are.
- It works comfortably on a phone, and every step can be completed with just a keyboard.
- At the end you get your personal daily calorie number (clearly marked "estimate" if you skipped height/weight) and a big **"Generate my first week"** button that builds your plan and takes you straight to it.
- Redoing the questionnaire later will never delete your saved meal plans — that's a firm rule, enforced in code.

### Step 9: The "This Week" screen — the heart of the app (done ✅)

Your weekly meal plan is now a proper, polished screen:

- **Seven day cards**, each showing breakfast, lunch and dinner (plus snacks if you opted in), with every meal's calories and a note of any allergens it contains (ones you're *not* allergic to — your own allergens can never appear, and an automated test proves it on this screen specifically).
- **Each day tells you how it's doing:** a green "On target" badge when the day lands within 10% of your calorie goal, a yellow badge showing how far over/under otherwise, and an "Over budget" flag when a day costs more than its share of your budget — flagged, never blocked.
- **A weekly summary up top:** your average daily calories vs your target, a small color-checked chart of your protein/carbs/fat balance against the ideal for your goal, and your estimated weekly spend against your weekly budget slice.
- **You're in control:** lock any meal you love (a padlock keeps it safe through regeneration), swap any meal (a pop-up offers alternatives that all respect your allergies, diet and budget), or tap through to the full recipe.
- **The one show-off moment:** when a plan is generated, the seven day cards sweep in one after another — unless you've asked your device for reduced motion, in which case everything appears instantly.
- The chart colors were verified with a color-vision checker in both light and dark themes, so the macro chart stays readable for colorblind users.
- **Visual upgrade (later session):** each day card now opens with a photo of that day's featured dish (with day/date and status badges laid over it), every meal row has a small photo thumbnail, today's card is highlighted, and a slim progress bar shows at a glance how much of the day's calorie target is used. If a photo can't load (say, offline), a tidy emoji placeholder appears instead of a broken image.

### Step 10: The recipe library (done ✅)

Browsing and cooking from the collection is now a full experience:

- **Find anything fast:** search by name, and filter by cuisine, meal type, diet, difficulty, prep time, and price per serving. A **"Safe for my allergies" switch is on by default**, quietly hiding anything you can't eat (you can flip it off to see everything).
- **Every recipe page has it all:** photo, story, time and difficulty, step-by-step instructions, cost, and a nutrition card with the same color-checked protein/carbs/fat chart as the weekly summary.
- **A servings dial** recalculates every ingredient amount and the total calories instantly — cooking for 12 instead of 6? Every quantity doubles before your eyes.
- **"Add to this week"** drops any recipe into a day and meal of your choice on your current plan.
- **The safety net follows you here too:** if a recipe contains one of your allergens, the page shows a clear red "Not safe for you" notice and the add button simply won't work.

### Step 11: "Cook from Fridge" (done ✅)

The "what can I cook right now?" screen is live:

- Type whatever is in your kitchen — "rice, tomatoes, half a chicken" — and press **Find recipes**. Every recipe is ranked by how much of it you already own, with a plain-English readout: *"You have 6 of 11 ingredients"* and exactly which items are missing, so you can decide whether it's worth a shop run.
- **Save your pantry once, benefit every time:** one tap stores your staples on your device; saved items join every future search automatically, and you can remove them one by one.
- The **diet & allergy filter is on by default** here too — same safety net as everywhere else — with a switch to widen the pool.
- Salt and water are always assumed (no recipe nags you about salt), optional garnishes don't count against you, and it understands plurals and local names ("groundnut" = "peanut").
- Found something good? **Add it straight to a day in this week's plan**, or tap through to the full recipe.
- If nothing matches, the app suggests what to try ("add a protein or a base").

### Step 12: Your profile — and with it, every screen (done ✅)

The last room is furnished. The Profile screen lets you:

- **Change any answer from the questionnaire** — name, allergies, diets, goal, budget, everything — using the exact same friendly controls. Saving instantly recalculates your daily calorie and nutrient targets, and *never* touches your saved meal plans.
- **See your numbers:** your daily calorie target and protein/carbs/fat goals, clearly stamped "Estimate" (with an explanation) until you share height and weight.
- **Pick your look:** light, dark, or follow-your-device.
- **Own your data:** a reminder that everything lives on your device, a "restore the recipe library" button, and a **"Reset all data"** button guarded by a confirmation dialog — it wipes your profile, plans and pantry, restocks the recipes, and returns you to the welcome questionnaire.

**🎉 With this, every planned screen of the app is built and working.** What remains is the final walkthrough: polish, accessibility checks, responsiveness on all screen sizes, and end-to-end testing.

### Step 13: The accessibility inspection (done ✅)

Think of this as the building inspector's visit — done with instruments, not just eyeballs:

- **Every color pairing measured, not guessed:** an automated test now reads the app's actual color definitions and mathematically verifies all 21 text/background combinations meet the international readability standard (WCAG AA) — in both light and dark mode. All 44 checks pass. Because the test reads the real values, any future color tweak that breaks readability will fail the build.
- **An industry-standard accessibility scanner (axe)** now examines all six screens automatically — including with a dialog open. **Zero issues found on every screen.**
- **Keyboard-only use is verified by tests:** dialogs capture your focus while open, the Escape key closes them, and focus returns exactly where you were.
- Small polish: the tiny "remove" buttons on ingredient chips got bigger tap areas, and we re-verified that every animation switches off for people who ask their device for reduced motion.

### Step 14: Move-in ready (done ✅)

The final walkthrough is done:

- **Deep testing:** 221 automated checks now guard the app, including new "full journey" tests — a person with allergies and a halal diet gets a complete safe week; every day of a weight-loss plan lands within 10% of the calorie target; swaps and fridge matches can never sneak in an allergen.
- **Kind words when things go wrong:** every screen now has a proper loading message, a friendly empty state, and error messages that say what happened *and* what to do ("Nothing was lost — press Finish setup to try again").
- **Works offline:** after your first visit, the entire app opens with no internet at all — your data was always on your device; now the app itself is too. It can even be installed to your home screen like a native app, with its own icon.
- **Faster loading:** the code now ships in smaller pieces so browsers cache it better.
- **A README for builders:** anyone technical can now pick the project up in minutes, including exact instructions for plugging in a real AI brain later — a two-line change, by design.

**The MVP is built, hardened and shippable.** 🚢

### Step 15: The project's memory (done ✅)

Three documents (including this one) now travel with the project:

- **log.md** — a technical diary of every step taken and everything remaining, so a new team member can take over smoothly.
- **bug.md** — a list of every problem we hit and how we solved it, so nobody repeats the same mistake.
- **process.md** — this file: the plain-language version of the story.

---

## What is still left to do

In roughly the order it will happen:

1. **The final polish.** Check everything works on small phones through large monitors, confirm colors are readable for people with low vision, make sure the whole app can be used without a mouse, and test the important journeys from start to finish.

**Deliberately not being built** (saved for a possible version 2): restaurant recommendations, weather-based suggestions, sharing plans with friends, and the real AI brain.

---

## How to picture the progress

If the finished app is a fully furnished house:

- ✅ The house is built and you can walk through it: foundation, wiring, day/night paint, furniture, a stocked and guarded kitchen, the full smart-home system — and now hallways and doors (navigation), with every room roughed in and one of them (the weekly plan) already genuinely working.
- 🔜 Next: finish each room properly — the questionnaire, the full weekly-plan screen, recipe search, the fridge tool, and profile editing — then the final walkthrough (polish and testing).

*This file is updated at the end of every work session, so it always reflects the current state of the project.*
