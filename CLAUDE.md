# Project Instructions

## Project Overview

Syndiq Fit is a fitness web app. A questionnaire (goal, experience, training style, schedule, equipment, injuries) feeds a rule-based engine that generates a weekly workout program. Every session has an overview, a warm-up, the main work, a cool-down and a finish step that asks how it felt. A second engine builds a 7-day meal plan from Nigerian recipes, sized to the user's calorie and protein targets, with a shopping list. Users can swap exercises and meals, run a workout in a full-screen player, browse a muscle map, export PDFs and share a program by link or QR code.

There are no accounts. Everything a user creates lives in their browser. The only thing sent to the server is anonymous usage counts (see Analytics below).

Repository: `Bryanzu/syndiq-fit` on GitHub.

## Architecture

- **Frontend:** Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS 3, `lucide-react` icons, `jspdf` for PDFs. Almost every page is a client component.
- **Backend:** Next.js route handlers only, in `src/app/api/`:
  - `feedback` stores and lists user feedback (admin key protected)
  - `analytics` records anonymous usage events (public `POST`) and returns the admin summary (`GET`, admin key protected)
  - `test-engine` runs sample profiles through the workout engine
  - `video` serves the demo video file
- **Database:** none for user data, which is in `localStorage`. Feedback is a JSON file at `data/feedback.json` (this will not persist on serverless hosting). Usage counts go to Upstash Redis when `KV_REST_API_URL`/`KV_REST_API_TOKEN` (or `UPSTASH_REDIS_REST_URL`/`UPSTASH_REDIS_REST_TOKEN`) are set; otherwise local runs write `data/analytics.json` (gitignored) and Vercel deployments drop them.
- **Authentication:** none for users. The admin pages (`/admin/feedback`, `/admin/analytics`) check a shared key from `ADMIN_KEY` (or the older `ADMIN_FEEDBACK_KEY`) on the server, in `src/lib/adminAuth.ts`. There is no fallback key: without the env var the admin APIs answer 503. The key is only read from the `Authorization` header, never the URL. Ten wrong keys from one client lock it out for 10 minutes (per server instance).
- **API structure:** REST-style JSON from the route handlers above. The generators run in the browser, not on the server.

### Where things live

| Area | Path |
|---|---|
| Pages | `src/app/<route>/page.tsx` (home, questionnaire, program, meal-planner, muscle-map, feedback, settings, about, demo, disclaimer, admin/feedback, admin/analytics) |
| Workout engine | `src/engine/` (`programAssembler` builds the week; `weekPlanner` and `styleRules` place the styles; `strengthSession`, `circuitSessions` and `cardioSession` build a day by style; `warmupCooldown`; `sessionTiming` and `sessionContext` fit a day to its minutes; `progression`; `equipmentNames`; plus `volumeRules`, `equipmentFilter`, `injuryRules`, `patternClassifier`, `workoutValidator`, `gluteFocus`) |
| Meal engine | `src/engine/mealPlanner/` (`mealPlanGenerator`, `nutritionCalculator`, `shoppingList`) |
| Data | `src/data/` (208 exercises: 134 in `exercises.ts`, the style moves in `exercisesStyles.ts`, warm-up and cool-down moves in `routineMoves.ts`, all built with `exerciseFactory.ts`; split templates, equipment, 57 foods, 24 recipes) |
| Types | `src/types/` |
| Layout and navigation | `src/components/layout/` (`Navbar`, `TabBar`, `Footer`, `navItems`) |
| Shared UI | `src/components/ui/` (`Sheet`, `Toaster`, `InfoTooltip`, `ThemeToggle`) |
| Question flows | `src/components/flow/` (`FlowShell`, `controls`, `pickers`, `BuildingView`), used by `questionnaire/QuestionnaireFlow.tsx` and `mealPlanner/MealPlannerFlow.tsx` |
| Workout player | `src/components/workout/`, `src/context/WorkoutSessionContext.tsx`, `src/lib/workoutSession.ts` (warm-up, main and cool-down phases; `nextStep()` runs straight sets, supersets, circuits and intervals; timers for timed work) |
| Program page sections | `src/components/program/SessionSections.tsx` (01 Overview to 05 Finish), `src/lib/doseLabels.ts` (sets, rounds and rest text per block format), `src/lib/swapPrescription.ts` (what a swapped exercise keeps) |
| Exercise photos | `src/data/exerciseImages.ts` (start and end photos from Free Exercise DB, public domain, loaded from jsDelivr pinned to one commit), `src/lib/exerciseMedia.ts` and `src/components/program/ExerciseImage.tsx` (photo, else a frame of the demo video) |
| Demo videos | `src/data/exerciseVideos.ts` (the full video per exercise, with `start` at the technique chapter), `src/data/exerciseVideoChoices.ts` (a YouTube Short and a short how-to per exercise), `src/lib/demoVideo.ts` (lookup and URLs), played in `src/components/program/VideoModal.tsx` |
| Browser storage | `src/lib/storage.ts` (program, profile, meal plan, inventory), `src/lib/progress.ts` (workout log) |
| Analytics | `src/lib/analytics/` (`events` list and checks, `client` with `track()`, `store` for Redis or file, `metrics`, `days`), `src/components/analytics/PageViewTracker.tsx` (mounted in the root layout), `src/app/api/analytics/route.ts`, `src/app/admin/analytics/page.tsx` (dashboard; mockup on the Admin page of the canvas above) |
| Design tokens | `src/app/globals.css` and `tailwind.config.ts` |

`localStorage` keys: `syndiq_lift_history`, `syndiq_active_program`, `syndiq_active_profile`, `syndiq_meal_plan`, `syndiq_meal_inventory`, `syndiq_workout_log`, `syndiq_workout_session`, `syndiq_theme`, `syndiq_admin_key` (sessionStorage), `syndiq_program_archive` (up to 3 replaced programs, deleted after 30 days; restored from Settings), `syndiq_anon_id` (random browser ID for the anonymous usage counts).

### How the engines work

- **Workout styles:** the user picks one or more styles (strength, HIIT, full body, functional, cardio, Pilates and low impact; until they pick, the goal suggests them). `weekPlanner` spreads them over the week with the first pick leading. Each day is built by its style: straight sets and supersets (`strengthSession`), circuits and intervals (`circuitSessions`; a light strength finisher fills spare time and avoids the patterns the circuits already hit), or steady and interval cardio (`cardioSession`). Low-impact days and anyone avoiding impact get no jumping moves. Each day gets a 5 to 10 minute warm-up for what it trains and a cool-down of stretches with hold times and breathing (`warmupCooldown`); the main work fills the minutes left. Session length is capped for beginners (`SESSION_CAP` in `styleRules`), and a day's `timeNote` says when it was capped or runs short. Programs are now `version: 2` with `blocks`, `warmup` and `cooldown` on each day; version 1 programs still load and play as straight sets.
- **Progression** (`progression.ts`): four-week cycles counted from the program's `createdAt`. Week 2 adds 5 seconds of work (lifts aim for the top of the rep range), week 3 adds 10, week 4 is a lighter deload. The program page applies it with `progressDay()` to version 2 days. The player's summary asks how the session felt (`feel` in the workout log): too hard moves the next session a step easier, too easy a step harder.
- **Strength days:** pick a split template by training frequency, then fill each slot by filtering exercises (equipment, injuries, age, dislikes) and ranking the rest. Sets, reps and rest are adapted per profile, and each day is tuned to the requested session length. The result is checked by `workoutValidator`. Fat loss and endurance keep the main lifts (only conditioning moves get a ranking boost); their reps and rest change in `volumeRules`.
- **Glute focus** (`gluteFocus.ts`): applies when the person asks for it (a glute goal, main or second, or glutes picked as a muscle to bring up), never because of sex, and never for chest, back, shoulder and arm goals. Every lower-body day then gets a glute-led slot (the week's first is a hip thrust, or a pull-through or bridge for complete beginners; later ones rotate through bridges, pull-throughs and swings), and second knee-dominant slots prefer Bulgarian split squats, then reverse lunges, walking lunges and step-ups (beginners get reverse lunges and step-ups first). Upper-body days are unchanged. The body map's `orderForMuscle()` lists moves led by the chosen muscle first, and both figures open on the same muscle with the same list; for the glutes, glute-led moves come first, then split squats and lunges.
- **Analytics:** each browser gets a random UUID in `syndiq_anon_id`. `track()` sends `{ id, event, path? }` with `sendBeacon`; events are `visit` (every page, path only, unknown paths become `/other`), `program_built`, `meal_plan_built`, `workout_started`, `workout_finished` and `share_opened`. The server stores, per day (Lagos time, `ANALYTICS_TIMEZONE` to change), the set of IDs seen, event counts and page counts, plus each ID's first and last day and who ever did each event. No IP, user agent or cookie is kept. Admin pages and crawlers are not counted. Preview deployments keep separate counts (keys are prefixed with `VERCEL_ENV`). `computeSummary()` in `metrics.ts` turns this into the admin numbers and is the same for both stores. People are counted per browser, so one person on two devices counts twice.
- **Meals:** calculate targets (Mifflin-St Jeor, using the user's height), score recipes, rotate through each meal type's pool, then size each meal's portion (0.75x to 2x) so the day lands on the calorie target. Excluded foods are never used; a meal type with no allowed recipe is skipped and reported.

## Design Direction

The owner reviewed the first redesign and asked for something bolder. The approved direction is **glass over photography**:

- Full-bleed photos with frosted glass panels on top.
- One accent colour, lime, on a near-black ground. Dark theme first, light theme after.
- iOS feel: large bold titles, big rounded corners, 44px or larger touch targets, spring motion.
- A floating pill navigation on phones (round icon buttons; the active one stretches into a labelled pill), replacing the full-width tab bar.
- Strong motion: page transitions, cards that expand into detail screens, staggered lists, slide-to-start.
- A human-looking muscle map shaded by sets trained this week, with a tappable muscle list.
- Short, plain copy. Nothing that sounds machine-written or over-explained.

Mockups (first open, home, workout player, muscle map): https://claude.ai/artifact/QeuFs3jXawGWTMadnS2mKf

**Show a plan or mockup and get approval before building visual changes.**

### Redesign status

Done and merged to `main`: token-based design system, `Sheet` dialogs, toasts, skeleton loading, Inter font, workout player and mini player, engine fixes.

Built on branch `redesign/glass` (check whether it has been merged):

- Glass tokens and helpers in `globals.css` (`.glass`, `.glass-nav`, `.glass-inset`, `.glass-btn`, `.on-photo`, `.t-large`, `.stagger`)
- Floating pill navigation (`TabBar.tsx`), phone header that frosts on scroll (`Navbar.tsx`), page transitions (`src/app/template.tsx`)
- First-open screen and Home (`src/app/page.tsx`), with `SlideToStart`
- Workout player over a photo, logging weight and reps per set (`src/lib/liftHistory.ts`)
- Body map with a new figure (`BodyFigure.tsx`) shaded by sets logged this week (`src/lib/muscleLoad.ts`)
- Program page: photo header (`PlanHeader.tsx`), glass day tabs, and the new figure in place of `BodyVisualizer`
- Meal planner and questionnaire: photo hero, large titles, legacy `zinc`/`white` classes swept to tokens
- Copy rewrite across the app. Exercise reasons shown in the UI and PDF come from `plainReason()` in `src/lib/exerciseCopy.ts`, not the `whyIncluded` text in the data

- Photos: exercise start and end photos from Free Exercise DB (public domain, credited on `/credits`). 14 exercise photos and 24 meal photos from Wikimedia Commons in `public/images/exercises` and `public/images/meals`, chosen by `src/lib/photos.ts`, credited in `src/data/photoCredits.ts` and on `/credits`. Most are CC BY or CC BY-SA, so keep the credits page and add an entry for any new photo
- Female body figure: `BodyFigure` takes `build="male" | "female"`; the female build is the same drawing reshaped by height in `BodyFigure.tsx`
- Exercise rows grow into their detail sheet (View Transitions API via `morphName` on `Sheet` and `ExerciseCard`; browsers without it just open the sheet)
- Meal cards with a photo banner, glass wizard and questionnaire panels, questionnaire options as real radio controls
- `/demo` page and `scripts/record-demo.mjs` rewritten for the redesign; the video was re-recorded

Built on branch `redesign/questionnaires` (check whether it has been merged):

- Workout questionnaire and meal plan questions rebuilt as full-screen, one-question-per-screen flows over a photo (mockups: the Questionnaires page of the canvas above). They replace `QuestionnaireWizard` and `MealPlannerWizard`.
- The flows render into `document.body` through a portal, because the route's `page-enter` transform would otherwise trap a `position: fixed` overlay.
- Age is asked as an exact number: `UserProfile.ageYears` is optional and the engine still reads the `age` bracket. Profiles saved without it get a typical age for their bracket.
- The meal flow reuses sex, age and goal from the saved workout profile (Edit asks them again) and pre-picks activity from the number of training days. `/meal-planner?new=1` opens it even when a plan exists.
- Single-choice screens (sex, experience, activity, meal goal) move on by themselves 300 ms after a tap.
- Phone pill nav shrinks to the active tab while scrolling down and opens again on scroll up or tap (`TabBar.tsx`, `data-compact`). It uses `.glass-liquid`; the SVG refraction (`.refract`) only renders in Chromium, other browsers get blur only.
- Header logo is the S mark plus the SYNDIQ / FIT wordmark, drawn as CSS masks from `public/brand/` (`.brand-mask`, `--brand-mark`) so it follows the theme. No box behind it.

Built on branch `feature/embedded-demo-videos` (check whether it has been merged):

- Exercise demos play inside the app. `VideoModal` embeds the exercise's video from `youtube-nocookie.com`, and the player is only mounted while the sheet is open. The YouTube thumbnail shows until the player loads, the channel is credited, and the first three cues are listed. All 134 exercises have a checked video; the PDF links to it too.

Built on branch `feature/workout-styles-sessions` (check whether it has been merged):

- Training styles, combinable, with a style screen in the questionnaire (now 9 questions) and a per-day style in the plan (see How the engines work)
- Six equipment setups: no equipment, bodyweight with a bar, dumbbells, bands, home gym, full gym
- Program page laid out as 01 Overview, 02 Warm-up, 03 Main workout (grouped by block), 04 Cool-down, 05 Finish and track. The PDF follows the same order
- Player runs the warm-up and cool-down on timers, circuits and intervals hands-free, and asks how the session felt
- Exercise photos from Free Exercise DB where one shows the exact move (133 exercises); the rest show a frame of their demo video
- Demo videos in order: a YouTube Short (tall player), a short how-to, then the full video from its technique chapter. 203 of 208 exercises have at least one

Ideas not started:

1. Photos for the 75 exercises without a matching Free Exercise DB photo
2. Expand animation for meal cards and body-map rows (only program exercise rows have it)


## Development Rules

- Follow the existing architecture.
- Reuse existing components and utilities. In particular:
  - Every dialog goes through `Sheet`; do not hand-roll a modal.
  - Use `toast()` from `Toaster`, never `alert()`.
  - Use the primitives in `globals.css` (`.btn-primary`, `.btn-secondary`, `.btn-icon`, `.surface`, `.field`, `.chip`, `.t-title`, `.t-small`) and the `gym-*` colour tokens, not raw `zinc`/`white` classes.
  - Navigation items come from `navItems.ts`.
- Avoid unnecessary dependencies. Framer Motion is the one addition already agreed for the redesign.
- Follow existing naming conventions.
- Do not introduce breaking changes without approval. Saved `localStorage` data from older versions must still load.
- Keep the engines deterministic and free of UI code.
- Files have mixed line endings (some CRLF, some LF). Do not reformat whole files.

## Git Rules

- Each feature must use its own branch.
- Never commit directly to `main`.
- Do not merge another feature's branch without approval.
- Keep commits focused and descriptive.
- Do not commit `tsconfig.tsbuildinfo` (build cache).
- On this machine `gh` is not on the Bash PATH. Call it from PowerShell as `& "C:\Program Files\GitHub CLI\gh.exe"`.

## Testing

- Run relevant tests after making changes.
- Run type checks. Linting is not configured yet (`next lint` asks for first-time setup).
- Report any failures.
- Do not claim a feature is complete without verification.

Commands:

```bash
npx tsc --noEmit -p .
```

```bash
npm run test:qa
```

```bash
npm run test:e2e
```

```bash
npm run dev
```

- The QA suite runs both engines and checks file structure, photos, the demo video list and the analytics rules (paths, IDs, metrics, the local store and the Redis store against a fake Upstash server); 44 checks should pass. It asserts that `TabBar.tsx` exists, `VideoModal` contains `z-[150]` and `ExerciseDetailModal` contains `z-[100]`, so update it when those change.
- `npm run test:engine` needs the dev server running on port 3000.
- `npm run test:e2e` (`scripts/test-redesign-e2e.mjs`) drives the redesigned app in a browser with Playwright; 77 checks should pass. It needs the dev server running (set `BASE_URL` if it is not on port 3000), network access to YouTube for the check that a demo video plays, and `ADMIN_KEY` in `.env.local` (any random string; the dev server and the test both read it) for the admin checks. Without Playwright's own browser (`npx playwright install chromium`), `E2E_CHANNEL=chrome` uses the installed Chrome. The check that a demo plays depends on YouTube answering in time and can fail now and then; run it again before treating it as a bug. Its events land in the local `data/analytics.json`.
- `npm run verify:videos` checks that every video in `src/data/exerciseVideos.ts` and `src/data/exerciseVideoChoices.ts` still exists and allows embedding. Run it now and then, not in a loop: after a few hundred requests YouTube answers with a bot check and every video then fails with `LOGIN_REQUIRED` (no dev server needed). A new exercise gets a video only after this kind of check (oEmbed, `playableInEmbed`, title matches the movement); without one, its demo falls back to a YouTube search. The lookup is by exercise id, so programs saved before a video was added still get it.
- `npm run demo:record` re-records the `/demo` walkthrough video (also needs the dev server).
- A program can be loaded without the questionnaire through a share link: `/program?p=<base64 of the profile JSON>`.
- The dev server prints an SWC "not a valid Win32 application" warning; the app still compiles.

## Coordination

- Avoid changing files owned by another feature.
- Identify shared-file dependencies before implementation.
- Communicate any architectural changes or conflicts.

Sessions are split by feature, so check these shared files before editing and say so if you need to change them:

- `src/app/layout.tsx`, `src/app/globals.css`, `tailwind.config.ts`
- `src/components/layout/*` and `src/components/ui/*`
- `src/types/*`, `src/lib/storage.ts`, `src/lib/progress.ts`
- `src/context/WorkoutSessionContext.tsx`
- `scripts/test-comprehensive-qa.mjs`

Rough ownership by feature: workout generation (`src/engine/*.ts`, `src/data/exercises.ts`, `templates.ts`, `equipment.ts`), meal planning (`src/engine/mealPlanner/`, `src/components/mealPlanner/`, `src/app/meal-planner/`), workout player (`src/components/workout/`), muscle map (`src/components/body/`, `src/app/muscle-map/`), program page (`src/components/program/`, `src/app/program/`).

## Known Gaps

- Sessions can still land a few minutes off the requested length.
- Five cardio and stretch moves (brisk walk, outdoor run, treadmill incline walk, side-to-side leg swings, standing forward fold) have no checked demo video and fall back to a YouTube search.
- Two of the three meal budget levels (`moderate`, `flexible`) have no effect.
- The skipped-meal notice appears inside the protein shortfall report.
- The mini player overlaps the bottom of page content on phones.
