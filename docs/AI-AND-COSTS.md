# AI features: how they work and what they cost

Written 2026-12-02. Claude prices come from Anthropic's model table (Nov 2026).
Prices for stores and services (Supabase, RevenueCat, EAS) are approximate and
**must be checked before launch**.

## 0. Update: the AI features are now built

Coach chat, meal photo and the camera form check are in the app and in `server/`.
They need a Claude API key: setup in [AI-SETUP.md](AI-SETUP.md).

**Which AI:** Claude by Anthropic: **Claude Haiku 5.5** for the coach chat and the food
calculator (cheap and fast). The camera form check moved to v2 (planned on Claude Opus 5.5).
Coach chat + food calculator cost about **$0.05 per typical Pro user a month** on Haiku.
Each feature can be switched in `server/.env`. Live cost: `GET /stats` on the server.

**Version 1 is free (no Pro yet).** The server keeps the bill safe: 50 AI requests per phone a day
(`DAILY_LIMIT`) and a $3 spending cap per day for the whole server (`DAILY_BUDGET_USD`), so at most about $90 a month.

| Per use | Claude Opus 5.5 ($4 / $20 per M tokens) | Claude Sonnet 5.5 ($2 / $10) | Claude Haiku 5.5 ($0.10 / $0.50) |
|---|---|---|---|
| Coach message (~2,000 in, ~200 out) | ≈ $0.012 | ≈ $0.006 | ≈ $0.0003 |
| Meal photo (~1,400 in, ~400 out) | ≈ $0.014 | ≈ $0.007 | ≈ $0.0003 |
| Form check, 8 small frames (~2,500 in, ~1,500 out incl. thinking) | ≈ $0.04 | ≈ $0.02 | ≈ $0.001 |
| **Typical Pro user / month** (100 messages, 60 meal photos, 10 form checks) | **≈ $2.40** | **≈ $1.20** | **≈ $0.06** |

Rough estimates: real token counts vary with conversation length and how much the model thinks.
At a $4.99 subscription, Opus everywhere leaves about $1.80 per user after store fees and AI;
Haiku for chat and food with Opus for form checks keeps most of the $4.24.


## 1. What runs today, for free

Everything below works offline on the phone and costs **$0 per user**:

| Feature | How it works |
|---|---|
| Onboarding | 22 questions, one per screen. Goal, body, kit, schedule, sore joints, diet, coach style |
| 32 programs | Gym, home gym, dumbbells, no equipment, travel & hotel, kettlebell, bands, cardio, mobility. Ranked by your answers; risky moves are swapped for sore knees, back, shoulders or wrists |
| Exercise demos | Two pictures per exercise (start and finish) shown as a loop; loaded once from the free-exercise-db repository, then cached |
| Coach | 5 personalities (Calm, Friend, Hype, Drill sergeant, Savage 18+). Written lines for each moment of a workout, read out by the phone's own text-to-speech |
| Food | Calorie and macro targets (Mifflin-St Jeor), food diary with an offline list of 76 foods, quick-add calories, a daily meal plan that fits your diet (any, halal, pescatarian, vegetarian, vegan) |
| Progress photos | "Before" photo in onboarding, front / side / back, weekly or monthly reminder on Home, before vs now comparison. Photos stay on the phone |

## 2. AI features for Pro (not built yet: they need a server and an API key)

All AI calls go **phone → our server function (Supabase Edge Function) → Claude API**.
The API key never lives in the app. The server checks that the user pays (RevenueCat)
and limits how much each user can send per day.

Claude prices used below (per million tokens):

| Model | Input | Output |
|---|---|---|
| Claude Haiku 5.5 | $0.10 | $0.50 |
| Claude Sonnet 5.5 | $2.00 | $10.00 |

A photo costs about `width × height / 750` input tokens (a 1000×1000 photo ≈ 1,330 tokens).

### 2.1 Chat coach (the five personalities, but talking back)

- You type or speak: "My shoulder feels weird on bench, what should I do?"
- Server sends Claude: the personality prompt (cached), your profile, last workouts, the question.
- ~2,000 input + 200 output tokens per message on **Haiku 5.5** ≈ **$0.0003 per message**.
- 100 messages a month ≈ **$0.03 per user**.
- The written lines stay as the free version and as a fallback when offline.

### 2.2 Meal photo → calories

- Take a photo of your plate. Claude lists the foods, guesses grams, and the app fills the diary
  (you can fix the grams before saving).
- ~2,100 input + 300 output tokens.
  - Haiku 5.5: **≈ $0.0004 per photo** → 90 photos a month ≈ **$0.04**.
  - Sonnet 5.5 (more accurate): **≈ $0.007 per photo** → 90 photos ≈ **$0.65**.
- Honest limit: portion sizes from a photo are guesses (±20–30%). Weighing food is still better.

### 2.3 Form check with the camera

Two ways. Recommended: start with A, add B for the lifts A can't judge.

**A. On-device pose detection (real time, free per use).**
A pose model (MediaPipe / ML Kit) finds 33 body points in every camera frame on the phone.
Simple rules per exercise check joint angles: squat depth, knees caving in, back angle in a
hinge, elbow lockout, tempo, and count reps. Cost per use: **$0**, works offline.
Catch: it needs a **development build** of the app (EAS Build), not Expo Go, and about 2–3 weeks
of work for the first five lifts (squat, push-up, deadlift hinge, lunge, overhead press).

**B. Video review by Claude (after the set).**
Record one set → the app takes 8 still frames → Claude looks at them and writes 2–3 fixes.
~7,000 input + 400 output tokens.
- Sonnet 5.5: **≈ $0.018 per check** → 20 checks a month ≈ **$0.36**.
- Haiku 5.5: **≈ $0.001 per check**, cheaper but less precise.

Honest limit for both: the camera angle matters a lot, and this gives hints, not a coach's eye.
It is never medical advice.

### 2.4 AI program builder

Claude writes a full plan from all 22 answers (and can explain why).
~6,000 input + 3,000 output tokens on Sonnet 5.5 ≈ **$0.04 per plan**. Rare: once a month at most.

### 2.5 Voice

The phone's built-in voice is free (already built). Studio-quality voices from a paid
text-to-speech service cost money per character, so they are **left out** for now.

## 3. Cost per paying user per month

| User type | What they use | AI cost |
|---|---|---|
| Light | 30 chat messages, 30 meal photos (Haiku) | ≈ $0.02 |
| Typical | 100 messages, 90 photos (Haiku), 10 form checks (Sonnet), 1 plan | ≈ $0.30 |
| Heavy | 300 messages, 120 photos (Sonnet), 40 form checks (Sonnet), 2 plans | ≈ $1.80 |

Free users cost $0 in AI: the free app is offline.
Server limits (e.g. 200 messages, 10 photos and 5 form checks a day) cap the worst case.

## 4. Fixed costs (approximate, check before launch)

| Item | Cost |
|---|---|
| Apple Developer Program | ~$99 per year (needed for the App Store) |
| Google Play developer account | ~$25 once |
| Supabase (database, login, server functions) | free tier to start, then ~$25 / month |
| RevenueCat (subscriptions) | free until roughly $2,500 monthly revenue, then ~1% |
| EAS Build (cloud builds, needed for iPhone without a Mac) | free tier with limited builds, paid plans ~$19 / month |

## 5. Example: 1,000 users, 10% pay $4.99 a month

- 100 subscribers × $4.99 = $499. Stores take 15% (small-business rate) → ≈ $424.
- AI: 100 × $0.30 (typical) ≈ $30. Worst case 100 × $1.80 = $180.
- Server: ≈ $25. RevenueCat: $0 at this size.
- **Left over: ≈ $370 (typical) or ≈ $220 (everyone heavy).** AI is not the expensive part.

## 6. What was left out on purpose ("enough features")

| Idea | Why not now |
|---|---|
| Progress **videos** | Photos show the change just as well, use far less storage, and are easier to compare |
| Barcode scanner | Needs an online food database (Open Food Facts, share-alike licence); add with Pro |
| Paid studio voices | Cost per character; the phone voice is fine |
| Real-time form check in Expo Go | Not possible: needs a development build (see 2.3 A) |
| Smart watch / Health sync | Planned (Phase 12), needs a development build |

## 7. Exercise animations: what exists

- **Used now:** free-exercise-db. Its 876 exercises come with photos, usually two (start and
  finish), shown as a loop. The repository is released under the Unlicense (public domain). Its README
  does not say where the photos originally came from, so **before selling the app, confirm the
  photo rights** or replace them.
- **Paid option:** commercial exercise-animation libraries (GIF or video for 1,000+ exercises)
  sell licences for apps. Prices depend on the vendor and the number of users.
- **Own option:** commission 3D animations for the 50 most used exercises. Best quality,
  most expensive, fully ours.
- Our 10 extra exercises (burpee, jumping jacks, running, etc.) have written steps but no pictures yet.
