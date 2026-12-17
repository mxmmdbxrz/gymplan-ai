/**
 * The first-time weight guess, so nobody has to know their numbers before
 * the first workout.
 *
 * 1. A typical one-rep max for a new lifter, as a multiple of body weight
 *    (rough strength-standard tables for novices; per hand for dumbbells).
 * 2. Adjusted for sex and experience.
 * 3. Turned into a weight for today's reps (Epley), then 15% lighter on purpose:
 *    the first workout should feel easy. The "How did it feel?" buttons and
 *    double progression then find the real weight within 1–2 workouts.
 */
import { movementOf, type Movement } from './movements';
import type { ExerciseInfo, Experience, Sex } from './types';
import { roundToStep } from './units';

export interface Athlete {
  sex: Sex;
  bodyWeightKg: number;
  experience: Experience;
}

type Gear = 'barbell' | 'dumbbell' | 'machine' | 'cable' | 'kettlebell';

/** Novice male one-rep max as a multiple of body weight. Dumbbells and kettlebells: per hand. */
const RATIO: Partial<Record<Movement, Partial<Record<Gear, number>>>> = {
  squat: { barbell: 1.0, dumbbell: 0.22, machine: 1.8, kettlebell: 0.3 },
  lunge: { barbell: 0.55, dumbbell: 0.18, machine: 0.6, kettlebell: 0.18 },
  deadlift: { barbell: 1.25, dumbbell: 0.3, kettlebell: 0.3 },
  hinge: { barbell: 0.9, dumbbell: 0.3, machine: 0.6, cable: 0.4, kettlebell: 0.3 },
  bridge: { barbell: 1.2, dumbbell: 0.4, machine: 1.0 },
  legcurl: { machine: 0.45, cable: 0.2 },
  legext: { machine: 0.6, cable: 0.2 },
  calf: { barbell: 0.8, dumbbell: 0.25, machine: 1.0 },
  bench: { barbell: 0.75, dumbbell: 0.26, machine: 0.7, cable: 0.3 },
  fly: { dumbbell: 0.12, machine: 0.45, cable: 0.15 },
  ohp: { barbell: 0.5, dumbbell: 0.18, machine: 0.45, kettlebell: 0.15, cable: 0.2 },
  lateral: { barbell: 0.25, dumbbell: 0.07, machine: 0.2, cable: 0.06 },
  row: { barbell: 0.65, dumbbell: 0.3, machine: 0.65, cable: 0.6, kettlebell: 0.25 },
  pulldown: { machine: 0.65, cable: 0.65 },
  curl: { barbell: 0.35, dumbbell: 0.13, machine: 0.3, cable: 0.3, kettlebell: 0.12 },
  triceps: { barbell: 0.3, dumbbell: 0.12, machine: 0.35, cable: 0.35, kettlebell: 0.12 },
  shrug: { barbell: 1.0, dumbbell: 0.35, machine: 0.9 },
  crunch: { machine: 0.4, cable: 0.4 },
  swing: { kettlebell: 0.3, dumbbell: 0.3 },
};

const MIN_WEIGHT: Record<Gear, number> = { barbell: 20, dumbbell: 2, machine: 5, cable: 5, kettlebell: 8 };
const STEP: Record<Gear, number> = { barbell: 2.5, dumbbell: 2, machine: 5, cable: 2.5, kettlebell: 4 };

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
    case 'kettlebells':
      return 'kettlebell';
    case 'body only':
    case null:
      return 'body';
    default:
      return null;
  }
}

const UPPER: Set<Movement> = new Set(['bench', 'fly', 'ohp', 'lateral', 'row', 'pulldown', 'curl', 'triceps', 'shrug']);

export type StartGuess = { weightKg: number; how: 'bodyweight' | 'estimate' } | null;

/**
 * Today's starting weight for an exercise the player has never logged.
 * Returns 0 for bodyweight moves and null when we can't guess (e.g. bands).
 */
export function startingWeight(
  exercise: Pick<ExerciseInfo, 'name' | 'category' | 'primary' | 'equipment'>,
  athlete: Athlete,
  reps: number,
): StartGuess {
  const gear = gearOf(exercise.equipment);
  if (gear === 'body') return { weightKg: 0, how: 'bodyweight' };
  if (exercise.category === 'cardio' || exercise.category === 'stretching') return { weightKg: 0, how: 'bodyweight' };
  if (!gear) return null;
  const movement = movementOf(exercise);
  const ratio = RATIO[movement]?.[gear];
  if (!ratio) return null;

  const sexFactor = athlete.sex === 'female' ? (UPPER.has(movement) ? 0.55 : 0.7) : 1;
  // Tables describe lifters with a few months of training; true beginners start lower.
  const levelFactor = athlete.experience === 'advanced' ? 1.6 : athlete.experience === 'intermediate' ? 1.25 : 0.8;
  const oneRepMax = athlete.bodyWeightKg * ratio * sexFactor * levelFactor;
  const forReps = oneRepMax / (1 + reps / 30);
  const easyStart = forReps * 0.85;
  const weightKg = Math.max(MIN_WEIGHT[gear], roundToStep(easyStart, STEP[gear]));
  return { weightKg, how: 'estimate' };
}

/** New weight after "How did it feel?": easy = +10%, hard = −10%, at least one step. */
export function adjustAfterFeel(weightKg: number, feel: 'easy' | 'hard', stepKg: number): number {
  if (weightKg <= 0) return weightKg;
  const change = Math.max(stepKg, weightKg * 0.1);
  const next = feel === 'easy' ? weightKg + change : weightKg - change;
  return Math.max(0, roundToStep(next, stepKg));
}

/** Fills in a weight the first time an exercise is done, so the player only has to tick sets. */
export function withStartingGuess<S extends { kind: string; weightKg: number | null; reps: number; reason: string }>(
  suggestion: S,
  exercise: Pick<ExerciseInfo, 'name' | 'category' | 'primary' | 'equipment'> | undefined,
  athlete: Athlete | null,
): S {
  if (suggestion.kind !== 'first' || suggestion.weightKg !== null || !exercise) return suggestion;
  const guess = startingWeight(exercise, athlete ?? { sex: 'female', bodyWeightKg: 60, experience: 'beginner' }, suggestion.reps);
  if (!guess) return suggestion;
  if (guess.how === 'bodyweight') {
    return { ...suggestion, weightKg: 0, reason: 'Bodyweight move: no weight to enter, just do the reps.' };
  }
  if (!athlete) return suggestion;
  return {
    ...suggestion,
    weightKg: guess.weightKg,
    reason: 'First time: a careful starting guess from your body weight and experience. After set 1, tap Too easy or Too hard and the next sets change.',
  };
}
