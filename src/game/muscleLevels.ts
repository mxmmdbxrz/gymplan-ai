/**
 * Muscle levels (spec: "Stats and the muscle map").
 * A working set gives 10 XP to its main muscles and 5 XP to each helper.
 * Warm-ups give nothing. Going from muscle level n to n + 1 costs 30 × n XP.
 * Levels never go down, and nothing fades: rest is never punished.
 */
import { MUSCLE_GROUPS, type MuscleGroup } from '@/library/muscles';

export const MUSCLE_XP_PRIMARY = 10;
export const MUSCLE_XP_SECONDARY = 5;
export const MUSCLE_XP_STEP = 30;

export interface MuscleProgress {
  xp: number;
  level: number;
  /** Unix ms of the last working set, or null if never trained */
  lastTrainedAt: number | null;
}

export function muscleLevelFromXp(xp: number): number {
  let level = 1;
  let needed = MUSCLE_XP_STEP;
  let remaining = Math.max(0, xp);
  while (remaining >= needed) {
    remaining -= needed;
    level += 1;
    needed = MUSCLE_XP_STEP * level;
  }
  return level;
}

/** XP gathered inside the current muscle level and XP needed for the next one. */
export function muscleLevelProgress(xp: number) {
  const level = muscleLevelFromXp(xp);
  const spent = (MUSCLE_XP_STEP * (level - 1) * level) / 2;
  return { level, into: xp - spent, needed: MUSCLE_XP_STEP * level };
}

/** Index into the 5-step muscle color scale: LV 1–2 → 0, 3–4 → 1, 5–6 → 2, 7–8 → 3, 9+ → 4. */
export function muscleShade(level: number): number {
  return Math.max(0, Math.min(4, Math.floor((level - 1) / 2)));
}

export function emptyMuscles(): Record<MuscleGroup, MuscleProgress> {
  const result = {} as Record<MuscleGroup, MuscleProgress>;
  for (const group of MUSCLE_GROUPS) {
    result[group] = { xp: 0, level: 1, lastTrainedAt: null };
  }
  return result;
}

export function daysSince(timestamp: number | null, now: number): number | null {
  if (timestamp === null) return null;
  return Math.floor((now - timestamp) / (24 * 60 * 60 * 1000));
}
