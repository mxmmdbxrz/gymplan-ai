/**
 * Licensed exercise GIFs (bought separately, e.g. the ExerciseDB GIF pack).
 *
 * The GIF files are hosted by us (any static file host or Supabase Storage)
 * and cached on the phone after the first view, so they also work offline.
 * `data/gif-map.json` maps our exercise ids to GIF file names; it is created
 * by `scripts/match-gifs.mjs` after the purchase. Until then every exercise
 * falls back to the drawn moving figure.
 */
import { Image } from 'expo-image';

import map from './data/gif-map.json';

const GIF_MAP = map as Record<string, string>;
const BASE_URL = (process.env.EXPO_PUBLIC_GIF_BASE_URL ?? '').replace(/\/+$/, '');

/** Full URL of the GIF for an exercise, or null when we don't have one. */
export function gifUrlFor(exerciseId: string): string | null {
  const file = GIF_MAP[exerciseId];
  if (!file || !BASE_URL) return null;
  return `${BASE_URL}/${encodeURIComponent(file)}`;
}

export function hasGifs(): boolean {
  return BASE_URL !== '' && Object.keys(GIF_MAP).length > 0;
}

/** Downloads the GIFs of a program in the background so they work offline in the gym. */
export async function prefetchGifs(exerciseIds: string[]): Promise<void> {
  const urls = exerciseIds.map(gifUrlFor).filter((u): u is string => u !== null);
  if (urls.length === 0) return;
  try {
    await Image.prefetch(urls, 'disk');
  } catch {
    // No internet right now: they load the first time the exercise is opened.
  }
}
