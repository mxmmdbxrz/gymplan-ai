/**
 * Campaign builder: turns the questionnaire into a weekly set of missions.
 *
 * This is the offline, rule-based version. The spec's AI program builder
 * (Claude via a server function) can later replace `buildCampaign` with the
 * same output shape; everything else stays the same.
 */
import type { EquipmentProfile, ExerciseInfo, Experience, Goal, ProgressionSettings } from './types';

export type Pattern =
  | 'squat'
  | 'deadlift'
  | 'rdl'
  | 'lunge'
  | 'glute'
  | 'hpush'
  | 'ipush'
  | 'vpush'
  | 'hpull'
  | 'vpull'
  | 'chestfly'
  | 'lateral'
  | 'reardelt'
  | 'biceps'
  | 'biceps2'
  | 'triceps'
  | 'legcurl'
  | 'legext'
  | 'calves'
  | 'core';

const COMPOUND: Set<Pattern> = new Set(['squat', 'deadlift', 'rdl', 'lunge', 'glute', 'hpush', 'ipush', 'vpush', 'hpull', 'vpull']);

/** Exercise ids per movement pattern and equipment. A test checks every id exists in the library. */
export const CANDIDATES: Record<Pattern, Record<EquipmentProfile, string[]>> = {
  squat: { gym: ['Barbell_Squat'], home: ['Barbell_Squat'], dumbbells: ['Dumbbell_Squat'], bodyweight: ['Bodyweight_Squat'] },
  deadlift: { gym: ['Barbell_Deadlift'], home: ['Barbell_Deadlift'], dumbbells: ['Stiff-Legged_Dumbbell_Deadlift'], bodyweight: ['Butt_Lift_Bridge'] },
  rdl: { gym: ['Romanian_Deadlift'], home: ['Romanian_Deadlift'], dumbbells: ['Stiff-Legged_Dumbbell_Deadlift'], bodyweight: ['Butt_Lift_Bridge'] },
  lunge: { gym: ['Dumbbell_Lunges'], home: ['Dumbbell_Lunges'], dumbbells: ['Split_Squat_with_Dumbbells'], bodyweight: ['Bodyweight_Walking_Lunge'] },
  glute: { gym: ['Barbell_Hip_Thrust'], home: ['Barbell_Hip_Thrust'], dumbbells: ['Butt_Lift_Bridge'], bodyweight: ['Butt_Lift_Bridge'] },
  hpush: { gym: ['Barbell_Bench_Press_-_Medium_Grip'], home: ['Barbell_Bench_Press_-_Medium_Grip'], dumbbells: ['Dumbbell_Bench_Press'], bodyweight: ['Pushups'] },
  ipush: { gym: ['Incline_Dumbbell_Press'], home: ['Incline_Dumbbell_Press'], dumbbells: ['Incline_Dumbbell_Press'], bodyweight: ['Push-Ups_With_Feet_Elevated'] },
  vpush: { gym: ['Standing_Military_Press'], home: ['Standing_Military_Press'], dumbbells: ['Dumbbell_Shoulder_Press'], bodyweight: ['Decline_Push-Up'] },
  hpull: { gym: ['Seated_Cable_Rows'], home: ['Bent_Over_Barbell_Row'], dumbbells: ['One-Arm_Dumbbell_Row'], bodyweight: ['Inverted_Row'] },
  vpull: { gym: ['Wide-Grip_Lat_Pulldown'], home: ['Pullups'], dumbbells: ['Bent_Over_Two-Dumbbell_Row'], bodyweight: ['Pullups'] },
  chestfly: { gym: ['Cable_Crossover'], home: ['Dumbbell_Flyes'], dumbbells: ['Dumbbell_Flyes'], bodyweight: [] },
  lateral: { gym: ['Side_Lateral_Raise'], home: ['Side_Lateral_Raise'], dumbbells: ['Side_Lateral_Raise'], bodyweight: [] },
  reardelt: { gym: ['Face_Pull'], home: ['Reverse_Flyes'], dumbbells: ['Reverse_Flyes'], bodyweight: [] },
  biceps: { gym: ['Barbell_Curl'], home: ['Barbell_Curl'], dumbbells: ['Dumbbell_Bicep_Curl'], bodyweight: ['Chin-Up'] },
  biceps2: { gym: ['Hammer_Curls'], home: ['Hammer_Curls'], dumbbells: ['Hammer_Curls'], bodyweight: [] },
  triceps: {
    gym: ['Triceps_Pushdown'],
    home: ['Dumbbell_One-Arm_Triceps_Extension'],
    dumbbells: ['Dumbbell_One-Arm_Triceps_Extension'],
    bodyweight: ['Bench_Dips'],
  },
  legcurl: { gym: ['Lying_Leg_Curls'], home: [], dumbbells: [], bodyweight: [] },
  legext: { gym: ['Leg_Extensions'], home: [], dumbbells: [], bodyweight: [] },
  calves: { gym: ['Standing_Calf_Raises'], home: ['Calf_Raise_On_A_Dumbbell'], dumbbells: ['Calf_Raise_On_A_Dumbbell'], bodyweight: [] },
  core: { gym: ['Hanging_Leg_Raise'], home: ['Hanging_Leg_Raise'], dumbbells: ['Crunches'], bodyweight: ['Crunches'] },
};

interface DayTemplate {
  name: string;
  patterns: Pattern[];
}

const DAYS = {
  fullA: { name: 'Full Body A', patterns: ['squat', 'hpush', 'hpull', 'rdl', 'lateral', 'biceps', 'triceps', 'core'] },
  fullB: { name: 'Full Body B', patterns: ['deadlift', 'vpush', 'vpull', 'lunge', 'chestfly', 'triceps', 'calves', 'core'] },
  fullC: { name: 'Full Body C', patterns: ['lunge', 'ipush', 'hpull', 'glute', 'reardelt', 'biceps2', 'calves', 'core'] },
  upperA: { name: 'Upper A', patterns: ['hpush', 'hpull', 'vpush', 'vpull', 'lateral', 'biceps', 'triceps', 'core'] },
  lowerA: { name: 'Lower A', patterns: ['squat', 'rdl', 'lunge', 'legcurl', 'legext', 'calves', 'core'] },
  upperB: { name: 'Upper B', patterns: ['ipush', 'vpull', 'vpush', 'hpull', 'chestfly', 'reardelt', 'biceps2', 'triceps'] },
  lowerB: { name: 'Lower B', patterns: ['deadlift', 'lunge', 'glute', 'legext', 'legcurl', 'calves', 'core'] },
  push: { name: 'Push Day', patterns: ['hpush', 'vpush', 'ipush', 'lateral', 'chestfly', 'triceps'] },
  pull: { name: 'Pull Day', patterns: ['vpull', 'hpull', 'reardelt', 'biceps', 'biceps2', 'core'] },
  legs: { name: 'Leg Day', patterns: ['squat', 'rdl', 'lunge', 'legext', 'legcurl', 'calves', 'glute'] },
  pushB: { name: 'Push Day B', patterns: ['ipush', 'hpush', 'vpush', 'lateral', 'triceps', 'chestfly'] },
  pullB: { name: 'Pull Day B', patterns: ['hpull', 'vpull', 'reardelt', 'biceps2', 'biceps', 'core'] },
  legsB: { name: 'Leg Day B', patterns: ['deadlift', 'squat', 'glute', 'lunge', 'legcurl', 'calves'] },
} satisfies Record<string, { name: string; patterns: Pattern[] }>;

function splitFor(daysPerWeek: number, experience: Experience): DayTemplate[] {
  const days = Math.min(6, Math.max(2, Math.round(daysPerWeek)));
  switch (days) {
    case 2:
      return [DAYS.fullA, DAYS.fullB];
    case 3:
      return experience === 'beginner' ? [DAYS.fullA, DAYS.fullB, DAYS.fullC] : [DAYS.push, DAYS.pull, DAYS.legs];
    case 4:
      return [DAYS.upperA, DAYS.lowerA, DAYS.upperB, DAYS.lowerB];
    case 5:
      return [DAYS.push, DAYS.pull, DAYS.legs, DAYS.upperA, DAYS.lowerA];
    default:
      return [DAYS.push, DAYS.pull, DAYS.legs, DAYS.pushB, DAYS.pullB, DAYS.legsB];
  }
}

export function exercisesPerSession(minutes: number): number {
  if (minutes <= 30) return 4;
  if (minutes <= 45) return 5;
  if (minutes <= 60) return 6;
  return 7;
}

interface Dose {
  sets: number;
  repMin: number;
  repMax: number;
  restSeconds: number;
}

/** Sets, reps and rest per goal (spec: rep ranges per goal). */
export function doseFor(goal: Goal, experience: Experience, compound: boolean): Dose {
  const extraSet = experience === 'beginner' ? 0 : 1;
  switch (goal) {
    case 'strength':
      return compound
        ? { sets: 3 + extraSet + (experience === 'advanced' ? 1 : 0), repMin: 4, repMax: 6, restSeconds: 180 }
        : { sets: 3, repMin: 8, repMax: 12, restSeconds: 90 };
    case 'muscle':
      return compound
        ? { sets: 3 + extraSet, repMin: 6, repMax: 10, restSeconds: 120 }
        : { sets: 3, repMin: 10, repMax: 15, restSeconds: 75 };
    case 'fitness':
      return compound
        ? { sets: 3, repMin: 8, repMax: 12, restSeconds: 90 }
        : { sets: 2 + extraSet, repMin: 12, repMax: 15, restSeconds: 60 };
    case 'fatloss':
      return compound
        ? { sets: 3, repMin: 10, repMax: 15, restSeconds: 60 }
        : { sets: 3, repMin: 12, repMax: 20, restSeconds: 45 };
  }
}

const LOWER_BODY = new Set(['quads', 'hamstrings', 'glutes', 'calves']);

/** Weight step: 5 kg for lower-body lifts, 2 kg for dumbbells, 2.5 kg otherwise. */
export function weightStepFor(exercise: Pick<ExerciseInfo, 'primary' | 'equipment'>): number {
  if (exercise.equipment === 'dumbbell') return 2;
  if (exercise.primary.some((m) => LOWER_BODY.has(m))) return 5;
  return 2.5;
}

/** Progression settings for an exercise done outside the campaign. */
export function defaultProgression(exercise: Pick<ExerciseInfo, 'primary' | 'equipment' | 'mechanic'>): ProgressionSettings {
  const compound = exercise.mechanic === 'compound';
  return {
    repMin: compound ? 6 : 10,
    repMax: compound ? 10 : 15,
    weightStepKg: weightStepFor(exercise),
  };
}

export interface PlannedExercise {
  exerciseId: string;
  sets: number;
  repMin: number;
  repMax: number;
  restSeconds: number;
  weightStepKg: number;
}

export interface PlannedDay {
  name: string;
  exercises: PlannedExercise[];
}

export interface CampaignInput {
  goal: Goal;
  experience: Experience;
  daysPerWeek: number;
  sessionMinutes: number;
  equipment: EquipmentProfile;
}

export function buildCampaign(input: CampaignInput, lookup: (id: string) => ExerciseInfo | undefined): PlannedDay[] {
  const perSession = exercisesPerSession(input.sessionMinutes);
  return splitFor(input.daysPerWeek, input.experience).map((day) => {
    const exercises: PlannedExercise[] = [];
    const used = new Set<string>();
    for (const pattern of day.patterns) {
      if (exercises.length >= perSession) break;
      const id = CANDIDATES[pattern][input.equipment].find((c) => !used.has(c) && lookup(c));
      if (!id) continue;
      const info = lookup(id)!;
      used.add(id);
      const dose = doseFor(input.goal, input.experience, COMPOUND.has(pattern));
      const bodyweight = info.equipment === 'body only';
      exercises.push({
        exerciseId: id,
        sets: dose.sets,
        repMin: bodyweight ? Math.max(dose.repMin, 8) : dose.repMin,
        repMax: bodyweight ? Math.max(dose.repMax, 15) : dose.repMax,
        restSeconds: dose.restSeconds,
        weightStepKg: weightStepFor(info),
      });
    }
    return { name: day.name, exercises };
  });
}

const CHAPTER_NAMES = [
  'The First Step',
  'The Iron Road',
  'Trial of the Bar',
  'The Long Climb',
  'Storm of Plates',
  'Rise of the Squire',
  'The Steel Path',
  'Mountain of Reps',
  'The Knight’s Oath',
  'Forge of Champions',
];

/** Chapter name for a 1-based chapter number. */
export function chapterName(chapter: number): string {
  const index = Math.max(0, chapter - 1);
  if (index < CHAPTER_NAMES.length) return CHAPTER_NAMES[index];
  return `Legend Run ${index - CHAPTER_NAMES.length + 1}`;
}
