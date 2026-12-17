# Put the app online and build an installable APK

Everything here is prepared in the repository. Each step needs one account that only you can
create (and some need a payment method), so these are your steps.

## 0. Try it today, no accounts

1. AI server in demo mode: `cd server`, `npm.cmd start` (no Claude key = demo answers).
2. App: `npx.cmd expo start`, scan the QR code with Expo Go. The app's `.env` points at
   `http://<your PC's IP>:8787`. Phone and PC on the same Wi-Fi.

## 1. Real AI: Claude API key

See [AI-SETUP.md](AI-SETUP.md). Paste the key into `server/.env` and restart the server: the
`/health` endpoint then says `"mode": "claude"`.

## 2. Put the AI server online (so the app works anywhere, not only at home)

Files: `server/Dockerfile`, `render.yaml` (Render blueprint).

1. Put the project on GitHub (private repository is fine).
2. On https://render.com: **New → Blueprint**, pick the repository. Render reads `render.yaml`.
3. Fill in the secrets it asks for: `ANTHROPIC_API_KEY`, `APP_KEY` (long random text),
   `ADMIN_KEY` (another one, for `/stats`).
4. When it is live, open `https://<your-service>.onrender.com/health`.
5. Usage and cost today: `GET /stats` with header `x-admin-key: <ADMIN_KEY>`.

Any host that runs Docker works the same way (Railway, Fly.io, a small VPS).

## 3. Build an APK you can install (Android)

Files: `eas.json` (profiles `preview` = APK, `production` = Play Store bundle), `app.json`
(`com.gymplanai.app`; it can't change after the first upload).

```powershell
npx.cmd eas-cli login
npx.cmd eas-cli env:create --name EXPO_PUBLIC_AI_URL --value https://<your-service>.onrender.com --environment preview
npx.cmd eas-cli env:create --name EXPO_PUBLIC_AI_APP_KEY --value <APP_KEY> --environment preview
npx.cmd eas-cli build -p android --profile preview
```

EAS builds in the cloud (free tier available) and gives a link to the APK. iPhone builds need an
Apple Developer account ($99/year).

## Security notes

- The Claude key lives only on the server.
- `APP_KEY` is inside the app, so it only stops casual misuse. Before a public launch add real
  sign-in (Supabase Auth) and check the Pro subscription on the server for every AI call.
- The server limits each phone to `DAILY_LIMIT` AI requests a day (default 50) and stops all AI calls for the day
  once it has spent `DAILY_BUDGET_USD` (default $3). Raise the budget as users grow; `GET /stats` shows today's spend.
