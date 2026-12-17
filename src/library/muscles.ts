/**
 * Muscle groups for the game (spec: "The game" → "Stats and the muscle map").
 *
 * The exercise dataset (free-exercise-db) names 17 muscles.
 * The game tracks 11 groups, so we translate one into the other.
 */

export const MUSCLE_GROUPS = [
  'chest',
  'back',
  'shoulders',
  'biceps',
  'triceps',
  'forearms',
  'core',
  'quads',
  'hamstrings',
  'glutes',
  'calves',
] as const;

/** One of the 11 strings above, e.g. 'chest'. TypeScript rejects anything else. */
export type MuscleGroup = (typeof MUSCLE_GROUPS)[number];

/** The muscle fields of one exercise from the dataset. */
export type DatasetExercise = {
  primaryMuscles: string[];
  secondaryMuscles: string[];
};

/**
 * Dataset muscle name → game group. Muscles not listed here (only 'neck'
 * in the current dataset) are not tracked by the game.
 */
const DATASET_TO_GROUP: Record<string, MuscleGroup> = {
  chest: 'chest',
  shoulders: 'shoulders',
  biceps: 'biceps',
  triceps: 'triceps',
  forearms: 'forearms',
  hamstrings: 'hamstrings',
  glutes: 'glutes',
  calves: 'calves',
  abdominals: 'core',
  quadriceps: 'quads',
  adductors: 'quads',
  abductors: 'glutes',
  lats: 'back',
  'middle back': 'back',
  'lower back': 'back',
  traps: 'back',
};

/**
 * Turn one dataset muscle name into a game muscle group,
 * or null if the game doesn't track it. Ignores case and extra spaces.
 */
export function toMuscleGroup(muscle: string): MuscleGroup | null {
  const key = muscle.trim().toLowerCase();
  return DATASET_TO_GROUP[key] ?? null;
}

/**
 * Turn a list of dataset muscle names into a list of game groups:
 * untracked muscles and duplicates are dropped, first-seen order is kept.
 */
export function toMuscleGroups(muscles: string[]): MuscleGroup[] {
  const result: MuscleGroup[] = [];
  for (const muscle of muscles) {
    const group = toMuscleGroup(muscle);
    if (group !== null && !result.includes(group)) {
      result.push(group);
    }
  }
  return result;
}

/**
 * Split an exercise's muscles into main (primary) and helper (secondary)
 * game groups. A group that is already a main muscle is never also a helper:
 * main muscles get 10 XP per set and helpers 5, so counting one twice would
 * give too much XP.
 */
export function musclesForExercise(exercise: DatasetExercise): {
  primary: MuscleGroup[];
  secondary: MuscleGroup[];
} {
  const primary = toMuscleGroups(exercise.primaryMuscles);
  const secondary = toMuscleGroups(exercise.secondaryMuscles).filter(
    (group) => !primary.includes(group),
  );
  return { primary, secondary };
}
