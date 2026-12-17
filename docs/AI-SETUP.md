# Turn on the AI features

The app has two AI features, made with **Claude Haiku 5.5** by Anthropic (fast and cheap):

| Feature | Where in the app | What it does |
|---|---|---|
| Coach chat | Home → tap the coach line | Talks in your coach personality (Calm, Friend, Hype, Drill sergeant, Savage 18+); knows your goal, program, streak, strength levels, recent workouts and today's food; remembers lasting facts about you (you can see and delete them); offers quick replies; does a weekly review |
| Food calculator | Food → Food calculator | Snap your plate or type what you ate ("2 eggs and toast"); it lists foods with grams, calories, protein, carbs, fat; you fix the grams and add it to the diary |

The camera form check is planned for v2.

**Demo mode:** with no Claude key the server still answers, with rule-written replies marked
"Demo" in the app, so everything can be tried before buying a key.

The app never holds the Claude API key. It talks to a small server in `server/`, and only
the server talks to Claude. Everything else in the app keeps working without AI.

## 1. Get a Claude API key (you do this)

1. Go to https://console.anthropic.com and create an account.
2. Add credit under **Billing** (a few dollars is plenty for testing).
3. **Settings → API keys → Create key.** Copy it. Treat it like a password.

## 2. Start the AI server on your PC

```powershell
cd workout-rpg\server
copy .env.example .env
notepad .env
```

In `.env`:
- `ANTHROPIC_API_KEY=` paste your key.
- `APP_KEY=` type any long random text (the app sends it so strangers can't use your server).
- Models: Haiku 5.5 for both features by default; change `MODEL_CHAT` / `MODEL_MEAL` if you want
  (see the cost table in `AI-AND-COSTS.md`).

```powershell
npm.cmd install
npm.cmd start
```

It prints `Workout RPG AI server on http://0.0.0.0:8787`. If Windows asks about the firewall,
allow Node.js on **private** networks so your phone can reach it.

## 3. Point the app at the server

Find your PC's Wi-Fi address: it is the number in the Expo line `exp://10.191.121.78:8081`
(or run `ipconfig` and look for IPv4). In the project folder:

```powershell
cd workout-rpg
copy .env.example .env
notepad .env
```

```
EXPO_PUBLIC_AI_URL=http://10.191.121.78:8787
EXPO_PUBLIC_AI_APP_KEY=the same text as APP_KEY in server/.env
```

Restart Expo (`npx.cmd expo start --clear`) and reopen the app. Phone and PC must be on the
same Wi-Fi.

## 4. Before a public launch

The server above is for development. For real users:
- Host the server online (e.g. Render, Railway, Fly.io or a Supabase Edge Function).
- Add real sign-in (Supabase Auth) and check the Pro subscription (RevenueCat) before each AI call.
- Keep the daily limit per user (`DAILY_LIMIT`).
