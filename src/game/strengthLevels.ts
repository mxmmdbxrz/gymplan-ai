/**
 * Strength levels: how strong you are on each lift compared with your body
 * weight, from Beginner to Elite. "Bench 20 kg at 80 kg body weight = Beginner."
 *
 * Loaded lifts use your estimated one-rep max against widely used strength
 * standards (ratio of body weight; dumbbells per hand). Pull-ups, push-ups
 * and dips use the most reps in one set. Women's standards are lower.
 */
import { movementOf, type Movement } from './movements';
import type { ExerciseInfo, Sex } from './types';

export const LEVEL_NAMES = ['Beginner', 'Novice', 'Intermediate', 'Advanced', 'Elite'] as const;
export type LevelName = (typeof LEVEL_NAMES)[number];

type Gear = 'barbell' | 'dumbbell' | 'machine' | 'cable';

/** Men's one-rep max / body weight needed for Novice, Intermediate, Advanced, Elite. */
const LOADED: Partial<Record<Movement, Partial<Record<Gear, [number, number, number, number]>>>> = {
  squat: { barbell: [1.0, 1.5, 2.0, 2.5], dumbbell: [0.2, 0.35, 0.5, 0.65], machine: [1.5, 2.5, 3.5, 4.5] },
  deadlift: { barbell: [1.25, 1.75, 2.25, 3.0] },
  hinge: { barbell: [0.9, 1.3, 1.8, 2.3], dumbbell: [0.3, 0.45, 0.65, 0.85] },
  bridge: { barbell: [1.0, 1.75, 2.5, 3.25], machine: [1.0, 1.75, 2.5, 3.25] },
  lunge: { barbell: [0.5, 0.9, 1.25, 1.6], dumbbell: [0.2, 0.35, 0.55, 0.8] },
  bench: { barbell: [0.75, 1.0, 1.5, 2.0], dumbbell: [0.25, 0.37, 0.55, 0.75], machine: [0.7, 1.0, 1.4, 1.8] },
  ohp: { barbell: [0.5, 0.75, 1.0, 1.25], dumbbell: [0.15, 0.25, 0.35, 0.48], machine: [0.45, 0.7, 0.95, 1.2] },
  row: { barbell: [0.6, 0.9, 1.2, 1.5], dumbbell: [0.25, 0.4, 0.6, 0.8], cable: [0.6, 0.9, 1.2, 1.5], machine: [0.6, 0.9, 1.2, 1.5] },
  pulldown: { cable: [0.6, 0.9, 1.2, 1.5], machine: [0.6, 0.9, 1.2, 1.5] },
  curl: { barbell: [0.35, 0.55, 0.75, 0.95], dumbbell: [0.12, 0.2, 0.3, 0.4], cable: [0.3, 0.5, 0.7, 0.9] },
  triceps: { barbell: [0.3, 0.5, 0.7, 0.9], dumbbell: [0.1, 0.18, 0.26, 0.35], cable: [0.3, 0.5, 0.7, 0.9] },
  lateral: { dumbbell: [0.1, 0.18, 0.28, 0.4], cable: [0.1, 0.18, 0.28, 0.4] },
  legcurl: { machine: [0.4, 0.6, 0.85, 1.1] },
  legext: { machine: [0.6, 0.9, 1.25, 1.6] },
};

/** Reps in one set needed for Novice, Intermediate, Advanced, Elite. */
const REPS: Partial<Record<Movement, { male: [number, number, number, number]; female: [number, number, number, number] }>> = {
  pullup: { male: [4, 10, 16, 25], female: [1, 5, 10, 16] },
  pushup: { male: [15, 30, 45, 60], female: [5, 15, 30, 45] },
  dip: { male: [8, 18, 30, 40], female: [2, 8, 15, 25] },
};

const UPPER = new Set<Movement>(['bench', 'ohp', 'row', 'pulldown', 'curl', 'triceps', 'lateral']);

function gearOf(equipment: string | null): Gear | 'body' | null {
  switch (equipment) {
    case 'barbell':
    case 'e-z curl bar':
      return 'barbell';
    case 'dumbbell':
      return 'dumbbell';
    case 'machine':
      return 'machine';
    case 'cable':
      return 'cable';
    case 'body only':
    case null:
      return 'body';
    default:
      return null;
  }
}

export interface LiftLevel {
  /** 'kg' = estimated one-rep max, 'reps' = most reps in one set */
  metric: 'kg' | 'reps';
  /** your current number */
  value: number;
  /** 0 Beginner … 4 Elite */
  level: number;
  levelName: LevelName;
  /** what you need for Novice, Intermediate, Advanced, Elite */
  thresholds: [number, number, number, number];
  next: { name: LevelName; target: number; missing: number } | null;
  /** 0–1, how far you are from this level to the next */
  fraction: number;
}

/** The standard (kg or reps) for an exercise, or null when we have none for it. */
export function standardsFor(
  exercise: Pick<ExerciseInfo, 'name' | 'category' | 'primary' | 'equipment'>,
  bodyWeightKg: number,
  sex: Sex,
): { metric: 'kg' | 'reps'; thresholds: [number, number, number, number] } | null {
  const movement = movementOf(exercise);
  const gear = gearOf(exercise.equipment);
  if (gear === 'body') {
    const reps = REPS[movement];
    return reps ? { metric: 'reps', thresholds: reps[sex] } : null;
  }
  if (!gear) return null;
  const ratios = LOADED[movement]?.[gear];
  if (!ratios) return null;
  const factor = sex === 'female' ? (UPPER.has(movement) ? 0.65 : 0.78) : 1;
  const step = gear === 'dumbbell' ? 1 : 2.5;
  const thresholds = ratios.map((r) => Math.max(step, Math.round((r * factor * bodyWeightKg) / step) * step)) as [number, number, number, number];
  return { metric: 'kg', thresholds };
}

export function liftLevel(
  exercise: Pick<ExerciseInfo, 'name' | 'category' | 'primary' | 'equipment'>,
  value: number,
  bodyWeightKg: number,
  sex: Sex,
): LiftLevel | null {
  const standard = standardsFor(exercise, bodyWeightKg, sex);
  if (!standard) return null;
  const { thresholds } = standard;
  let level = 0;
  for (let i = 0; i < thresholds.length; i++) if (value >= thresholds[i]) level = i + 1;
  const next = level < 4 ? { name: LEVEL_NAMES[level + 1], target: thresholds[level], missing: Math.max(0, thresholds[level] - value) } : null;
  const from = level === 0 ? 0 : thresholds[level - 1];
  const to = level < 4 ? thresholds[level] : thresholds[3];
  const fraction = level === 4 ? 1 : Math.max(0, Math.min(1, (value - from) / Math.max(1e-6, to - from)));
  return { metric: standard.metric, value, level, levelName: LEVEL_NAMES[level], thresholds, next, fraction };
}

/** Overall level: the middle (median) level of your lifts. */
export function overallLevel(levels: number[]): number {
  if (levels.length === 0) return 0;
  const sorted = [...levels].sort((a, b) => a - b);
  return sorted[Math.floor((sorted.length - 1) / 2)];
}
