import { describe, expect, it } from '@jest/globals';

import { builtInExercise } from '@/library/exercises';

import { weeklyVolume } from './league';
import { typicalWeightKg } from './nutrition';
import { dayStreak, maxGapDays } from './streak';
import { liftLevel, overallLevel, standardsFor } from './strengthLevels';

const DAY = 24 * 60 * 60 * 1000;
const at = (y: number, m: number, d: number) => new Date(y, m - 1, d, 18, 0).getTime();

describe('day streak', () => {
  it('allows the rest days your plan needs', () => {
    expect(maxGapDays(3)).toBe(4);
    expect(maxGapDays(4)).toBe(3);
    expect(maxGapDays(2)).toBe(5);
    expect(maxGapDays(7)).toBe(2);
  });

  it('counts calendar days from the first workout of an unbroken chain', () => {
    // Mon, Wed, Fri, Mon, Wed (3 a week), today Thu
    const times = [at(2026, 11, 2), at(2026, 11, 4), at(2026, 11, 6), at(2026, 11, 9), at(2026, 11, 11)];
    const s = dayStreak(times, 3, at(2026, 11, 12));
    expect(s.days).toBe(11);
    expect(s.restDaysLeft).toBe(3);
    expect(s.workoutDays.size).toBe(5);
  });

  it('breaks after too long a gap and remembers the best', () => {
    const times = [at(2026, 11, 2), at(2026, 11, 4), at(2026, 11, 20), at(2026, 11, 22)];
    const now = at(2026, 11, 23);
    const s = dayStreak(times, 3, now);
    expect(s.days).toBe(4); // Nov 20 → 23
    expect(s.bestDays).toBe(4);
    const later = dayStreak(times, 3, now + 10 * DAY);
    expect(later.days).toBe(0);
    expect(later.restDaysLeft).toBeNull();
  });

  it('is empty with no workouts', () => {
    expect(dayStreak([], 3, at(2026, 11, 1)).days).toBe(0);
  });
});

describe('strength levels', () => {
  const bench = builtInExercise('Barbell_Bench_Press_-_Medium_Grip')!;

  it('calls a 20 kg bench at 80 kg body weight Beginner and shows the next target', () => {
    const l = liftLevel(bench, 20, 80, 'male')!;
    expect(l.levelName).toBe('Beginner');
    expect(l.next).toEqual({ name: 'Novice', target: 60, missing: 40 });
    expect(l.thresholds).toEqual([60, 80, 120, 160]);
  });

  it('climbs the levels with the weight', () => {
    expect(liftLevel(bench, 85, 80, 'male')!.levelName).toBe('Intermediate');
    expect(liftLevel(bench, 170, 80, 'male')!.levelName).toBe('Elite');
    expect(liftLevel(bench, 170, 80, 'male')!.next).toBeNull();
  });

  it('uses lower standards for women', () => {
    const men = standardsFor(bench, 60, 'male')!.thresholds[0];
    const women = standardsFor(bench, 60, 'female')!.thresholds[0];
    expect(women).toBeLessThan(men);
  });

  it('uses reps for pull-ups and has no standard for stretches', () => {
    const pullups = liftLevel(builtInExercise('Pullups')!, 12, 80, 'male')!;
    expect(pullups.metric).toBe('reps');
    expect(pullups.levelName).toBe('Intermediate');
    expect(standardsFor(builtInExercise('Hamstring_Stretch')!, 80, 'male')).toBeNull();
  });

  it('takes the middle level as overall', () => {
    expect(overallLevel([0, 1, 3])).toBe(1);
    expect(overallLevel([])).toBe(0);
  });
});

describe('weekly volume', () => {
  it('adds weight × reps of working sets per week', () => {
    const t = at(2026, 11, 11);
    const v = weeklyVolume([
      { startedAt: t, sets: [{ type: 'normal', weightKg: 100, reps: 5 }, { type: 'warmup', weightKg: 40, reps: 10 }] },
      { startedAt: t + DAY, sets: [{ type: 'normal', weightKg: 50, reps: 10 }] },
    ]);
    expect([...v.values()]).toEqual([1000]);
  });
});

describe('typical body weight for setup', () => {
  it('fills in a weight from height and sex', () => {
    expect(typicalWeightKg('male', 180, 30)).toBe(79.5);
    expect(typicalWeightKg('female', 165, 30)).toBe(62.5);
    expect(typicalWeightKg('male', 180, 45)).toBeGreaterThan(79.5);
  });
});
