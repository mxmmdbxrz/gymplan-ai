# Next steps

What is built, what is left, and what needs the owner (accounts, money, decisions).
Phase numbers match the spec's roadmap.

## Built (Milestones A and B, offline)

| Phase | Status |
| --- | --- |
| 0 · Setup | Done, except the GitHub repo (needs the owner) |
| 1 · Exercise library | Done: 876 exercises, search, filters, custom exercises |
| 2 · Workout logging | Done: missions, set types, rest timer, notes, draft saved on every tap |
| 3 · Routines | Done: campaign missions plus your own routines |
| 4 · Auto progression | Done, with tests |
| 5 · Progress | Done: records, history, charts, body weight |
| 6 · Game core | Done: XP, levels, ranks, stats, muscle levels, streak, badges |
| 7 · Hero and world | Done in the v3 graphic-novel style: hero with rank stages, gear, health-bar bosses |

Also built early: bosses (from Phase 9), a shadow league against your past weeks
(stand-in for Phase 10), CSV export and a full data reset.

Know-your-client update (2026-12-02), all offline: one-question-per-screen onboarding (22
steps), 32 programs in 9 categories with joint-friendly swaps, a 5-personality coach with
phone voice, food targets + diary + daily meal plan, progress photos, exercise demo pictures,
cardio and hold exercises measured in minutes / seconds, 10 hero hair styles with a light rim
so hair shows on the dark panel. AI features and costs: [AI-AND-COSTS.md](AI-AND-COSTS.md).

Simplify update (2026-12-03): no XP anywhere; day streak + calendar; strength levels per lift
(Beginner → Elite) as the roadmap; three tabs (Home, Train, Progress with the league inside);
body weight pre-filled in setup; camera form check moved to v2; AI coach chat with memory, quick
replies and weekly review; food calculator from a photo or text; AI server with demo mode,
usage stats, Dockerfile, Render blueprint; EAS build profiles. See [DEPLOY.md](DEPLOY.md).

## Needs the owner first

1. **GitHub repo.** Create an empty repo on github.com (private or public), then:
   ```bash
   git remote add origin https://github.com/<you>/<repo>.git
   git push -u origin main
   ```
   CI runs automatically on the first push.
2. **Test on your phone.** `npx expo start`, scan with Expo Go, play a few missions.
   Things to watch: rest timer vibration, typing weights, the boss health bar going down,
   switching Adventure / Focus, and that no text overlaps the hero art on your screen size.
3. **Decisions from the spec** that are still open: app name, art budget, world story, license.
   Decided 2026-12-03: version 1 is free (no Pro); Pro price waits until there are users.

## Left to build

### Phase 8 · Accounts and sync (needs a Supabase account)
- Create a Supabase project (free tier), add its URL and anon key to a `.env` file
  (never committed; `.env` is in `.gitignore`).
- Mirror the local tables in Postgres with Row Level Security.
- Sync engine: push rows changed since the last sync, pull the server's, newest
  `updated_at` wins. The local schema already has the timestamps and soft deletes for this.

### Phase 9 · AI campaign (needs an Anthropic API key, kept on the server only)
- A Supabase Edge Function `generate-program` that checks Pro and the monthly limit,
  calls Claude with structured output, validates the JSON and returns a campaign.
- `src/game/campaign.ts` already defines the output shape (`PlannedDay[]`); the app only
  swaps `buildCampaign` for the server call and keeps the rule-based one as the offline fallback.

### Phase 10 · Friend leagues (needs Phase 8)
- Friends via invite code, weekly league table, XP recomputed on the server using the
  same `src/game/` rules (they are pure TypeScript on purpose).

### Phase 11 · Pro subscription (needs RevenueCat + store accounts)
- RevenueCat SDK needs a development build (not Expo Go): `npx eas-cli build --profile development`.

### Phase 12 · Health sync
- Health Connect (Android) / Apple Health (iPhone); both need a development build.

### Phase 13 · Launch
- Final art (or keep the code-drawn v3 style), icon and splash in the v3 style,
  privacy policy, store listings, Google Play closed test, App Store review.

## Known limits today
- Leagues are against your past weeks only; friends need Phase 8.
- The rest timer alerts only while the app is open (background alerts need
  notifications in a development build).
- No Russian translation yet (v2 in the spec).
- Exercise pictures are not included (their license is unclear); the drawings are ours.
