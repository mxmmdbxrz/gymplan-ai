# Publish on Google Play: checklist

Everything the code can do is done. The steps below need **your** accounts, identity and payments, so only you can do
them. Rough time: 1–2 evenings of work, plus Google's waiting times (identity check, a 14-day closed test).

## What's ready in the repository

| Item | Where |
|---|---|
| App icon, adaptive icon, splash, notification icon | `assets/images/` (drawings in `scripts/art.mjs`; three icon styles: `hero` (current), `crest`, `flame`; re-render with `node scripts/make-art.mjs assets/images store hero`) |
| Play Store icon 512 × 512 and feature graphic 1024 × 500 | `store/` |
| Store texts in English and Russian | `docs/store/listing-en.md`, `docs/store/listing-ru.md` |
| Privacy policy (fill in name, email, date, then host it) | `docs/store/privacy-policy.md` |
| Data safety answers | `docs/store/data-safety.md` |
| Build profiles: APK for testing, AAB for the store | `eas.json` |
| AI server ready to deploy (Docker + Render) | `server/`, `render.yaml`, `docs/DEPLOY.md` |
| In-app privacy page, delete-all-data, medical disclaimer, 18+ gate for the swearing coach | Settings |

## Decided: version 1 is free

No price, no ads, no paywall (decided 2026-12-03). Every feature in the app is open to everyone.

- In Play Console choose **Free**. Google never lets a free app become paid, but a Pro subscription *inside* the app
  can be added in any later update, so this keeps all options open.
- If the AI server is on, you pay for it: about $0.05 per active user a month on Haiku. The server caps each phone at
  50 AI requests a day and the whole server at $3 a day (`DAILY_LIMIT`, `DAILY_BUDGET_USD` in `docs/DEPLOY.md`), so
  the worst month costs about $90. Without the server the app costs you nothing per user.

## Step 1. Name and package (decided 2026-12-03)

- **App name**: GymPlan AI (store title "GymPlan AI: Workout Tracker" / "GymPlan AI: тренировки"). The store title
  can be changed later; the package id cannot.
- **Package id** in `app.json`: `com.gymplanai.app`. If Play Console says it is taken, change it in `app.json`
  (for example `com.gymplanai.tracker`) before the first upload.

## Step 2. Accounts

1. **Google Play Console**: https://play.google.com/console · $25 once · identity check can take a few days.
2. **Expo** (free): https://expo.dev, for cloud builds.
3. **GitHub** (free): code backup, and GitHub Pages to host the privacy policy.
4. Optional, for AI: **Anthropic** (Claude key) and **Render** (server hosting). See `docs/DEPLOY.md`.
   Without them the app works fully; the AI buttons stay hidden.

## Step 3. Privacy policy online

Fill in the `[…]` parts of `docs/store/privacy-policy.md`, publish it (GitHub Pages or Google Sites), copy the link.

## Step 4. Build the store file

```powershell
npx.cmd eas-cli login
npx.cmd eas-cli env:create --name EXPO_PUBLIC_PRIVACY_URL --value <privacy link> --environment production
npx.cmd eas-cli build -p android --profile production
```

Version 1 ships **without AI**: `eas.json` sets no AI address, so the AI buttons stay hidden and nothing costs money.
To switch AI on later, set `EXPO_PUBLIC_AI_URL` and `EXPO_PUBLIC_AI_APP_KEY` for `production` and update the privacy
policy and Data safety form first.
The build gives you an `.aab` file. Test first with `--profile preview` (an `.apk` you can install directly).

## Step 5. Play Console

1. **Create app**: name, default language, App, Free.
2. **Store listing**: texts from `docs/store/`, icon `store/play-icon-512.png`, feature graphic
   `store/feature-graphic-1024x500.png`, the 8 phone screenshots in `store/screenshots/`.
3. **App content**:
   - Privacy policy: your link.
   - Ads: No.
   - App access: all features available without special access.
   - Content rating (IARC questionnaire): no violence, no gambling. Language: say yes to profanity (the opt-in Savage
     coach). Expect a Teen/Mature rating; that's fine.
   - Target audience: 18+ is simplest because of the Savage coach.
   - Data safety: answers in `docs/store/data-safety.md`.
   - Health apps declaration: fitness / exercise tracking, nutrition; not a medical device.
4. **Testing**: upload the `.aab` to **Internal testing** and try it. New personal developer accounts must then run a
   **Closed test with at least 12 testers for 14 days** before Google allows production (check the current rule in Play
   Console). Friends and gym mates are perfect testers.
5. **Production**: apply for production access, then roll out.

## Screenshots (ready)

Eight phone screenshots, 1080 × 1919 (9:16), are in `store/screenshots/`: home, a workout with warm-ups and the
plate calculator, the workout summary, the streak calendar, the strength roadmap, programs, food, coach styles.
They use sample data. To make new ones: run `npx expo start --web`, type `await __seedDemo()` in the browser console
(development builds only; it replaces that browser's data), reload, and take them at a 390 × 693 window.

## Later (not needed for the first release)

- Pro subscription (RevenueCat): add when AI is on and real users keep coming back. Candidates for Pro: unlimited
  coach chat and food photos, the camera form check (v2). Workout logging stays free.
- iPhone: Apple Developer Program ($99/year) and the same EAS build with `-p ios`.
