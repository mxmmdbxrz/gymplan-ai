/**
 * Talks to our AI server (server/). The Claude API key lives only on the
 * server; the app knows the server address and a shared app key from .env:
 *   EXPO_PUBLIC_AI_URL=http://192.168.1.10:8787
 *   EXPO_PUBLIC_AI_APP_KEY=same-as-APP_KEY-in-server/.env
 */
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

import { getClientId } from '@/db/repo';

const AI_URL = (process.env.EXPO_PUBLIC_AI_URL ?? '').replace(/\/+$/, '');
const APP_KEY = process.env.EXPO_PUBLIC_AI_APP_KEY ?? '';

export class AiError extends Error {}

export function aiConfigured(): boolean {
  return AI_URL !== '';
}

export async function aiPost<T>(path: '/chat' | '/meal', body: unknown, timeoutMs = 90_000): Promise<T> {
  if (!AI_URL) throw new AiError('AI is not connected yet. See docs/AI-SETUP.md.');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`${AI_URL}${path}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-app-key': APP_KEY, 'x-client-id': await getClientId() },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    const json = (await res.json().catch(() => ({}))) as { error?: string };
    if (!res.ok) throw new AiError(json.error ?? `AI error ${res.status}`);
    return json as T;
  } catch (e) {
    if (e instanceof AiError) throw e;
    if (e instanceof Error && e.name === 'AbortError') throw new AiError('The AI took too long. Try again.');
    throw new AiError('Can’t reach the AI server. Is it running, and is the phone on the same Wi-Fi?');
  } finally {
    clearTimeout(timer);
  }
}

/** Shrinks a photo and returns it as base64 JPEG (smaller photo = cheaper and faster AI). */
export async function toJpegBase64(uri: string, width = 1024): Promise<string> {
  const context = ImageManipulator.manipulate(uri);
  context.resize({ width });
  const image = await context.renderAsync();
  const result = await image.saveAsync({ base64: true, compress: 0.6, format: SaveFormat.JPEG });
  if (!result.base64) throw new AiError('Could not read the photo.');
  return result.base64;
}
