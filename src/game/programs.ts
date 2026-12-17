/**
 * The program library: ready-made training plans, like the routine library in
 * big lifting apps. Each program is a week of days; starting one turns it into
 * the player's campaign (the same missions the app already runs).
 *
 * Every exercise id must exist in the library; a test checks that.
 * Rows are [exercise id, sets, low end, high end, rest seconds]. For cardio the
 * range is minutes, for holds and stretches it is seconds (see `metricFor`).
 */
import type { PlannedDay } from './campaign';
import { weightStepFor } from './campaign';
import type { EquipmentProfile, ExerciseInfo, Experience, FocusArea, Goal, Kit, Limitation } from './types';

export type ProgramCategory =
  | 'gym'
  | 'home'
  | 'dumbbells'
  | 'bodyweight'
  | 'travel'
  | 'kettlebell'
  | 'bands'
  | 'cardio'
  | 'mobility';

export const PROGRAM_CATEGORIES: { value: ProgramCategory; label: string; detail: string }[] = [
  { value: 'gym', label: 'Gym', detail: 'Barbells, machines, cables' },
  { value: 'home', label: 'Home gym', detail: 'Barbell, rack, dumbbells, pull-up bar' },
  { value: 'dumbbells', label: 'Dumbbells only', detail: 'A pair of dumbbells and a bench or floor' },
  { value: 'bodyweight', label: 'No equipment', detail: 'Your own body weight' },
  { value: 'travel', label: 'Travel & hotel', detail: 'A hotel room, a park, 20–30 minutes' },
  { value: 'kettlebell', label: 'Kettlebell', detail: 'One or two kettlebells' },
  { value: 'bands', label: 'Bands', detail: 'Resistance bands, anywhere' },
  { value: 'cardio', label: 'Cardio', detail: 'Running, cycling, rowing, conditioning' },
  { value: 'mobility', label: 'Mobility', detail: 'Stretching and moving better' },
];

type Row = [exerciseId: string, sets: number, low: number, high: number, restSeconds: number];

export interface ProgramDay {
  name: string;
  rows: Row[];
}

export interface Program {
  id: string;
  name: string;
  category: ProgramCategory;
  /** goals this program serves best, best first */
  goals: Goal[];
  level: Experience;
  daysPerWeek: number;
  minutes: number;
  weeks: number;
  summary: string;
  /** what you need, in words */
  needs: string;
  focus?: FocusArea[];
  /** kit needed beyond the category, e.g. a pull-up bar */
  requires?: Kit[];
  days: ProgramDay[];
}

const day = (name: string, rows: Row[]): ProgramDay => ({ name, rows });

// ——— shared days ———
const PUSH: Row[] = [
  ['Barbell_Bench_Press_-_Medium_Grip', 4, 6, 8, 150],
  ['Standing_Military_Press', 3, 8, 10, 120],
  ['Incline_Dumbbell_Press', 3, 8, 12, 90],
  ['Side_Lateral_Raise', 3, 12, 15, 60],
  ['Triceps_Pushdown', 3, 10, 12, 60],
  ['Dips_-_Triceps_Version', 2, 8, 12, 90],
];
const PULL: Row[] = [
  ['Pullups', 4, 6, 10, 120],
  ['Bent_Over_Barbell_Row', 3, 8, 10, 120],
  ['Seated_Cable_Rows', 3, 10, 12, 90],
  ['Face_Pull', 3, 12, 15, 60],
  ['Barbell_Curl', 3, 8, 12, 60],
  ['Hammer_Curls', 2, 10, 12, 60],
];
const LEGS: Row[] = [
  ['Barbell_Squat', 4, 6, 8, 180],
  ['Romanian_Deadlift', 3, 8, 10, 150],
  ['Leg_Press', 3, 10, 12, 120],
  ['Lying_Leg_Curls', 3, 10, 12, 75],
  ['Standing_Calf_Raises', 4, 10, 15, 60],
  ['Hanging_Leg_Raise', 3, 10, 12, 60],
];

export const PROGRAMS: Program[] = [
  // ——— Gym ———
  {
    id: 'gym-full-body-3',
    name: 'Full Body Foundations',
    category: 'gym',
    goals: ['muscle', 'strength', 'fitness'],
    level: 'beginner',
    daysPerWeek: 3,
    minutes: 60,
    weeks: 8,
    summary: 'The best place to start: every muscle three times a week, the big lifts first, simple progress.',
    needs: 'A normal gym',
    days: [
      day('Full Body A', [
        ['Barbell_Squat', 3, 5, 8, 150],
        ['Barbell_Bench_Press_-_Medium_Grip', 3, 5, 8, 150],
        ['Seated_Cable_Rows', 3, 8, 12, 90],
        ['Romanian_Deadlift', 2, 8, 10, 120],
        ['Side_Lateral_Raise', 2, 12, 15, 60],
        ['Plank', 3, 30, 45, 45],
      ]),
      day('Full Body B', [
        ['Barbell_Deadlift', 3, 5, 5, 180],
        ['Standing_Military_Press', 3, 6, 8, 120],
        ['Wide-Grip_Lat_Pulldown', 3, 8, 12, 90],
        ['Leg_Press', 3, 10, 12, 120],
        ['Barbell_Curl', 2, 10, 12, 60],
        ['Triceps_Pushdown', 2, 10, 12, 60],
      ]),
      day('Full Body C', [
        ['Dumbbell_Lunges', 3, 8, 10, 90],
        ['Incline_Dumbbell_Press', 3, 8, 12, 90],
        ['Bent_Over_Barbell_Row', 3, 6, 10, 120],
        ['Barbell_Hip_Thrust', 3, 8, 12, 90],
        ['Face_Pull', 2, 12, 15, 60],
        ['Hanging_Leg_Raise', 3, 8, 12, 60],
      ]),
    ],
  },
  {
    id: 'gym-strength-5x5',
    name: 'Strength 5×5',
    category: 'gym',
    goals: ['strength', 'muscle'],
    level: 'beginner',
    daysPerWeek: 3,
    minutes: 50,
    weeks: 12,
    summary: 'Three big lifts per workout, five sets of five. Add a little weight every time you finish all reps.',
    needs: 'Barbell, squat rack, bench',
    days: [
      day('Workout A', [
        ['Barbell_Squat', 5, 5, 5, 180],
        ['Barbell_Bench_Press_-_Medium_Grip', 5, 5, 5, 180],
        ['Bent_Over_Barbell_Row', 5, 5, 5, 150],
      ]),
      day('Workout B', [
        ['Barbell_Squat', 5, 5, 5, 180],
        ['Standing_Military_Press', 5, 5, 5, 180],
        ['Barbell_Deadlift', 1, 5, 5, 240],
      ]),
    ],
  },
  {
    id: 'gym-upper-lower-4',
    name: 'Upper / Lower',
    category: 'gym',
    goals: ['muscle', 'strength'],
    level: 'intermediate',
    daysPerWeek: 4,
    minutes: 60,
    weeks: 10,
    summary: 'Upper body and lower body on separate days, each twice a week. A classic for steady growth.',
    needs: 'A normal gym',
    days: [
      day('Upper A', [
        ['Barbell_Bench_Press_-_Medium_Grip', 4, 5, 8, 150],
        ['Bent_Over_Barbell_Row', 4, 6, 10, 120],
        ['Standing_Military_Press', 3, 8, 10, 120],
        ['Wide-Grip_Lat_Pulldown', 3, 10, 12, 90],
        ['Barbell_Curl', 2, 10, 12, 60],
        ['Triceps_Pushdown', 2, 10, 12, 60],
      ]),
      day('Lower A', [
        ['Barbell_Squat', 4, 5, 8, 180],
        ['Romanian_Deadlift', 3, 8, 10, 150],
        ['Leg_Press', 3, 10, 12, 120],
        ['Lying_Leg_Curls', 3, 10, 12, 75],
        ['Standing_Calf_Raises', 3, 10, 15, 60],
      ]),
      day('Upper B', [
        ['Incline_Dumbbell_Press', 4, 8, 10, 120],
        ['Pullups', 4, 6, 10, 120],
        ['Seated_Cable_Rows', 3, 10, 12, 90],
        ['Side_Lateral_Raise', 3, 12, 15, 60],
        ['Hammer_Curls', 2, 10, 12, 60],
        ['Lying_Triceps_Press', 2, 10, 12, 60],
      ]),
      day('Lower B', [
        ['Barbell_Deadlift', 3, 4, 6, 180],
        ['Front_Barbell_Squat', 3, 6, 8, 150],
        ['Dumbbell_Lunges', 3, 10, 12, 90],
        ['Leg_Extensions', 3, 12, 15, 60],
        ['Hanging_Leg_Raise', 3, 10, 12, 60],
      ]),
    ],
  },
  {
    id: 'gym-ppl-3',
    name: 'Push Pull Legs · 3 days',
    category: 'gym',
    goals: ['muscle', 'strength'],
    level: 'intermediate',
    daysPerWeek: 3,
    minutes: 60,
    weeks: 10,
    summary: 'Pushing muscles, pulling muscles, legs: one day each. Easy to follow, room to recover.',
    needs: 'A normal gym',
    days: [day('Push', PUSH), day('Pull', PULL), day('Legs', LEGS)],
  },
  {
    id: 'gym-ppl-6',
    name: 'Push Pull Legs · 6 days',
    category: 'gym',
    goals: ['muscle'],
    level: 'advanced',
    daysPerWeek: 6,
    minutes: 60,
    weeks: 10,
    summary: 'Every muscle twice a week with lots of volume. For lifters who can recover from training most days.',
    needs: 'A normal gym',
    days: [
      day('Push 1', PUSH),
      day('Pull 1', PULL),
      day('Legs 1', LEGS),
      day('Push 2', [
        ['Incline_Dumbbell_Press', 4, 8, 10, 120],
        ['Dumbbell_Shoulder_Press', 3, 8, 12, 90],
        ['Cable_Crossover', 3, 12, 15, 60],
        ['Side_Lateral_Raise', 4, 12, 15, 45],
        ['Lying_Triceps_Press', 3, 10, 12, 60],
      ]),
      day('Pull 2', [
        ['Barbell_Deadlift', 3, 4, 6, 180],
        ['Wide-Grip_Lat_Pulldown', 3, 10, 12, 90],
        ['One-Arm_Dumbbell_Row', 3, 10, 12, 75],
        ['Reverse_Flyes', 3, 12, 15, 45],
        ['Preacher_Curl', 3, 10, 12, 60],
      ]),
      day('Legs 2', [
        ['Front_Barbell_Squat', 4, 6, 8, 150],
        ['Barbell_Hip_Thrust', 3, 8, 12, 90],
        ['Dumbbell_Lunges', 3, 10, 12, 90],
        ['Leg_Extensions', 3, 12, 15, 60],
        ['Seated_Calf_Raise', 4, 12, 15, 45],
      ]),
    ],
  },
  {
    id: 'gym-classic-split-5',
    name: 'Classic 5-Day Split',
    category: 'gym',
    goals: ['muscle'],
    level: 'intermediate',
    daysPerWeek: 5,
    minutes: 60,
    weeks: 8,
    summary: 'One body part a day: chest, back, shoulders, legs, arms. Many sets for each muscle.',
    needs: 'A normal gym',
    focus: ['chest', 'arms', 'shoulders'],
    days: [
      day('Chest', [
        ['Barbell_Bench_Press_-_Medium_Grip', 4, 6, 10, 150],
        ['Incline_Dumbbell_Press', 3, 8, 12, 90],
        ['Dips_-_Chest_Version', 3, 8, 12, 90],
        ['Cable_Crossover', 3, 12, 15, 60],
      ]),
      day('Back', [
        ['Barbell_Deadlift', 3, 5, 6, 180],
        ['Pullups', 3, 6, 10, 120],
        ['Bent_Over_Barbell_Row', 3, 8, 10, 120],
        ['Seated_Cable_Rows', 3, 10, 12, 75],
      ]),
      day('Shoulders', [
        ['Standing_Military_Press', 4, 6, 10, 120],
        ['Side_Lateral_Raise', 4, 12, 15, 45],
        ['Face_Pull', 3, 12, 15, 60],
        ['Dumbbell_Shrug', 3, 10, 15, 60],
      ]),
      day('Legs', LEGS),
      day('Arms', [
        ['Close-Grip_Barbell_Bench_Press', 3, 6, 10, 120],
        ['Barbell_Curl', 3, 8, 12, 60],
        ['Lying_Triceps_Press', 3, 10, 12, 60],
        ['Hammer_Curls', 3, 10, 12, 60],
        ['Triceps_Pushdown', 3, 12, 15, 45],
        ['Concentration_Curls', 2, 12, 15, 45],
      ]),
    ],
  },
  {
    id: 'gym-glutes-legs-4',
    name: 'Glutes & Legs Focus',
    category: 'gym',
    goals: ['muscle', 'fitness'],
    level: 'beginner',
    daysPerWeek: 4,
    minutes: 60,
    weeks: 10,
    summary: 'Two lower-body days built around hip thrusts and squats, two lighter upper-body days.',
    needs: 'A normal gym',
    focus: ['glutes', 'legs'],
    days: [
      day('Glutes A', [
        ['Barbell_Hip_Thrust', 4, 8, 12, 120],
        ['Barbell_Squat', 3, 6, 10, 150],
        ['Romanian_Deadlift', 3, 8, 12, 120],
        ['Dumbbell_Step_Ups', 3, 10, 12, 75],
        ['Glute_Kickback', 3, 12, 15, 45],
      ]),
      day('Upper A', [
        ['Dumbbell_Bench_Press', 3, 8, 12, 90],
        ['Wide-Grip_Lat_Pulldown', 3, 10, 12, 90],
        ['Dumbbell_Shoulder_Press', 3, 10, 12, 75],
        ['Seated_Cable_Rows', 3, 10, 12, 75],
        ['Plank', 3, 30, 45, 45],
      ]),
      day('Glutes B', [
        ['Barbell_Glute_Bridge', 4, 10, 12, 90],
        ['Leg_Press', 3, 10, 12, 120],
        ['Split_Squat_with_Dumbbells', 3, 8, 10, 90],
        ['Lying_Leg_Curls', 3, 10, 12, 60],
        ['Band_Hip_Adductions', 3, 15, 20, 45],
      ]),
      day('Upper B', [
        ['Incline_Dumbbell_Press', 3, 8, 12, 90],
        ['One-Arm_Dumbbell_Row', 3, 10, 12, 75],
        ['Side_Lateral_Raise', 3, 12, 15, 45],
        ['Triceps_Pushdown', 2, 12, 15, 45],
        ['Hanging_Leg_Raise', 3, 8, 12, 60],
      ]),
    ],
  },
  {
    id: 'gym-powerbuilding-4',
    name: 'Powerbuilding',
    category: 'gym',
    goals: ['strength', 'muscle'],
    level: 'advanced',
    daysPerWeek: 4,
    minutes: 75,
    weeks: 12,
    summary: 'One heavy main lift each day for strength, then bodybuilding work for size.',
    needs: 'Barbell, rack, bench, cables',
    days: [
      day('Squat day', [
        ['Barbell_Squat', 5, 3, 5, 210],
        ['Romanian_Deadlift', 3, 8, 10, 150],
        ['Leg_Press', 3, 10, 12, 120],
        ['Standing_Calf_Raises', 3, 10, 15, 60],
      ]),
      day('Bench day', [
        ['Barbell_Bench_Press_-_Medium_Grip', 5, 3, 5, 210],
        ['Incline_Dumbbell_Press', 3, 8, 12, 90],
        ['Seated_Cable_Rows', 3, 10, 12, 90],
        ['Triceps_Pushdown', 3, 10, 12, 60],
      ]),
      day('Deadlift day', [
        ['Barbell_Deadlift', 5, 2, 4, 240],
        ['Front_Barbell_Squat', 3, 6, 8, 150],
        ['Lying_Leg_Curls', 3, 10, 12, 75],
        ['Hanging_Leg_Raise', 3, 10, 12, 60],
      ]),
      day('Press day', [
        ['Standing_Military_Press', 5, 3, 5, 180],
        ['Pullups', 4, 6, 10, 120],
        ['Side_Lateral_Raise', 4, 12, 15, 45],
        ['Barbell_Curl', 3, 8, 12, 60],
      ]),
    ],
  },
  {
    id: 'gym-machines-3',
    name: 'Machine Starter',
    category: 'gym',
    goals: ['fitness', 'muscle', 'fatloss'],
    level: 'beginner',
    daysPerWeek: 3,
    minutes: 45,
    weeks: 6,
    summary: 'Machines only: safe, easy to learn, no spotter needed. Great for your first weeks in a gym.',
    needs: 'Gym machines and cables',
    days: [
      day('Machines A', [
        ['Leg_Press', 3, 10, 12, 90],
        ['Machine_Bench_Press', 3, 10, 12, 90],
        ['Wide-Grip_Lat_Pulldown', 3, 10, 12, 90],
        ['Lying_Leg_Curls', 2, 12, 15, 60],
        ['Machine_Shoulder_Military_Press', 2, 10, 12, 60],
        ['Cable_Crunch', 2, 12, 15, 45],
      ]),
      day('Machines B', [
        ['Leg_Extensions', 3, 12, 15, 60],
        ['Seated_Cable_Rows', 3, 10, 12, 90],
        ['Butterfly', 3, 12, 15, 60],
        ['Seated_Leg_Curl', 3, 10, 12, 60],
        ['Machine_Bicep_Curl', 2, 12, 15, 45],
        ['Machine_Triceps_Extension', 2, 12, 15, 45],
      ]),
    ],
  },
  {
    id: 'gym-fat-loss-3',
    name: 'Fat Loss Circuits',
    category: 'gym',
    goals: ['fatloss', 'fitness'],
    level: 'beginner',
    daysPerWeek: 3,
    minutes: 45,
    weeks: 8,
    summary: 'Full-body lifting with short rests, then 10 minutes of cardio. Keeps your muscle while you diet.',
    needs: 'A normal gym',
    days: [
      day('Circuit A', [
        ['Dumbbell_Squat', 3, 12, 15, 45],
        ['Dumbbell_Bench_Press', 3, 10, 15, 45],
        ['Seated_Cable_Rows', 3, 12, 15, 45],
        ['Dumbbell_Lunges', 3, 10, 12, 45],
        ['Mountain_Climbers', 3, 20, 30, 30],
        ['Rowing_Stationary', 1, 10, 12, 0],
      ]),
      day('Circuit B', [
        ['Romanian_Deadlift', 3, 10, 12, 60],
        ['Dumbbell_Shoulder_Press', 3, 10, 15, 45],
        ['Wide-Grip_Lat_Pulldown', 3, 12, 15, 45],
        ['Leg_Press', 3, 12, 15, 45],
        ['Plank', 3, 30, 45, 30],
        ['Bicycling_Stationary', 1, 10, 15, 0],
      ]),
    ],
  },
  {
    id: 'gym-minimal-2',
    name: 'Minimalist 2-Day',
    category: 'gym',
    goals: ['fitness', 'strength', 'muscle'],
    level: 'beginner',
    daysPerWeek: 2,
    minutes: 45,
    weeks: 8,
    summary: 'Busy week? Two short full-body workouts still build real strength.',
    needs: 'A normal gym',
    days: [
      day('Day 1', [
        ['Barbell_Squat', 3, 6, 8, 150],
        ['Barbell_Bench_Press_-_Medium_Grip', 3, 6, 8, 150],
        ['Wide-Grip_Lat_Pulldown', 3, 8, 12, 90],
        ['Plank', 2, 30, 45, 45],
      ]),
      day('Day 2', [
        ['Barbell_Deadlift', 3, 5, 5, 180],
        ['Standing_Military_Press', 3, 6, 8, 120],
        ['Seated_Cable_Rows', 3, 8, 12, 90],
        ['Hanging_Leg_Raise', 2, 8, 12, 60],
      ]),
    ],
  },

  // ——— Home gym ———
  {
    id: 'home-garage-3',
    name: 'Garage Gym Full Body',
    category: 'home',
    goals: ['strength', 'muscle'],
    level: 'beginner',
    daysPerWeek: 3,
    minutes: 60,
    weeks: 10,
    summary: 'Built for a rack, a barbell, dumbbells and a pull-up bar. Nothing you need a machine for.',
    needs: 'Barbell, rack, bench, dumbbells, pull-up bar',
    days: [
      day('Home A', [
        ['Barbell_Squat', 3, 5, 8, 150],
        ['Barbell_Bench_Press_-_Medium_Grip', 3, 5, 8, 150],
        ['Pullups', 3, 5, 10, 120],
        ['Hammer_Curls', 2, 10, 12, 60],
        ['Hanging_Leg_Raise', 3, 8, 12, 60],
      ]),
      day('Home B', [
        ['Barbell_Deadlift', 3, 5, 5, 180],
        ['Standing_Military_Press', 3, 6, 8, 120],
        ['Bent_Over_Barbell_Row', 3, 8, 10, 120],
        ['Dumbbell_Lunges', 3, 10, 12, 90],
        ['Dumbbell_One-Arm_Triceps_Extension', 2, 10, 12, 60],
      ]),
      day('Home C', [
        ['Front_Barbell_Squat', 3, 6, 8, 150],
        ['Incline_Dumbbell_Press', 3, 8, 12, 90],
        ['Chin-Up', 3, 5, 10, 120],
        ['Barbell_Hip_Thrust', 3, 8, 12, 90],
        ['Side_Lateral_Raise', 3, 12, 15, 45],
      ]),
    ],
  },
  {
    id: 'home-upper-lower-4',
    name: 'Home Upper / Lower',
    category: 'home',
    goals: ['muscle', 'strength'],
    level: 'intermediate',
    daysPerWeek: 4,
    minutes: 60,
    weeks: 10,
    summary: 'Upper/lower split you can run in a home gym, four days a week.',
    needs: 'Barbell, rack, bench, dumbbells, pull-up bar',
    days: [
      day('Upper A', [
        ['Barbell_Bench_Press_-_Medium_Grip', 4, 5, 8, 150],
        ['Pullups', 4, 6, 10, 120],
        ['Dumbbell_Shoulder_Press', 3, 8, 12, 90],
        ['One-Arm_Dumbbell_Row', 3, 10, 12, 75],
        ['Dumbbell_Bicep_Curl', 2, 10, 12, 60],
      ]),
      day('Lower A', [
        ['Barbell_Squat', 4, 5, 8, 180],
        ['Romanian_Deadlift', 3, 8, 10, 150],
        ['Split_Squat_with_Dumbbells', 3, 8, 10, 90],
        ['Calf_Raise_On_A_Dumbbell', 3, 12, 15, 45],
      ]),
      day('Upper B', [
        ['Standing_Military_Press', 4, 5, 8, 150],
        ['Bent_Over_Barbell_Row', 4, 6, 10, 120],
        ['Incline_Dumbbell_Press', 3, 8, 12, 90],
        ['Side_Lateral_Raise', 3, 12, 15, 45],
        ['Dumbbell_One-Arm_Triceps_Extension', 2, 10, 12, 60],
      ]),
      day('Lower B', [
        ['Barbell_Deadlift', 3, 4, 6, 180],
        ['Front_Barbell_Squat', 3, 6, 8, 150],
        ['Barbell_Hip_Thrust', 3, 8, 12, 90],
        ['Hanging_Leg_Raise', 3, 10, 12, 60],
      ]),
    ],
  },

  // ——— Dumbbells only ———
  {
    id: 'db-full-body-3',
    name: 'Dumbbell Full Body',
    category: 'dumbbells',
    goals: ['muscle', 'fitness', 'strength'],
    level: 'beginner',
    daysPerWeek: 3,
    minutes: 45,
    weeks: 8,
    summary: 'All you need is a pair of dumbbells. Three full-body workouts a week.',
    needs: 'A pair of dumbbells, a bench or the floor',
    days: [
      day('Dumbbell A', [
        ['Dumbbell_Squat', 3, 8, 12, 90],
        ['Dumbbell_Bench_Press', 3, 8, 12, 90],
        ['One-Arm_Dumbbell_Row', 3, 10, 12, 75],
        ['Stiff-Legged_Dumbbell_Deadlift', 3, 10, 12, 90],
        ['Plank', 3, 30, 45, 45],
      ]),
      day('Dumbbell B', [
        ['Split_Squat_with_Dumbbells', 3, 8, 10, 90],
        ['Dumbbell_Shoulder_Press', 3, 8, 12, 90],
        ['Bent_Over_Two-Dumbbell_Row', 3, 10, 12, 75],
        ['Dumbbell_Bicep_Curl', 2, 10, 12, 60],
        ['Dumbbell_One-Arm_Triceps_Extension', 2, 10, 12, 60],
      ]),
      day('Dumbbell C', [
        ['Dumbbell_Step_Ups', 3, 10, 12, 75],
        ['Incline_Dumbbell_Press', 3, 8, 12, 90],
        ['Reverse_Flyes', 3, 12, 15, 45],
        ['Single_Leg_Glute_Bridge', 3, 10, 12, 45],
        ['Side_Lateral_Raise', 3, 12, 15, 45],
      ]),
    ],
  },
  {
    id: 'db-ppl-3',
    name: 'Dumbbell Push Pull Legs',
    category: 'dumbbells',
    goals: ['muscle'],
    level: 'intermediate',
    daysPerWeek: 3,
    minutes: 50,
    weeks: 8,
    summary: 'A push/pull/legs split with only dumbbells. More volume per muscle than full body.',
    needs: 'Dumbbells and a bench',
    days: [
      day('DB Push', [
        ['Dumbbell_Bench_Press', 4, 8, 12, 90],
        ['Dumbbell_Shoulder_Press', 3, 8, 12, 90],
        ['Dumbbell_Flyes', 3, 12, 15, 60],
        ['Side_Lateral_Raise', 3, 12, 15, 45],
        ['Lying_Dumbbell_Tricep_Extension', 3, 10, 12, 60],
      ]),
      day('DB Pull', [
        ['One-Arm_Dumbbell_Row', 4, 8, 12, 75],
        ['Bent_Over_Two-Dumbbell_Row', 3, 10, 12, 75],
        ['Reverse_Flyes', 3, 12, 15, 45],
        ['Dumbbell_Shrug', 3, 10, 15, 60],
        ['Dumbbell_Bicep_Curl', 3, 10, 12, 60],
        ['Hammer_Curls', 2, 10, 12, 60],
      ]),
      day('DB Legs', [
        ['Dumbbell_Squat', 4, 8, 12, 90],
        ['Stiff-Legged_Dumbbell_Deadlift', 3, 10, 12, 90],
        ['Dumbbell_Lunges', 3, 10, 12, 75],
        ['Standing_Dumbbell_Calf_Raise', 3, 12, 15, 45],
        ['Russian_Twist', 3, 15, 20, 45],
      ]),
    ],
  },
  {
    id: 'db-upper-lower-4',
    name: 'Dumbbell Upper / Lower',
    category: 'dumbbells',
    goals: ['muscle', 'strength'],
    level: 'intermediate',
    daysPerWeek: 4,
    minutes: 45,
    weeks: 8,
    summary: 'Four dumbbell workouts a week: two upper, two lower.',
    needs: 'Dumbbells and a bench',
    days: [
      day('Upper A', [
        ['Dumbbell_Bench_Press', 4, 8, 10, 90],
        ['One-Arm_Dumbbell_Row', 4, 8, 12, 75],
        ['Dumbbell_Shoulder_Press', 3, 8, 12, 75],
        ['Hammer_Curls', 2, 10, 12, 60],
      ]),
      day('Lower A', [
        ['Dumbbell_Squat', 4, 8, 12, 90],
        ['Stiff-Legged_Dumbbell_Deadlift', 3, 10, 12, 90],
        ['Dumbbell_Step_Ups', 3, 10, 12, 75],
        ['Standing_Dumbbell_Calf_Raise', 3, 12, 15, 45],
      ]),
      day('Upper B', [
        ['Incline_Dumbbell_Press', 4, 8, 12, 90],
        ['Bent_Over_Two-Dumbbell_Row', 3, 10, 12, 75],
        ['Arnold_Dumbbell_Press', 3, 10, 12, 75],
        ['Tricep_Dumbbell_Kickback', 2, 12, 15, 45],
      ]),
      day('Lower B', [
        ['Split_Squat_with_Dumbbells', 4, 8, 10, 90],
        ['Single_Leg_Glute_Bridge', 3, 10, 12, 60],
        ['Plie_Dumbbell_Squat', 3, 12, 15, 60],
        ['Plank', 3, 40, 60, 45],
      ]),
    ],
  },
  {
    id: 'db-burner-3',
    name: 'Dumbbell Fat Burner',
    category: 'dumbbells',
    goals: ['fatloss', 'fitness'],
    level: 'beginner',
    daysPerWeek: 3,
    minutes: 30,
    weeks: 6,
    summary: 'Short dumbbell circuits with little rest. Gets your heart rate up while you build muscle.',
    needs: 'A pair of light-to-medium dumbbells',
    days: [
      day('Burner A', [
        ['Dumbbell_Squat', 3, 12, 15, 30],
        ['Dumbbell_Shoulder_Press', 3, 10, 12, 30],
        ['Bent_Over_Two-Dumbbell_Row', 3, 12, 15, 30],
        ['WR_Burpee', 3, 8, 12, 45],
      ]),
      day('Burner B', [
        ['Dumbbell_Rear_Lunge', 3, 10, 12, 30],
        ['Dumbbell_Bench_Press', 3, 10, 15, 30],
        ['Stiff-Legged_Dumbbell_Deadlift', 3, 12, 15, 30],
        ['Mountain_Climbers', 3, 20, 30, 45],
      ]),
    ],
  },

  // ——— No equipment ———
  {
    id: 'bw-basics-3',
    name: 'Bodyweight Basics',
    category: 'bodyweight',
    goals: ['fitness', 'fatloss', 'muscle'],
    level: 'beginner',
    daysPerWeek: 3,
    minutes: 30,
    weeks: 6,
    summary: 'No gym, no kit. Squats, push-ups and core work you can do in your living room.',
    needs: 'Nothing (a chair helps)',
    days: [
      day('Basics A', [
        ['Bodyweight_Squat', 3, 12, 20, 60],
        ['Incline_Push-Up', 3, 8, 15, 60],
        ['Butt_Lift_Bridge', 3, 12, 20, 45],
        ['Superman', 3, 20, 30, 45],
        ['Plank', 3, 20, 40, 45],
      ]),
      day('Basics B', [
        ['WR_Reverse_Lunge', 3, 10, 16, 60],
        ['Pushups', 3, 5, 12, 60],
        ['Single_Leg_Glute_Bridge', 3, 8, 12, 45],
        ['Dead_Bug', 3, 10, 16, 45],
        ['Side_Bridge', 2, 20, 30, 30],
      ]),
    ],
  },
  {
    id: 'bw-calisthenics-4',
    name: 'Calisthenics Strength',
    category: 'bodyweight',
    goals: ['strength', 'muscle'],
    level: 'intermediate',
    daysPerWeek: 4,
    minutes: 45,
    weeks: 10,
    summary: 'Pull-ups, dips, pike push-ups and split squats. Real strength with only a bar.',
    needs: 'A pull-up bar (and parallel bars or two chairs for dips)',
    requires: ['pullupbar'],
    days: [
      day('Pull & Legs', [
        ['Pullups', 4, 4, 10, 120],
        ['WR_Bulgarian_Split_Squat', 3, 8, 12, 90],
        ['Chin-Up', 3, 4, 10, 120],
        ['Single_Leg_Glute_Bridge', 3, 10, 15, 45],
        ['Hanging_Leg_Raise', 3, 8, 12, 60],
      ]),
      day('Push & Core', [
        ['Dips_-_Triceps_Version', 4, 6, 12, 120],
        ['WR_Pike_Push_Up', 3, 6, 10, 90],
        ['Push-Ups_With_Feet_Elevated', 3, 8, 15, 75],
        ['Plank', 3, 45, 60, 45],
      ]),
      day('Pull & Legs B', [
        ['Chin-Up', 4, 5, 10, 120],
        ['WR_Reverse_Lunge', 3, 12, 16, 60],
        ['Wide-Grip_Rear_Pull-Up', 3, 4, 8, 120],
        ['Natural_Glute_Ham_Raise', 3, 3, 8, 90],
      ]),
      day('Push & Core B', [
        ['Push-Up_Wide', 4, 10, 20, 75],
        ['Dips_-_Triceps_Version', 3, 8, 12, 90],
        ['Push-Ups_-_Close_Triceps_Position', 3, 8, 15, 60],
        ['Leg_Lift', 3, 10, 15, 45],
      ]),
    ],
  },
  {
    id: 'bw-hiit-3',
    name: 'No-Equipment HIIT',
    category: 'bodyweight',
    goals: ['fatloss', 'fitness'],
    level: 'beginner',
    daysPerWeek: 3,
    minutes: 25,
    weeks: 6,
    summary: 'Short, hard intervals. 25 minutes, sweaty, done. Step instead of jumping if you need to.',
    needs: 'Nothing',
    days: [
      day('HIIT A', [
        ['WR_Jumping_Jacks', 3, 30, 40, 30],
        ['WR_Burpee', 3, 8, 12, 45],
        ['Freehand_Jump_Squat', 3, 10, 15, 45],
        ['Mountain_Climbers', 3, 20, 30, 30],
        ['Plank', 3, 30, 45, 30],
      ]),
      day('HIIT B', [
        ['WR_High_Knees', 3, 30, 40, 30],
        ['Pushups', 3, 8, 15, 45],
        ['Split_Jump', 3, 10, 16, 45],
        ['Star_Jump', 3, 8, 12, 45],
        ['Russian_Twist', 3, 20, 30, 30],
      ]),
    ],
  },
  {
    id: 'bw-core-3',
    name: 'Core & Abs',
    category: 'bodyweight',
    goals: ['fitness', 'fatloss'],
    level: 'beginner',
    daysPerWeek: 3,
    minutes: 20,
    weeks: 6,
    summary: 'A strong middle helps every lift. Add it to any other program on rest days.',
    needs: 'A mat',
    focus: ['abs'],
    days: [
      day('Core A', [
        ['Crunches', 3, 15, 20, 30],
        ['Reverse_Crunch', 3, 12, 15, 30],
        ['Russian_Twist', 3, 20, 30, 30],
        ['Plank', 3, 30, 60, 30],
      ]),
      day('Core B', [
        ['Dead_Bug', 3, 10, 16, 30],
        ['Flutter_Kicks', 3, 20, 30, 30],
        ['Side_Bridge', 3, 20, 40, 30],
        ['Leg_Lift', 3, 10, 15, 30],
      ]),
    ],
  },

  // ——— Travel & hotel ———
  {
    id: 'travel-hotel-20',
    name: 'Hotel Room 20',
    category: 'travel',
    goals: ['fitness', 'fatloss', 'muscle'],
    level: 'beginner',
    daysPerWeek: 3,
    minutes: 20,
    weeks: 4,
    summary: 'Keep your streak on a trip: 20 minutes next to the bed, no kit, quiet enough for neighbours.',
    needs: 'Floor space and a chair',
    days: [
      day('Room A', [
        ['Bodyweight_Squat', 3, 15, 20, 30],
        ['Pushups', 3, 8, 15, 30],
        ['Bench_Dips', 3, 8, 12, 30],
        ['Butt_Lift_Bridge', 3, 15, 20, 30],
        ['Plank', 2, 30, 45, 30],
      ]),
      day('Room B', [
        ['WR_Reverse_Lunge', 3, 12, 16, 30],
        ['Incline_Push-Up', 3, 10, 15, 30],
        ['WR_Wall_Sit', 3, 30, 45, 30],
        ['Superman', 3, 15, 20, 30],
        ['Mountain_Climbers', 2, 20, 30, 30],
      ]),
    ],
  },
  {
    id: 'travel-park-3',
    name: 'Park Workout',
    category: 'travel',
    goals: ['fitness', 'strength'],
    level: 'intermediate',
    daysPerWeek: 3,
    minutes: 35,
    weeks: 6,
    summary: 'Use a park bench and a bar: run, push, pull, jump. Fresh air counts.',
    needs: 'A park with a bench and a bar',
    requires: ['pullupbar'],
    days: [
      day('Park A', [
        ['WR_Running_Outdoor', 1, 8, 10, 60],
        ['Pullups', 3, 4, 10, 90],
        ['Push-Ups_With_Feet_Elevated', 3, 8, 15, 60],
        ['WR_Bulgarian_Split_Squat', 3, 8, 12, 60],
        ['Hanging_Leg_Raise', 3, 8, 12, 60],
      ]),
      day('Park B', [
        ['WR_Run_Walk_Intervals', 1, 12, 15, 60],
        ['Chin-Up', 3, 4, 10, 90],
        ['Bench_Dips', 3, 10, 15, 60],
        ['Bench_Jump', 3, 6, 10, 60],
        ['Plank', 3, 30, 45, 30],
      ]),
    ],
  },

  // ——— Kettlebell ———
  {
    id: 'kb-starter-3',
    name: 'Kettlebell Starter',
    category: 'kettlebell',
    goals: ['fitness', 'fatloss', 'strength'],
    level: 'beginner',
    daysPerWeek: 3,
    minutes: 30,
    weeks: 8,
    summary: 'One kettlebell, the basic moves: swing, goblet squat, press, row.',
    needs: 'One kettlebell',
    requires: ['kettlebell'],
    days: [
      day('Bell A', [
        ['Goblet_Squat', 3, 8, 12, 75],
        ['One-Arm_Kettlebell_Swings', 4, 12, 15, 60],
        ['One-Arm_Kettlebell_Row', 3, 8, 12, 60],
        ['Kettlebell_Halo', 2, 8, 10, 45],
      ]),
      day('Bell B', [
        ['One-Arm_Kettlebell_Clean', 3, 6, 8, 75],
        ['Two-Arm_Kettlebell_Military_Press', 3, 6, 10, 75],
        ['Kettlebell_One-Legged_Deadlift', 3, 8, 10, 60],
        ['Kettlebell_Turkish_Get-Up_Squat_style', 2, 2, 3, 90],
      ]),
    ],
  },
  {
    id: 'kb-conditioning-3',
    name: 'Kettlebell Conditioning',
    category: 'kettlebell',
    goals: ['fatloss', 'fitness'],
    level: 'intermediate',
    daysPerWeek: 3,
    minutes: 25,
    weeks: 6,
    summary: 'Swings, thrusters and snatches in short rounds. Strength and cardio at the same time.',
    needs: 'One or two kettlebells',
    requires: ['kettlebell'],
    days: [
      day('Rounds A', [
        ['One-Arm_Kettlebell_Swings', 5, 15, 20, 30],
        ['Kettlebell_Thruster', 4, 8, 10, 45],
        ['Alternating_Renegade_Row', 3, 8, 10, 45],
        ['Kettlebell_Figure_8', 3, 10, 12, 30],
      ]),
      day('Rounds B', [
        ['One-Arm_Kettlebell_Snatch', 4, 6, 8, 45],
        ['Front_Squats_With_Two_Kettlebells', 3, 8, 10, 60],
        ['Kettlebell_Sumo_High_Pull', 3, 10, 12, 45],
        ['Kettlebell_Pass_Between_The_Legs', 3, 10, 12, 30],
      ]),
    ],
  },

  // ——— Bands ———
  {
    id: 'bands-anywhere-3',
    name: 'Resistance Bands Anywhere',
    category: 'bands',
    goals: ['fitness', 'muscle'],
    level: 'beginner',
    daysPerWeek: 3,
    minutes: 30,
    weeks: 6,
    summary: 'A set of bands weighs less than a bottle of water. Full-body training at home or on the road.',
    needs: 'Resistance bands',
    requires: ['bands'],
    days: [
      day('Bands A', [
        ['Squats_-_With_Bands', 3, 12, 15, 60],
        ['Pushups', 3, 8, 15, 60],
        ['Band_Pull_Apart', 3, 15, 20, 45],
        ['Shoulder_Press_-_With_Bands', 3, 10, 15, 60],
        ['Band_Skull_Crusher', 2, 12, 15, 45],
      ]),
      day('Bands B', [
        ['Band_Good_Morning', 3, 12, 15, 60],
        ['Monster_Walk', 3, 12, 16, 45],
        ['Upright_Row_-_With_Bands', 3, 12, 15, 45],
        ['Lateral_Raise_-_With_Bands', 3, 12, 15, 45],
        ['Calf_Raises_-_With_Bands', 3, 15, 20, 30],
      ]),
    ],
  },

  // ——— Cardio ———
  {
    id: 'cardio-zero-to-5k',
    name: 'Zero to 5K',
    category: 'cardio',
    goals: ['fitness', 'fatloss'],
    level: 'beginner',
    daysPerWeek: 3,
    minutes: 30,
    weeks: 8,
    summary: 'From the couch to running 5 km in 8 weeks with run/walk intervals. Read the steps in the exercise.',
    needs: 'Running shoes',
    days: [
      day('Run 1', [
        ['WR_Brisk_Walk', 1, 5, 5, 0],
        ['WR_Run_Walk_Intervals', 1, 20, 25, 0],
        ['WR_Brisk_Walk', 1, 5, 5, 0],
      ]),
      day('Run 2', [
        ['WR_Brisk_Walk', 1, 5, 5, 0],
        ['WR_Run_Walk_Intervals', 1, 20, 25, 0],
        ['Hamstring_Stretch', 1, 30, 45, 0],
      ]),
      day('Run 3', [
        ['WR_Brisk_Walk', 1, 5, 5, 0],
        ['WR_Run_Walk_Intervals', 1, 20, 30, 0],
        ['Calf_Stretch_Hands_Against_Wall', 1, 30, 45, 0],
      ]),
    ],
  },
  {
    id: 'cardio-engine-3',
    name: 'Cardio Engine',
    category: 'cardio',
    goals: ['fitness', 'fatloss'],
    level: 'beginner',
    daysPerWeek: 3,
    minutes: 40,
    weeks: 8,
    summary: 'Steady cardio on gym machines for a stronger heart. Add a minute each week.',
    needs: 'Rower, bike, treadmill or elliptical',
    days: [
      day('Row', [['Rowing_Stationary', 1, 20, 30, 0]]),
      day('Bike', [['Bicycling_Stationary', 1, 30, 40, 0]]),
      day('Incline walk', [['Walking_Treadmill', 1, 30, 45, 0], ['Stairmaster', 1, 5, 10, 0]]),
    ],
  },
  {
    id: 'cardio-jump-rope-3',
    name: 'Jump Rope Burner',
    category: 'cardio',
    goals: ['fatloss', 'fitness'],
    level: 'intermediate',
    daysPerWeek: 3,
    minutes: 20,
    weeks: 6,
    summary: 'Rounds of skipping mixed with bodyweight moves. Huge calorie burn in 20 minutes.',
    needs: 'A jump rope',
    requires: ['jumprope'],
    days: [
      day('Rope rounds', [
        ['Rope_Jumping', 5, 1, 2, 45],
        ['WR_Burpee', 3, 8, 10, 45],
        ['Mountain_Climbers', 3, 20, 30, 30],
        ['Plank', 2, 30, 45, 30],
      ]),
    ],
  },
  {
    id: 'cardio-walk-5',
    name: 'Daily Walk Builder',
    category: 'cardio',
    goals: ['fitness', 'fatloss'],
    level: 'beginner',
    daysPerWeek: 5,
    minutes: 30,
    weeks: 6,
    summary: 'The gentlest start: a brisk walk five days a week, a little longer each week.',
    needs: 'Comfortable shoes',
    days: [1, 2, 3, 4, 5].map((n) => day(`Walk ${n}`, [['WR_Brisk_Walk', 1, 20, 40, 0]])),
  },

  // ——— Mobility ———
  {
    id: 'mobility-daily-3',
    name: 'Mobility & Stretching',
    category: 'mobility',
    goals: ['fitness'],
    level: 'beginner',
    daysPerWeek: 3,
    minutes: 15,
    weeks: 4,
    summary: 'Hips, back and shoulders that move freely. Hold each stretch, breathe slowly, never force it.',
    needs: 'A mat',
    days: [
      day('Lower body flow', [
        ['Kneeling_Hip_Flexor', 2, 30, 45, 15],
        ['Hamstring_Stretch', 2, 30, 45, 15],
        ['Lying_Glute', 2, 30, 45, 15],
        ['Calf_Stretch_Hands_Against_Wall', 2, 30, 45, 15],
        ['Childs_Pose', 2, 30, 60, 15],
      ]),
      day('Upper body flow', [
        ['Cat_Stretch', 2, 30, 45, 15],
        ['Upper_Back_Stretch', 2, 30, 45, 15],
        ['Shoulder_Stretch', 2, 30, 45, 15],
        ['Triceps_Stretch', 2, 30, 45, 15],
        ['Spinal_Stretch', 2, 30, 45, 15],
      ]),
    ],
  },
  {
    id: 'mobility-desk-3',
    name: 'Desk Worker Reset',
    category: 'mobility',
    goals: ['fitness'],
    level: 'beginner',
    daysPerWeek: 3,
    minutes: 15,
    weeks: 4,
    summary: 'For long days at a desk: neck, upper back, hips. Good on rest days too.',
    needs: 'A chair and a wall',
    days: [
      day('Reset', [
        ['Chin_To_Chest_Stretch', 2, 20, 30, 10],
        ['Shoulder_Circles', 2, 20, 30, 10],
        ['Upper_Back_Stretch', 2, 30, 45, 10],
        ['Standing_Hip_Flexors', 2, 30, 45, 10],
        ['Cat_Stretch', 2, 30, 45, 10],
        ['Superman', 2, 20, 30, 10],
      ]),
    ],
  },
];

export function programById(id: string | null | undefined): Program | undefined {
  return PROGRAMS.find((p) => p.id === id);
}

// ——— Swaps for sore joints ———

/** Exercise → safer stand-in for each limitation. `null` = leave it out. */
const SWAPS: Record<Limitation, Record<string, string | null>> = {
  knees: {
    Barbell_Squat: 'Barbell_Hip_Thrust',
    Front_Barbell_Squat: 'Barbell_Glute_Bridge',
    Dumbbell_Squat: 'Stiff-Legged_Dumbbell_Deadlift',
    Dumbbell_Lunges: 'Single_Leg_Glute_Bridge',
    Dumbbell_Rear_Lunge: 'Single_Leg_Glute_Bridge',
    Split_Squat_with_Dumbbells: 'Single_Leg_Glute_Bridge',
    WR_Reverse_Lunge: 'Butt_Lift_Bridge',
    WR_Bulgarian_Split_Squat: 'Single_Leg_Glute_Bridge',
    Bodyweight_Walking_Lunge: 'Butt_Lift_Bridge',
    Leg_Extensions: 'Lying_Leg_Curls',
    Freehand_Jump_Squat: 'Butt_Lift_Bridge',
    Split_Jump: 'Dead_Bug',
    Star_Jump: 'Plank',
    Bench_Jump: null,
    WR_Burpee: 'Mountain_Climbers',
    WR_High_Knees: 'Dead_Bug',
    WR_Jumping_Jacks: 'Dead_Bug',
    Rope_Jumping: 'Bicycling_Stationary',
    WR_Running_Outdoor: 'WR_Brisk_Walk',
    WR_Run_Walk_Intervals: 'WR_Brisk_Walk',
    WR_Wall_Sit: 'Butt_Lift_Bridge',
  },
  lowerback: {
    Barbell_Deadlift: 'Barbell_Hip_Thrust',
    Romanian_Deadlift: 'Lying_Leg_Curls',
    'Stiff-Legged_Dumbbell_Deadlift': 'Single_Leg_Glute_Bridge',
    Bent_Over_Barbell_Row: 'Seated_Cable_Rows',
    'Bent_Over_Two-Dumbbell_Row': 'One-Arm_Dumbbell_Row',
    Standing_Military_Press: 'Dumbbell_Shoulder_Press',
    Good_Morning: 'Butt_Lift_Bridge',
    Band_Good_Morning: 'Hip_Lift_with_Band',
    'One-Arm_Kettlebell_Swings': 'Butt_Lift_Bridge',
    'Kettlebell_One-Legged_Deadlift': 'Single_Leg_Glute_Bridge',
    Superman: 'Dead_Bug',
    Russian_Twist: 'Dead_Bug',
  },
  shoulders: {
    Standing_Military_Press: 'Side_Lateral_Raise',
    Dumbbell_Shoulder_Press: 'Side_Lateral_Raise',
    Arnold_Dumbbell_Press: 'Side_Lateral_Raise',
    'Two-Arm_Kettlebell_Military_Press': 'Side_Lateral_Raise',
    'Shoulder_Press_-_With_Bands': 'Lateral_Raise_-_With_Bands',
    WR_Pike_Push_Up: 'Reverse_Flyes',
    'Dips_-_Triceps_Version': 'Push-Ups_-_Close_Triceps_Position',
    'Dips_-_Chest_Version': 'Dumbbell_Bench_Press_with_Neutral_Grip',
    Bench_Dips: 'Push-Ups_-_Close_Triceps_Position',
    'Barbell_Bench_Press_-_Medium_Grip': 'Dumbbell_Bench_Press_with_Neutral_Grip',
    'Upright_Row_-_With_Bands': 'Band_Pull_Apart',
    'Kettlebell_Turkish_Get-Up_Squat_style': 'Kettlebell_Halo',
  },
  wrists: {
    Pushups: 'Machine_Bench_Press',
    Barbell_Curl: 'Hammer_Curls',
    Mountain_Climbers: 'Dead_Bug',
    WR_Burpee: 'Bodyweight_Squat',
    Front_Barbell_Squat: 'Goblet_Squat',
    Bench_Dips: 'Triceps_Pushdown',
    WR_Pike_Push_Up: 'Side_Lateral_Raise',
    Alternating_Renegade_Row: 'One-Arm_Kettlebell_Row',
  },
};

/** The swap list, for tests and the program screen. */
export function swapFor(exerciseId: string, limits: Limitation[]): string | null | undefined {
  for (const limit of limits) {
    const table = SWAPS[limit];
    if (exerciseId in table) return table[exerciseId];
  }
  return undefined;
}

export const SWAP_TABLE = SWAPS;

/** How many exercises of a program get swapped for the player's limitations. */
export function countSwaps(program: Program, limits: Limitation[]): number {
  let n = 0;
  for (const d of program.days) for (const [id] of d.rows) if (swapFor(id, limits) !== undefined) n += 1;
  return n;
}

/** Turns a program into campaign days, with swaps for sore joints applied. */
export function programToDays(
  program: Program,
  lookup: (id: string) => ExerciseInfo | undefined,
  limits: Limitation[] = [],
): PlannedDay[] {
  return program.days.map((d) => {
    const used = new Set<string>();
    const exercises = [];
    for (const [rawId, sets, low, high, rest] of d.rows) {
      const swapped = swapFor(rawId, limits);
      const id = swapped === undefined ? rawId : swapped;
      if (!id || used.has(id)) continue;
      const info = lookup(id);
      if (!info) continue;
      used.add(id);
      exercises.push({ exerciseId: id, sets, repMin: low, repMax: high, restSeconds: rest, weightStepKg: weightStepFor(info) });
    }
    return { name: d.name, exercises };
  });
}

// ——— Recommendations ———

export interface RecommendInput {
  goal: Goal;
  experience: Experience;
  daysPerWeek: number;
  sessionMinutes: number;
  equipment: EquipmentProfile;
  kit?: Kit[];
  focus?: FocusArea[];
}

/** How well a category fits where the player trains: 0 = not possible. */
const CATEGORY_FIT: Record<EquipmentProfile, Partial<Record<ProgramCategory, number>>> = {
  gym: { gym: 4, home: 2, dumbbells: 1.5, bodyweight: 1, travel: 0.5, kettlebell: 1, bands: 0.5, cardio: 2, mobility: 1 },
  home: { home: 4, dumbbells: 2.5, bodyweight: 2, travel: 1, kettlebell: 1.5, bands: 1.5, cardio: 1, mobility: 1 },
  dumbbells: { dumbbells: 4, bodyweight: 2, travel: 1.5, kettlebell: 1.5, bands: 1.5, cardio: 1, mobility: 1 },
  bodyweight: { bodyweight: 4, travel: 3, bands: 2, kettlebell: 1.5, cardio: 2, mobility: 1 },
};

const NEEDS_KIT: Partial<Record<ProgramCategory, Kit>> = { kettlebell: 'kettlebell', bands: 'bands' };
const LEVEL_RANK: Record<Experience, number> = { beginner: 0, intermediate: 1, advanced: 2 };

export function scoreProgram(program: Program, input: RecommendInput): number {
  const kit = new Set(input.kit ?? []);
  // A gym or home gym has a pull-up bar.
  if (input.equipment === 'gym' || input.equipment === 'home') kit.add('pullupbar');
  const categoryKit = NEEDS_KIT[program.category];
  if (categoryKit && !kit.has(categoryKit) && input.equipment !== 'gym') return 0;
  if ((program.requires ?? []).some((k) => !kit.has(k))) return 0;
  const fit = CATEGORY_FIT[input.equipment][program.category] ?? 0;
  if (fit === 0) return 0;

  let score = fit;
  const goalIndex = program.goals.indexOf(input.goal);
  score += goalIndex === 0 ? 3 : goalIndex > 0 ? 1.5 : -2;
  score -= Math.abs(program.daysPerWeek - input.daysPerWeek) * 0.8;
  score -= (Math.abs(program.minutes - input.sessionMinutes) / 15) * 0.5;
  const levelGap = LEVEL_RANK[program.level] - LEVEL_RANK[input.experience];
  if (levelGap > 0) score -= levelGap * 2;
  if (levelGap < -1) score -= 1;
  for (const f of input.focus ?? []) if (program.focus?.includes(f)) score += 1;
  return Math.max(0.01, score);
}

/** Programs that fit the player, best first. */
export function recommendPrograms(input: RecommendInput, limit = 5): Program[] {
  return PROGRAMS.map((p) => ({ p, s: scoreProgram(p, input) }))
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s)
    .slice(0, limit)
    .map((x) => x.p);
}

/** Applies joint-friendly swaps to any campaign days (also the built-for-you plan). */
export function swapPlannedDays(days: PlannedDay[], lookup: (id: string) => ExerciseInfo | undefined, limits: Limitation[]): PlannedDay[] {
  if (limits.length === 0) return days;
  return days.map((d) => {
    const used = new Set<string>();
    const exercises = [];
    for (const e of d.exercises) {
      const swapped = swapFor(e.exerciseId, limits);
      const id = swapped === undefined ? e.exerciseId : swapped;
      if (!id || used.has(id)) continue;
      const info = lookup(id);
      if (!info) continue;
      used.add(id);
      exercises.push({ ...e, exerciseId: id, weightStepKg: weightStepFor(info) });
    }
    return { name: d.name, exercises };
  });
}
