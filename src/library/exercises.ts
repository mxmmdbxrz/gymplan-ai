/**
 * The built-in exercise library: 876 exercises from free-exercise-db
 * (public domain, see data/LICENSE-free-exercise-db.md), plus a few common
 * moves the dataset lacks (burpees, jumping jacks, outdoor running...), written
 * by us. Demo pictures for dataset exercises are loaded from the dataset's
 * GitHub repository (see `demoImageUrls`); our own extras have none yet.
 */
import type { ExerciseInfo } from '@/game/types';

import raw from './data/exercises.json';
import { musclesForExercise, type MuscleGroup } from './muscles';

export interface LibraryExercise extends ExerciseInfo {
  level: string | null;
  force: string | null;
  instructions: string[];
  custom: boolean;
  /** true when the dataset has two demo pictures (start and end position) */
  hasImages: boolean;
}

interface RawExercise {
  id: string;
  name: string;
  category: string;
  equipment: string | null;
  level: string | null;
  force: string | null;
  mechanic: string | null;
  primary: string[];
  secondary: string[];
  instructions: string[];
}

export function fromRaw(e: RawExercise, custom = false, hasImages = !custom): LibraryExercise {
  const { primary, secondary } = musclesForExercise({
    primaryMuscles: e.primary,
    secondaryMuscles: e.secondary,
  });
  return {
    id: e.id,
    name: e.name,
    category: e.category,
    equipment: e.equipment,
    mechanic: e.mechanic,
    level: e.level,
    force: e.force,
    primary,
    secondary,
    instructions: e.instructions,
    custom,
    hasImages,
  };
}

/** Common moves missing from the dataset. Ids start with WR_ so they never clash with it. */
const EXTRA_EXERCISES: RawExercise[] = [
  {
    id: 'WR_Burpee',
    name: 'Burpee',
    category: 'plyometrics',
    equipment: 'body only',
    level: 'beginner',
    force: 'push',
    mechanic: 'compound',
    primary: ['quadriceps'],
    secondary: ['chest', 'shoulders', 'triceps', 'abdominals', 'glutes'],
    instructions: [
      'Stand with feet hip-width apart.',
      'Squat down and put your hands on the floor in front of your feet.',
      'Jump or step your feet back into a push-up position, keeping your body straight.',
      'Optional: do one push-up.',
      'Jump or step your feet back to your hands.',
      'Stand up and jump, reaching your arms overhead. Land softly and repeat.',
    ],
  },
  {
    id: 'WR_Jumping_Jacks',
    name: 'Jumping Jacks',
    category: 'plyometrics',
    equipment: 'body only',
    level: 'beginner',
    force: null,
    mechanic: 'compound',
    primary: ['calves'],
    secondary: ['shoulders', 'quadriceps', 'glutes'],
    instructions: [
      'Stand tall with your feet together and arms by your sides.',
      'Jump your feet out wide while raising your arms over your head.',
      'Jump back to the start. Stay light on the balls of your feet.',
      'Keep a steady rhythm. Step side to side instead of jumping if your knees need it.',
    ],
  },
  {
    id: 'WR_High_Knees',
    name: 'High Knees',
    category: 'plyometrics',
    equipment: 'body only',
    level: 'beginner',
    force: null,
    mechanic: 'compound',
    primary: ['quadriceps'],
    secondary: ['abdominals', 'calves', 'hamstrings'],
    instructions: [
      'Stand tall and run on the spot.',
      'Drive each knee up to hip height, pumping your arms.',
      'Land on the balls of your feet and keep your chest up.',
      'March instead of running to make it easier.',
    ],
  },
  {
    id: 'WR_Wall_Sit',
    name: 'Wall Sit',
    category: 'strength',
    equipment: 'body only',
    level: 'beginner',
    force: 'static',
    mechanic: 'isolation',
    primary: ['quadriceps'],
    secondary: ['glutes'],
    instructions: [
      'Stand with your back against a wall, feet a step in front of you.',
      'Slide down until your knees are bent about 90 degrees, knees over ankles.',
      'Hold, breathing steadily. Log the hold time in seconds.',
    ],
  },
  {
    id: 'WR_Reverse_Lunge',
    name: 'Reverse Lunge (Bodyweight)',
    category: 'strength',
    equipment: 'body only',
    level: 'beginner',
    force: 'push',
    mechanic: 'compound',
    primary: ['quadriceps'],
    secondary: ['glutes', 'hamstrings'],
    instructions: [
      'Stand tall with feet hip-width apart.',
      'Step one foot back and lower until both knees are bent about 90 degrees.',
      'Push through the front heel to return to standing.',
      'Alternate legs. Count each leg as one rep.',
    ],
  },
  {
    id: 'WR_Bulgarian_Split_Squat',
    name: 'Bulgarian Split Squat',
    category: 'strength',
    equipment: 'body only',
    level: 'intermediate',
    force: 'push',
    mechanic: 'compound',
    primary: ['quadriceps'],
    secondary: ['glutes', 'hamstrings'],
    instructions: [
      'Stand a stride in front of a bench or chair and rest the top of your back foot on it.',
      'Lower straight down until the front thigh is about parallel to the floor.',
      'Push through the front foot to stand back up. Do all reps, then switch legs.',
      'Hold dumbbells to make it harder.',
    ],
  },
  {
    id: 'WR_Pike_Push_Up',
    name: 'Pike Push-Up',
    category: 'strength',
    equipment: 'body only',
    level: 'intermediate',
    force: 'push',
    mechanic: 'compound',
    primary: ['shoulders'],
    secondary: ['triceps', 'chest'],
    instructions: [
      'Start in a push-up position, then walk your feet in and lift your hips high (an upside-down V).',
      'Bend your elbows to lower the top of your head toward the floor between your hands.',
      'Press back up. Raise your feet on a box to make it harder.',
    ],
  },
  {
    id: 'WR_Brisk_Walk',
    name: 'Brisk Walk',
    category: 'cardio',
    equipment: 'body only',
    level: 'beginner',
    force: null,
    mechanic: null,
    primary: ['quadriceps'],
    secondary: ['calves', 'glutes', 'hamstrings'],
    instructions: [
      'Walk fast enough that you can talk but not sing.',
      'Swing your arms and stand tall.',
      'Log the time in minutes.',
    ],
  },
  {
    id: 'WR_Running_Outdoor',
    name: 'Running (Outdoor)',
    category: 'cardio',
    equipment: 'body only',
    level: 'beginner',
    force: null,
    mechanic: null,
    primary: ['quadriceps'],
    secondary: ['calves', 'glutes', 'hamstrings'],
    instructions: [
      'Start with 5 minutes of walking to warm up.',
      'Run at an easy pace where you could still say a short sentence.',
      'Land under your hips with short, quick steps.',
      'Log the running time in minutes.',
    ],
  },
  {
    id: 'WR_Run_Walk_Intervals',
    name: 'Run / Walk Intervals',
    category: 'cardio',
    equipment: 'body only',
    level: 'beginner',
    force: null,
    mechanic: null,
    primary: ['quadriceps'],
    secondary: ['calves', 'glutes', 'hamstrings'],
    instructions: [
      'Weeks 1-2: run 1 minute, walk 90 seconds. Repeat.',
      'Weeks 3-4: run 3 minutes, walk 90 seconds.',
      'Weeks 5-6: run 5 minutes, walk 2 minutes.',
      'Weeks 7-8: run 10-20 minutes without stopping.',
      'Only move to the next step when the current one feels comfortable. Log the total time in minutes.',
    ],
  },
];

export const BUILT_IN_EXERCISES: LibraryExercise[] = [
  ...(raw as RawExercise[]).map((e) => fromRaw(e)),
  ...EXTRA_EXERCISES.map((e) => fromRaw(e, false, false)),
];

const DEMO_BASE = 'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises';

/** The two demo pictures (start, end) of a dataset exercise, or [] if it has none. */
export function demoImageUrls(exercise: Pick<LibraryExercise, 'id' | 'hasImages'>): string[] {
  if (!exercise.hasImages) return [];
  return [0, 1].map((i) => `${DEMO_BASE}/${encodeURIComponent(exercise.id)}/${i}.jpg`);
}

/** How a set of this exercise is measured: reps, minutes (cardio) or seconds (holds, stretches). */
export type SetMetric = 'reps' | 'min' | 'sec';

const HOLDS = new Set(['Plank', 'Side_Bridge', 'WR_Wall_Sit', 'Isometric_Wipers']);

export function metricFor(exercise: Pick<ExerciseInfo, 'id' | 'category'> | undefined): SetMetric {
  if (!exercise) return 'reps';
  if (exercise.category === 'cardio') return 'min';
  if (exercise.category === 'stretching' || HOLDS.has(exercise.id)) return 'sec';
  return 'reps';
}

const byId = new Map(BUILT_IN_EXERCISES.map((e) => [e.id, e]));

export function builtInExercise(id: string): LibraryExercise | undefined {
  return byId.get(id);
}

/** Equipment filter options, in the order shown in the library. */
export const EQUIPMENT_FILTERS: { key: string; label: string }[] = [
  { key: 'barbell', label: 'Barbell' },
  { key: 'dumbbell', label: 'Dumbbell' },
  { key: 'machine', label: 'Machine' },
  { key: 'cable', label: 'Cable' },
  { key: 'body only', label: 'Bodyweight' },
  { key: 'kettlebells', label: 'Kettlebell' },
  { key: 'bands', label: 'Bands' },
  { key: 'other', label: 'Other' },
];

export const MUSCLE_LABELS: Record<MuscleGroup, string> = {
  chest: 'Chest',
  back: 'Back',
  shoulders: 'Shoulders',
  biceps: 'Biceps',
  triceps: 'Triceps',
  forearms: 'Forearms',
  core: 'Core',
  quads: 'Quads',
  hamstrings: 'Hamstrings',
  glutes: 'Glutes',
  calves: 'Calves',
};

/** Case-insensitive search on name; every word must match. */
export function matchesSearch(exercise: Pick<ExerciseInfo, 'name'>, query: string): boolean {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const name = exercise.name.toLowerCase();
  return words.every((w) => name.includes(w));
}

/** "Barbell · chest, with shoulders and triceps" */
export function describeExercise(e: Pick<ExerciseInfo, 'equipment' | 'primary' | 'secondary'>): string {
  const equipment = e.equipment ? capitalize(e.equipment === 'body only' ? 'bodyweight' : e.equipment) : 'Any equipment';
  const main = e.primary.map((m) => MUSCLE_LABELS[m].toLowerCase()).join(' and ');
  const helpers = e.secondary.slice(0, 3).map((m) => MUSCLE_LABELS[m].toLowerCase());
  const helperText = helpers.length > 0 ? `, with ${joinList(helpers)}` : '';
  return main ? `${equipment} · ${main}${helperText}` : equipment;
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function joinList(items: string[]): string {
  if (items.length <= 1) return items.join('');
  return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;
}
