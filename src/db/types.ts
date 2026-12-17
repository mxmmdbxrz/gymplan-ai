/** Shapes the screens work with. Weights are always kilograms. */
import type { MealSlot } from '@/game/mealPlan';
import type { Suggestion } from '@/game/progression';
import type { ProgressionSettings, SetType } from '@/game/types';

export interface RoutineExercise {
  id: string;
  exerciseId: string;
  position: number;
  targetSets: number;
  repMin: number;
  repMax: number;
  restSeconds: number;
  weightStepKg: number;
}

export interface Routine {
  id: string;
  name: string;
  position: number;
  isCampaign: boolean;
  exercises: RoutineExercise[];
}

export interface WorkoutSummary {
  id: string;
  name: string;
  routineId: string | null;
  kind: 'normal' | 'boss';
  startedAt: number;
  endedAt: number;
  setCount: number;
  exerciseCount: number;
  volumeKg: number;
}

export interface WorkoutDetailSet {
  exerciseId: string;
  exercisePosition: number;
  type: SetType;
  weightKg: number;
  reps: number;
  rpe: number | null;
  suggestedWeightKg: number | null;
  suggestedReps: number | null;
}

export interface WorkoutDetail extends WorkoutSummary {
  notes: string;
  sets: WorkoutDetailSet[];
}

/** A set while a mission is in progress (values can still be empty). */
export interface DraftSet {
  key: string;
  type: SetType;
  weightKg: number | null;
  reps: number | null;
  rpe: number | null;
  done: boolean;
  suggestedWeightKg: number | null;
  suggestedReps: number | null;
}

export interface DraftExercise {
  key: string;
  exerciseId: string;
  restSeconds: number;
  settings: ProgressionSettings;
  suggestion: Suggestion;
  /** last session's working sets, shown in the LAST column */
  lastSets: { weightKg: number; reps: number }[];
  sets: DraftSet[];
}

export interface WorkoutDraft {
  id: string;
  name: string;
  routineId: string | null;
  /** always 'normal' for new workouts; 'boss' only on old max-attempt workouts */
  kind: 'normal' | 'boss';
  startedAt: number;
  notes: string;
  exercises: DraftExercise[];
}

export interface BodyWeightEntry {
  id: string;
  measuredAt: number;
  weightKg: number;
}

export interface ExerciseOverride {
  repMin: number;
  repMax: number;
  weightStepKg: number;
  restSeconds: number;
}

/** One line in the food diary. */
export interface FoodLogEntry {
  id: string;
  /** "YYYY-MM-DD", local time */
  day: string;
  meal: MealSlot;
  /** null for quick-added calories */
  foodId: string | null;
  name: string;
  grams: number;
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  createdAt: number;
}

export type NewFoodLogEntry = Omit<FoodLogEntry, 'id' | 'createdAt'>;

export type PhotoPose = 'front' | 'side' | 'back';

/** A progress photo. The image file stays on the phone only. */
export interface ProgressPhoto {
  id: string;
  takenAt: number;
  pose: PhotoPose;
  /** file uri on this phone */
  uri: string;
  weightKg: number | null;
}
