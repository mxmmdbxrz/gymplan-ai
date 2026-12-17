# GymPlan AI

A workout tracker for Android and iOS. You log sets as fast as in any gym app, follow a
ready-made program, and the app suggests your next weight. A graphic-novel hero, bosses and a
day streak keep training fun.

<p>
  <img src="store/screenshots/01-home.png" width="200" alt="Home screen">
  <img src="store/screenshots/02-workout.png" width="200" alt="Logging a workout">
  <img src="store/screenshots/05-roadmap.png" width="200" alt="Strength levels">
  <img src="store/screenshots/06-programs.png" width="200" alt="Programs">
</p>

> **Status:** v1 works fully offline: no account and no server needed. Tested on an Android
> phone and in the browser. The AI coach and food-photo features have a server in
> [`server/`](server/) but are switched off in v1.

## How it was built

I'm a computer science student at Harbin Institute of Technology, and this is my personal
project. I planned the product: the features, the screens, and the rules for weights, streaks
and strength levels. I tested every version on my phone and decided what to keep and what to cut.
Most of the code was written with an AI coding assistant (Claude Code), working step by step
from my plans and feedback.

## Tech

- Expo SDK 58, React Native 0.88, TypeScript, Expo Router
- Local SQLite database, offline-first
- 108 Jest tests for the training and game logic, ESLint, GitHub Actions CI
- Optional AI server: Node.js + Claude API ([`server/`](server/))

## What works today

| Area | What you can do |
| --- | --- |
| Two modes | **Adventure** (hero, boss on Home) and **Focus** (just the training); same data and the same three tabs: Home · Train · Progress |
| Onboarding | 22 short questions, one per screen: hero look (10 hair styles, 6 colours, 5 skin tones), goal, body, kit, schedule, focus areas, sore joints, daily activity, diet, coach, a "before" photo. Ends with a recommended program and daily food targets |
| Programs | 32 ready-made plans in 9 categories: gym, home gym, dumbbells, no equipment, travel & hotel, kettlebell, bands, cardio, mobility. Ranked for you; risky moves are swapped for sore joints |
| Coach | 5 personalities (Calm, Friend, Hype, Drill sergeant, Savage 18+) react to your sets, rest and records, with optional voice. AI chat with the coach: knows your data, remembers facts about you, quick replies, weekly review |
| Food calculator | Snap your plate or type what you ate; the AI counts calories and macros and fills the diary |
| Food | Daily calorie, protein, carb and fat targets; food diary with an offline food list and quick-add; a daily meal plan that fits your diet, logged with one tap |
| Progress photos | Front / side / back photos, weekly or monthly reminders, before vs now; stored on the phone only |
| Home | Today's mission with every exercise's target weight, the change from last time (↑ +2.5 kg / same) and last time's sets |
| Workouts | Log weight × reps (minutes for cardio, seconds for holds and stretches), warm-up/drop/failure sets, rest timer with vibration, notes; demo pictures for every dataset exercise; the workout is saved after every tap |
| Auto progression | Suggested weight and reps for every set (double progression with deloads) |
| Day streak | How many days in a row you kept training; rest days your plan needs don't break it; month calendar of workout days |
| Strength levels | Beginner → Novice → Intermediate → Advanced → Elite on every lift, from your estimated max (or reps for pull-ups, push-ups, dips) vs your body weight; next target and weeks to it |
| Starting weights | The first time you do an exercise the weight is filled in for you (body weight, sex, experience); Too easy / Too hard after set 1 adjusts the rest |
| Hero | Graphic-novel hero that grows with your overall strength level |
| Bosses | Each boss has a health bar (300 HP, +50 per boss up to 500). Normal training hits it; no max-weight attempts |
| Gear and badges | 14 cosmetic gear items, 12 badges |
| League | Inside Progress: this week against your last five weeks, ranked by kilograms lifted |
| Library | 876 exercises (search, muscle and equipment filters), custom exercises, per-exercise progression settings |
| Progress | Records (the best set you lifted, kept apart from the estimated max), history, estimated-max trend per exercise, body weight chart |
| Data | CSV export, delete everything |

## Design

The look is "v3, grown-up": cream paper, black ink lines, one red action per screen and
gold only for rewards. Dark panels are used only for the hero card, the boss and the rest
timer. Progress is always written out (↑ +2.5 kg, same), never shown by color alone.
Tokens live in [`src/components/theme.ts`](src/components/theme.ts).

## AI features and running costs

The app runs fully offline today and costs nothing per user. The planned Pro AI features (chat
coach, meal photos, camera form check, AI program builder), how they work and what they cost
are in [docs/AI-AND-COSTS.md](docs/AI-AND-COSTS.md).

## Publishing

Store assets, texts, privacy policy, data-safety answers and the step-by-step Google Play checklist:
[docs/PUBLISH.md](docs/PUBLISH.md). Putting the AI server online and building an APK: [docs/DEPLOY.md](docs/DEPLOY.md).

## How the game works

- **Day streak:** counts calendar days from the first workout of an unbroken chain to today.
  It breaks only when the gap between workouts is longer than your plan allows:
  `ceil(7 / workouts per week) + 1` days (3 a week → 4 days).
- **Strength levels:** your estimated one-rep max (from your best set) compared with common
  strength standards as a share of body weight (dumbbells per hand), lower for women.
  Bench at 80 kg body weight: Novice 60 kg, Intermediate 80, Advanced 120, Elite 160.
- **Bosses** lose health from normal training: finishing a workout **−20**, a planned mission
  **−10**, each on-target set **−2** (up to −20), a new record **−15**. Skipping a week never
  heals the boss. Beating one unlocks gear.
- Progress is never stored: it is recomputed from the logged sets every time, so rule changes
  apply to old workouts too.

The rules are pure functions in [`src/game/`](src/game), covered by tests.

## Run it on your phone

You need a current LTS version of [Node.js](https://nodejs.org) (CI uses 24) and the
**Expo Go** app on your phone.

```bash
npm install
npx expo start
```

Scan the QR code with Expo Go (Android) or the Camera app (iPhone). The phone and the
computer must be on the same Wi-Fi; if they can't be, run `npx expo start --tunnel`.

On Windows PowerShell, use `npx.cmd` and `npm.cmd` if script execution is blocked.

The app also runs in a browser (`npx expo start --web`), which is handy for quick checks.

## Scripts

| Command | What it does |
| --- | --- |
| `npm start` | Start the dev server |
| `npm test` | Run the unit tests |
| `npm run typecheck` | Check TypeScript types |
| `npm run lint` | Check code style and common mistakes |

## Tech stack

| Part | Tool |
| --- | --- |
| App | Expo SDK 58 + React Native, TypeScript (strict), React Compiler |
| Navigation | Expo Router (`src/app/`: every file is a screen) |
| Storage | SQLite on the phone (`expo-sqlite`), with migrations and soft deletes |
| State | Zustand for the mission in progress |
| Graphics | `react-native-svg`: hero, bosses, muscle map, charts and icons are drawn in code |
| Fonts | Oswald (titles and labels) and Inter (text) |
| Tests | Jest with `jest-expo` |
| CI | GitHub Actions: typecheck, lint, tests on every push |

## Project layout

```
src/
  app/          screens (Expo Router); (tabs)/ holds Home, Train, Progress, Body, League
  components/   v3 UI kit (ui.tsx, theme.ts), hero and boss drawings, muscle map, charts
  db/           SQLite schema, migrations and every query
  game/         game rules: XP, levels, progression, bosses, gear, campaign (pure + tested)
  library/      the exercise library and muscle mapping
  state/        game data loading, the active mission, small view helpers
```

## Credits

Exercise data: [free-exercise-db](https://github.com/yuhonas/free-exercise-db), public
domain (Unlicense). Its images are not used.

## License

No license yet: all rights reserved. You may read the code, but not copy or reuse it.
