/**
 * Workout RPG AI server. The phone app never holds the Claude API key; it
 * sends requests here, and this server calls Claude.
 *
 *   POST /chat   { style, adult, name, context, memory, messages } -> { reply, suggestions, remember, demo }
 *   POST /meal   { image? (base64 JPEG), text?, diet? }             -> { items, confidence, note, demo }
 *   GET  /health                                                    -> { ok, mode, models }
 *   GET  /stats  (header x-admin-key)                               -> today's requests, tokens and cost
 *
 * Without ANTHROPIC_API_KEY (or with AI_MOCK=1) it runs in demo mode: the
 * same answer shapes, written by rules, so the whole app can be tried
 * before buying a key.
 *
 * Settings: server/.env (see .env.example). Run: npm start
 */
import { appendFile } from 'node:fs/promises';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';

import Anthropic from '@anthropic-ai/sdk';
import { betaZodOutputFormat } from '@anthropic-ai/sdk/helpers/beta/zod';
import { z } from 'zod';

import { mockChat, mockMeal } from './mock.js';
import { coachSystemPrompt, MEAL_PROMPT, type CoachStyle } from './prompts.js';

const PORT = Number(process.env.PORT ?? 8787);
const APP_KEY = process.env.APP_KEY ?? '';
const ADMIN_KEY = process.env.ADMIN_KEY ?? '';
const DAILY_LIMIT = Number(process.env.DAILY_LIMIT ?? 50);
/** Spending cap for the whole server per UTC day, in US dollars (0 = no cap). Protects a free app. */
const DAILY_BUDGET_USD = Number(process.env.DAILY_BUDGET_USD ?? 3);
const MOCK = process.env.AI_MOCK === '1' || !process.env.ANTHROPIC_API_KEY;
const USAGE_LOG = process.env.USAGE_LOG ?? 'usage.log';
const MODELS = {
  chat: process.env.MODEL_CHAT ?? 'claude-haiku-5-5',
  meal: process.env.MODEL_MEAL ?? 'claude-haiku-5-5',
};

/** $ per million tokens [input, output], for the usage report. */
const PRICES: Record<string, [number, number]> = {
  'claude-haiku-5-5': [0.1, 0.5],
  'claude-sonnet-5-5': [2, 10],
  'claude-opus-5-5': [4, 20],
};

const client = MOCK ? null : new Anthropic();

// ——— helpers ———

class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

async function readJson(req: IncomingMessage, maxBytes = 8_000_000): Promise<unknown> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req) {
    size += (chunk as Buffer).length;
    if (size > maxBytes) throw new HttpError(413, 'Request too large');
    chunks.push(chunk as Buffer);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    throw new HttpError(400, 'Body must be JSON');
  }
}

const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': 'content-type, x-app-key, x-client-id, x-admin-key',
  'access-control-allow-methods': 'GET, POST, OPTIONS',
};

function send(res: ServerResponse, status: number, body: unknown) {
  res.writeHead(status, { 'content-type': 'application/json', ...CORS });
  res.end(JSON.stringify(body));
}

/** Requests per phone per day, in memory (resets when the server restarts). */
const perClient = new Map<string, { day: string; count: number }>();
function checkLimit(clientId: string) {
  const day = new Date().toISOString().slice(0, 10);
  const u = perClient.get(clientId);
  const count = u && u.day === day ? u.count + 1 : 1;
  perClient.set(clientId, { day, count });
  if (count > DAILY_LIMIT) throw new HttpError(429, 'Daily AI limit reached. Try again tomorrow.');
}

function todaysCost() {
  const day = new Date().toISOString().slice(0, 10);
  if (stats.day !== day) return 0;
  return Object.values(stats.byRoute).reduce((s, r) => s + r.costUsd, 0);
}

/** Stops all AI calls for the rest of the day once the server has spent DAILY_BUDGET_USD. */
function checkBudget() {
  if (MOCK || DAILY_BUDGET_USD <= 0) return;
  if (todaysCost() >= DAILY_BUDGET_USD) throw new HttpError(503, 'The AI coach is resting for today. Back tomorrow.');
}

/** Today's usage per endpoint, for GET /stats. */
const stats = { day: '', byRoute: {} as Record<string, { requests: number; inputTokens: number; outputTokens: number; costUsd: number }> };
async function recordUsage(route: string, model: string, usage: { input_tokens: number; output_tokens: number } | null) {
  const day = new Date().toISOString().slice(0, 10);
  if (stats.day !== day) {
    stats.day = day;
    stats.byRoute = {};
  }
  const input = usage?.input_tokens ?? 0;
  const output = usage?.output_tokens ?? 0;
  const [pi, po] = PRICES[model] ?? [0, 0];
  const cost = (input * pi + output * po) / 1_000_000;
  const r = (stats.byRoute[route] ??= { requests: 0, inputTokens: 0, outputTokens: 0, costUsd: 0 });
  r.requests += 1;
  r.inputTokens += input;
  r.outputTokens += output;
  r.costUsd += cost;
  try {
    await appendFile(USAGE_LOG, JSON.stringify({ at: new Date().toISOString(), route, model, input, output, cost }) + '\n');
  } catch {
    // logging must never break a request
  }
}

/** Server-side fallback on a refusal, for the models that support it (not Haiku). */
function fallbackFor(model: string) {
  return model.startsWith('claude-haiku') ? {} : { betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' as const };
}

function checkStop(message: { stop_reason: string | null }) {
  if (message.stop_reason === 'refusal') throw new HttpError(422, 'The AI could not help with that request.');
}

// ——— request and answer shapes ———

const ChatRequest = z.object({
  style: z.enum(['calm', 'friend', 'hype', 'sergeant', 'savage']),
  adult: z.boolean().optional(),
  name: z.string().max(40),
  context: z.string().max(6000),
  memory: z.array(z.string().max(200)).max(30).optional(),
  messages: z
    .array(z.object({ role: z.enum(['user', 'assistant']), content: z.string().min(1).max(2000) }))
    .min(1)
    .max(30),
});

const ChatAnswer = z.object({
  reply: z.string(),
  suggestions: z.array(z.string()),
  remember: z.array(z.string()),
});

const MealRequest = z
  .object({ image: z.string().min(100).optional(), text: z.string().min(2).max(500).optional(), diet: z.string().max(40).optional() })
  .refine((r) => r.image || r.text, 'Send a photo or a description');

const MealAnswer = z.object({
  items: z.array(z.object({ name: z.string(), grams: z.number(), kcal: z.number(), protein: z.number(), carbs: z.number(), fat: z.number() })),
  confidence: z.enum(['low', 'medium', 'high']),
  note: z.string(),
});

// ——— handlers ———

async function chat(body: unknown) {
  const req = ChatRequest.parse(body);
  const style: CoachStyle = req.style === 'savage' && !req.adult ? 'hype' : req.style;
  if (!client) return { ...mockChat(style, req.name, req.messages.at(-1)?.content ?? ''), demo: true };
  const model = MODELS.chat;
  const memory = req.memory && req.memory.length > 0 ? `\nWhat you remember about them:\n- ${req.memory.join('\n- ')}` : '';
  const message = await client.beta.messages.parse({
    model,
    max_tokens: 2048,
    output_config: { effort: 'low', format: betaZodOutputFormat(ChatAnswer) },
    system: [
      { type: 'text', text: coachSystemPrompt(style), cache_control: { type: 'ephemeral' } },
      { type: 'text', text: `The user's hero name: ${req.name}\nTheir data:\n${req.context}${memory}` },
    ],
    messages: req.messages,
    ...fallbackFor(model),
  });
  checkStop(message);
  await recordUsage('/chat', model, message.usage);
  if (!message.parsed_output) throw new HttpError(502, 'Could not read the AI answer. Try again.');
  const out = message.parsed_output;
  return { reply: out.reply, suggestions: out.suggestions.slice(0, 3), remember: out.remember.slice(0, 2), demo: false };
}

async function meal(body: unknown) {
  const req = MealRequest.parse(body);
  if (!client) return { ...mockMeal(req.text ?? ''), demo: true };
  const model = MODELS.meal;
  const content: Anthropic.Beta.BetaContentBlockParam[] = [];
  if (req.image) content.push({ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: req.image } });
  content.push({
    type: 'text',
    text: `Diet: ${req.diet ?? 'any'}. ${req.text ? `The user describes the meal: "${req.text}".` : ''} ${req.image ? 'Estimate the meal in the photo.' : 'Estimate this meal.'}`,
  });
  const message = await client.beta.messages.parse({
    model,
    max_tokens: 4096,
    output_config: { effort: 'low', format: betaZodOutputFormat(MealAnswer) },
    system: MEAL_PROMPT,
    messages: [{ role: 'user', content }],
    ...fallbackFor(model),
  });
  checkStop(message);
  await recordUsage('/meal', model, message.usage);
  if (!message.parsed_output) throw new HttpError(502, 'Could not read the AI answer. Try again.');
  return { ...message.parsed_output, demo: false };
}

const ROUTES: Record<string, (body: unknown) => Promise<unknown>> = { '/chat': chat, '/meal': meal };

const server = createServer(async (req, res) => {
  try {
    if (req.method === 'OPTIONS') {
      res.writeHead(204, CORS);
      return res.end();
    }
    if (req.method === 'GET' && req.url === '/health') return send(res, 200, { ok: true, mode: MOCK ? 'demo' : 'claude', models: MODELS });
    if (req.method === 'GET' && req.url === '/stats') {
      if (!ADMIN_KEY || req.headers['x-admin-key'] !== ADMIN_KEY) throw new HttpError(401, 'Admin key needed');
      const total = todaysCost();
      return send(res, 200, {
        day: stats.day,
        byRoute: stats.byRoute,
        totalCostUsd: Math.round(total * 10000) / 10000,
        limits: { perPhonePerDay: DAILY_LIMIT, budgetUsdPerDay: DAILY_BUDGET_USD },
      });
    }
    const handler = req.method === 'POST' ? ROUTES[req.url ?? ''] : undefined;
    if (!handler) throw new HttpError(404, 'Not found');
    if (APP_KEY && req.headers['x-app-key'] !== APP_KEY) throw new HttpError(401, 'Wrong app key');
    checkBudget();
    checkLimit(String(req.headers['x-client-id'] ?? req.socket.remoteAddress ?? 'anon'));
    const body = await readJson(req);
    send(res, 200, await handler(body));
  } catch (e) {
    if (e instanceof HttpError) return send(res, e.status, { error: e.message });
    if (e instanceof z.ZodError) return send(res, 400, { error: 'Bad request', details: e.issues.slice(0, 3) });
    if (e instanceof Anthropic.RateLimitError) return send(res, 429, { error: 'The AI is busy. Try again in a minute.' });
    if (e instanceof Anthropic.AuthenticationError) return send(res, 500, { error: 'The server has no valid Claude API key.' });
    if (e instanceof Anthropic.APIError) return send(res, 502, { error: `AI error ${e.status ?? ''}`.trim() });
    console.error(e);
    send(res, 500, { error: 'Server error' });
  }
});

server.listen(PORT, () => {
  console.log(`Workout RPG AI server on http://0.0.0.0:${PORT} · ${MOCK ? 'DEMO mode (no Claude key)' : 'Claude'} · models ${JSON.stringify(MODELS)}`);
});
