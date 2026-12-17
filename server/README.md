# Workout RPG AI server

A tiny Node server that holds the Claude API key and serves three endpoints for the app:
`POST /chat`, `POST /meal`, `POST /form`, plus `GET /health`.

Setup: see [../docs/AI-SETUP.md](../docs/AI-SETUP.md).

```powershell
copy .env.example .env   # then fill it in
npm.cmd install
npm.cmd start
```

Models are set per feature in `.env` (`MODEL_CHAT`, `MODEL_MEAL`, `MODEL_FORM`). Defaults: Claude
Haiku 5.5 for chat and meal photos, Claude Opus 5.5 for the form check. Opus and Sonnet requests turn
on Anthropic's server-side fallback, so a refused request is retried on a fallback model
automatically (Haiku has no server-side fallback).
