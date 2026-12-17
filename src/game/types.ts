/**
 * Shared data shapes for the game rules. These are plain objects so the rules
 * stay pure functions that are easy to test (no database or UI here).
 */
import type { MuscleGroup } from '@/library/muscles';

import type { HairColor, HairStyle, SkinTone } from './heroStyle';

export type { HairColor, HairStyle, SkinTone } from './heroStyle';

export type SetType = 'warmup' | 'normal' | 'drop' | 'failure';

export type Units = 'kg' | 'lb';

export type Goal = 'strength' | 'muscle' | 'fitness' | 'fatloss';
export type Experience = 'beginner' | 'intermediate' | 'advanced';
export type EquipmentProfile = 'gym' | 'home' | 'dumbbells' | 'bodyweight';
export type Sex = 'male' | 'female';
/** Daily movement outside the gym. */
export type Activity = 'sedentary' | 'light' | 'moderate' | 'active' | 'very';
export type FocusArea = 'chest' | 'back' | 'shoulders' | 'arms' | 'abs' | 'legs' | 'glutes';
export type Limitation = 'knees' | 'lowerback' | 'shoulders' | 'wrists';
export type Kit = 'kettlebell' | 'bands' | 'pullupbar' | 'jumprope';
export type Diet = 'any' | 'vegetarian' | 'vegan' | 'pescatarian' | 'halal';
export type PhotoEvery = 'week' | 'month' | 'off';
export type CoachStyle = 'calm' | 'friend' | 'hype' | 'sergeant' | 'savage';

export interface Profile {
  heroName: string;
  hair: HairStyle;
  goal: Goal;
  experience: Experience;
  daysPerWeek: number;
  sessionMinutes: number;
  equipment: EquipmentProfile;
  units: Units;
  restSeconds: number;
  createdAt: number;
  // Added in the "know your client" update. Optional, so older saves still load.
  hairColor?: HairColor;
  skin?: SkinTone;
  sex?: Sex;
  birthYear?: number;
  heightCm?: number;
  targetWeightKg?: number | null;
  activity?: Activity;
  focus?: FocusArea[];
  limits?: Limitation[];
  kit?: Kit[];
  diet?: Diet;
  mealsPerDay?: number;
  coachStyle?: CoachStyle;
  /** the coach speaks lines out loud */
  coachVoice?: boolean;
  /** the player confirmed they are 18+ (needed for the swearing coach) */
  adult?: boolean;
  photoEvery?: PhotoEvery;
  /** id of the program from the library, or 'custom' for the built-for-you plan */
  programId?: string | null;
  /** add warm-up sets before the first heavy lifts (default on) */
  autoWarmup?: boolean;
  /** local reminders for training days, streak and photos (default off until allowed) */
  reminders?: boolean;
  /** hour of day for reminders, 0–23 */
  reminderHour?: number;
}

/** One logged set. Weights are always stored in kg. */
export interface LoggedSet {
  exerciseId: string;
  type: SetType;
  weightKg: number;
  reps: number;
  rpe: number | null;
  suggestedWeightKg: number | null;
  suggestedReps: number | null;
}

/** A finished workout with all its sets, as the game rules need it. */
export interface LoggedWorkout {
  id: string;
  name: string;
  routineId: string | null;
  kind: 'normal' | 'boss';
  /** Unix ms */
  startedAt: number;
  endedAt: number;
  sets: LoggedSet[];
}

/** What the rules need to know about an exercise. */
export interface ExerciseInfo {
  id: string;
  name: string;
  primary: MuscleGroup[];
  secondary: MuscleGroup[];
  equipment: string | null;
  category: string;
  mechanic: string | null;
}

/** Per-exercise progression settings. */
export interface ProgressionSettings {
  repMin: number;
  repMax: number;
  weightStepKg: number;
}

/** A set counts as "working" (earns XP, drives progression) unless it is a warm-up. */
export function isWorkingSet(set: Pick<LoggedSet, 'type' | 'reps'>): boolean {
  return set.type !== 'warmup' && set.reps > 0;
}
