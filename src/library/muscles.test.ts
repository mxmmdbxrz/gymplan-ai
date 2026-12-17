import { describe, expect, it } from '@jest/globals';

import { MUSCLE_GROUPS, musclesForExercise, toMuscleGroup, toMuscleGroups } from './muscles';

it('the game has exactly 11 muscle groups', () => {
  expect(MUSCLE_GROUPS).toHaveLength(11);
});

describe('toMuscleGroup', () => {
  it('keeps muscles that have the same name in the game', () => {
    expect(toMuscleGroup('chest')).toBe('chest');
    expect(toMuscleGroup('biceps')).toBe('biceps');
    expect(toMuscleGroup('hamstrings')).toBe('hamstrings');
    expect(toMuscleGroup('calves')).toBe('calves');
  });

  it('translates renamed muscles to their game group', () => {
    expect(toMuscleGroup('abdominals')).toBe('core');
    expect(toMuscleGroup('quadriceps')).toBe('quads');
    expect(toMuscleGroup('adductors')).toBe('quads');
    expect(toMuscleGroup('abductors')).toBe('glutes');
    expect(toMuscleGroup('lats')).toBe('back');
    expect(toMuscleGroup('middle back')).toBe('back');
    expect(toMuscleGroup('lower back')).toBe('back');
    expect(toMuscleGroup('traps')).toBe('back');
  });

  it('returns null for muscles the game does not track', () => {
    expect(toMuscleGroup('neck')).toBeNull();
    expect(toMuscleGroup('tail')).toBeNull();
  });

  it('ignores capital letters and extra spaces', () => {
    expect(toMuscleGroup('  Middle Back ')).toBe('back');
    expect(toMuscleGroup('CHEST')).toBe('chest');
  });
});

describe('toMuscleGroups', () => {
  it('translates every muscle in a list', () => {
    expect(toMuscleGroups(['chest', 'triceps'])).toEqual(['chest', 'triceps']);
  });

  it('drops muscles the game does not track', () => {
    expect(toMuscleGroups(['neck', 'shoulders'])).toEqual(['shoulders']);
  });

  it('removes duplicates and keeps the first-seen order', () => {
    expect(toMuscleGroups(['lats', 'biceps', 'middle back', 'traps'])).toEqual(['back', 'biceps']);
  });

  it('returns an empty list for an empty list', () => {
    expect(toMuscleGroups([])).toEqual([]);
  });
});

describe('musclesForExercise', () => {
  it('splits main and helper muscles (bench press)', () => {
    expect(
      musclesForExercise({ primaryMuscles: ['chest'], secondaryMuscles: ['shoulders', 'triceps'] }),
    ).toEqual({ primary: ['chest'], secondary: ['shoulders', 'triceps'] });
  });

  it('never lists a main group again as a helper (barbell row)', () => {
    // lats and middle back are both 'back', so back is only a main muscle here
    expect(
      musclesForExercise({ primaryMuscles: ['lats'], secondaryMuscles: ['middle back', 'biceps'] }),
    ).toEqual({ primary: ['back'], secondary: ['biceps'] });
  });
});
