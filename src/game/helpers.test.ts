import { describe, expect, it } from '@jest/globals';

import { BUILT_IN_EXERCISES, builtInExercise } from '@/library/exercises';

import { alternativesFor, platesPerSide, platesText, warmupSets } from './gymHelpers';
import { planReminders } from './reminders';

describe('plate calculator', () => {
  it('loads the fewest plates per side', () => {
    expect(platesPerSide(87.5, 'kg')).toEqual({ plates: [25, 5, 2.5, 1.25], leftover: 0 });
    expect(platesText(20, 'kg')).toBe('Just the bar');
    expect(platesText(100, 'kg')).toBe('25 + 15 kg per side');
    expect(platesPerSide(15, 'kg')).toBeNull();
  });

  it('works in pounds with a 45 lb bar', () => {
    // 225 lb = 102.06 kg
    expect(platesPerSide(102.058, 'lb')).toEqual({ plates: [45, 45], leftover: 0 });
  });
});

describe('warm-up sets', () => {
  const squat = builtInExercise('Barbell_Squat')!;

  it('ramps up to a heavy barbell lift', () => {
    const sets = warmupSets(squat, 100);
    expect(sets.map((s) => s.weightKg)).toEqual([20, 50, 70, 85]);
    expect(sets.map((s) => s.reps)).toEqual([10, 5, 3, 2]);
  });

  it('skips warm-ups for light weights and isolation moves', () => {
    expect(warmupSets(squat, 30)).toEqual([]);
    expect(warmupSets(builtInExercise('Barbell_Curl')!, 60)).toEqual([]);
  });

  it('never repeats or reaches the working weight', () => {
    const sets = warmupSets(squat, 45);
    for (let i = 1; i < sets.length; i++) expect(sets[i].weightKg).toBeGreaterThan(sets[i - 1].weightKg);
    for (const s of sets) expect(s.weightKg).toBeLessThan(45);
  });
});

describe('exercise swap', () => {
  it('suggests similar moves for the same muscle, same kit first', () => {
    const bench = builtInExercise('Barbell_Bench_Press_-_Medium_Grip')!;
    const alts = alternativesFor(bench, BUILT_IN_EXERCISES);
    expect(alts.length).toBeGreaterThan(2);
    expect(alts.map((a) => a.id)).not.toContain(bench.id);
    for (const a of alts) expect(a.primary[0]).toBe('chest');
    expect(alts[0].equipment).toBe('barbell');
  });
});

describe('reminders', () => {
  const day = (d: number, h = 9) => new Date(2026, 11, d, h, 0).getTime();
  const base = { daysPerWeek: 3, hour: 18, streakDays: 5, photoDueInDays: null, style: 'friend' as const, name: 'Kai' };

  it('reminds on training days and warns on the last streak day', () => {
    // trained Dec 1; 3 a week → train after 2 days, streak breaks after 4
    const plan = planReminders({ ...base, now: day(1, 20), workoutTimes: [day(1)] });
    const kinds = plan.map((r) => `${new Date(r.at).getDate()}:${r.kind}`);
    expect(kinds).toContain('3:train');
    expect(kinds).toContain('4:train');
    expect(kinds).toContain('5:streak');
    expect(kinds).not.toContain('2:train');
    for (const r of plan) expect(new Date(r.at).getHours()).toBe(18);
  });

  it('does not nag on a day you already trained', () => {
    const plan = planReminders({ ...base, now: day(5, 10), workoutTimes: [day(1), day(5)] });
    expect(plan.some((r) => new Date(r.at).getDate() === 5)).toBe(false);
  });

  it('adds a photo reminder when one is due', () => {
    const plan = planReminders({ ...base, now: day(1, 10), workoutTimes: [], photoDueInDays: 0 });
    expect(plan.some((r) => r.kind === 'photo')).toBe(true);
  });

  it('speaks in the coach style', () => {
    const plan = planReminders({ ...base, style: 'sergeant', now: day(1, 10), workoutTimes: [] });
    expect(plan[0].body).toBe(plan[0].body.toUpperCase());
  });
});
