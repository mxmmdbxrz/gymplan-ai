import { describe, expect, it } from '@jest/globals';

import { BUILT_IN_EXERCISES, builtInExercise } from '@/library/exercises';

import { ANIMATIONS, kneeFor } from './movementPoses';
import { movementOf } from './movements';
import { adjustAfterFeel, startingWeight, withStartingGuess } from './startingWeights';

const man = { sex: 'male' as const, bodyWeightKg: 80, experience: 'beginner' as const };
const woman = { sex: 'female' as const, bodyWeightKg: 60, experience: 'beginner' as const };

describe('movement patterns', () => {
  it('sorts common exercises correctly', () => {
    const cases: [string, string][] = [
      ['Barbell_Squat', 'squat'],
      ['Barbell_Deadlift', 'deadlift'],
      ['Romanian_Deadlift', 'hinge'],
      ['Barbell_Bench_Press_-_Medium_Grip', 'bench'],
      ['Standing_Military_Press', 'ohp'],
      ['Bent_Over_Barbell_Row', 'row'],
      ['Pullups', 'pullup'],
      ['Wide-Grip_Lat_Pulldown', 'pulldown'],
      ['Dumbbell_Bicep_Curl', 'curl'],
      ['Triceps_Pushdown', 'triceps'],
      ['Side_Lateral_Raise', 'lateral'],
      ['Crunches', 'crunch'],
      ['Hanging_Leg_Raise', 'legraise'],
      ['Plank', 'plank'],
      ['Side_Bridge', 'plank'],
      ['Pushups', 'pushup'],
      ['Dips_-_Triceps_Version', 'dip'],
      ['Running_Treadmill', 'run'],
      ['Rowing_Stationary', 'rower'],
      ['WR_Burpee', 'burpee'],
      ['Lying_Leg_Curls', 'legcurl'],
      ['Barbell_Hip_Thrust', 'bridge'],
      ['Dumbbell_Lunges', 'lunge'],
    ];
    for (const [id, movement] of cases) {
      const e = builtInExercise(id);
      expect(e).toBeDefined();
      expect(`${id}: ${movementOf(e!)}`).toBe(`${id}: ${movement}`);
    }
  });

  it('gives every exercise an animation with valid poses', () => {
    for (const e of BUILT_IN_EXERCISES) expect(ANIMATIONS[movementOf(e)]).toBeDefined();
    for (const anim of Object.values(ANIMATIONS)) {
      expect(anim.frames.length).toBeGreaterThanOrEqual(2);
      for (const f of anim.frames) for (const p of Object.values(f)) expect(p.every(Number.isFinite)).toBe(true);
    }
  });

  it('bends the knee forward for pedalling', () => {
    const knee = kneeFor([50, 52], [64, 89]);
    expect(knee[0]).toBeGreaterThan(57);
    expect(Math.hypot(knee[0] - 50, knee[1] - 52)).toBeCloseTo(20, 0);
  });
});

describe('starting weights', () => {
  it('guesses an easy barbell squat for a new lifter', () => {
    const g = startingWeight(builtInExercise('Barbell_Squat')!, man, 5);
    expect(g?.how).toBe('estimate');
    expect(g!.weightKg).toBeGreaterThanOrEqual(30);
    expect(g!.weightKg).toBeLessThanOrEqual(60);
    expect(g!.weightKg % 2.5).toBe(0);
  });

  it('never goes below the empty bar and gives lighter guesses for women', () => {
    const w = startingWeight(builtInExercise('Barbell_Bench_Press_-_Medium_Grip')!, woman, 8);
    expect(w!.weightKg).toBe(20);
    const m = startingWeight(builtInExercise('Barbell_Bench_Press_-_Medium_Grip')!, man, 8);
    expect(m!.weightKg).toBeGreaterThan(w!.weightKg);
  });

  it('uses whole dumbbells and more weight for experienced lifters', () => {
    const beginner = startingWeight(builtInExercise('Dumbbell_Bicep_Curl')!, man, 10)!;
    const advanced = startingWeight(builtInExercise('Dumbbell_Bicep_Curl')!, { ...man, experience: 'advanced' }, 10)!;
    expect(beginner.weightKg % 2).toBe(0);
    expect(advanced.weightKg).toBeGreaterThan(beginner.weightKg);
  });

  it('needs no weight for bodyweight and cardio', () => {
    expect(startingWeight(builtInExercise('Pushups')!, man, 10)).toEqual({ weightKg: 0, how: 'bodyweight' });
    expect(startingWeight(builtInExercise('Rowing_Stationary')!, man, 20)?.weightKg).toBe(0);
  });

  it('fills in only first-time suggestions', () => {
    const first = { kind: 'first', weightKg: null, reps: 8, reason: '' };
    expect(withStartingGuess(first, builtInExercise('Barbell_Squat'), man).weightKg).not.toBeNull();
    const repeat = { kind: 'repeat', weightKg: 60, reps: 8, reason: '' };
    expect(withStartingGuess(repeat, builtInExercise('Barbell_Squat'), man).weightKg).toBe(60);
    // no body weight known: bodyweight moves still get 0, loaded ones stay empty
    expect(withStartingGuess(first, builtInExercise('Pushups'), null).weightKg).toBe(0);
    expect(withStartingGuess(first, builtInExercise('Barbell_Squat'), null).weightKg).toBeNull();
  });

  it('changes the weight by about 10% after "too easy" or "too hard"', () => {
    expect(adjustAfterFeel(50, 'easy', 2.5)).toBe(55);
    expect(adjustAfterFeel(50, 'hard', 2.5)).toBe(45);
    expect(adjustAfterFeel(10, 'easy', 2)).toBe(12);
    expect(adjustAfterFeel(0, 'easy', 2.5)).toBe(0);
  });
});
