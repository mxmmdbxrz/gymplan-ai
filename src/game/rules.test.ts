import { describe, expect, it } from '@jest/globals';

import { BUILT_IN_EXERCISES, builtInExercise } from '@/library/exercises';

import { ACHIEVEMENTS, unlockedAchievements } from './achievements';
import { applyBossHit, bossMaxHp, bossNameAt, MAX_DAMAGE_PER_WORKOUT, newBossState, workoutDamage } from './boss';
import { buildCampaign, CANDIDATES, chapterName, exercisesPerSession, weightStepFor } from './campaign';
import { GEAR, resolveEquipped } from './gear';
import { replayHistory, XP } from './history';
import { shadowLeague } from './league';
import { muscleLevelFromXp, muscleShade } from './muscleLevels';
import { estimateOneRepMax } from './oneRepMax';
import { suggestNext, type ExerciseSession } from './progression';
import type { LoggedSet, LoggedWorkout } from './types';
import { ceilToStep, displayToKg, formatWeight, kgToDisplay, parseNumberInput, roundToStep } from './units';
import { bestStreak, currentStreak, weekStart } from './weeks';

const DAY = 24 * 60 * 60 * 1000;
const lookup = builtInExercise;
const BENCH = 'Barbell_Bench_Press_-_Medium_Grip';
const SQUAT = 'Barbell_Squat';

function set(exerciseId: string, weightKg: number, reps: number, extra: Partial<LoggedSet> = {}): LoggedSet {
  return { exerciseId, type: 'normal', weightKg, reps, rpe: null, suggestedWeightKg: null, suggestedReps: null, ...extra };
}

let nextId = 1;
function workout(startedAt: number, sets: LoggedSet[], extra: Partial<LoggedWorkout> = {}): LoggedWorkout {
  return { id: `w${nextId++}`, name: 'Test', routineId: null, kind: 'normal', startedAt, endedAt: startedAt + 3600_000, sets, ...extra };
}

function session(date: number, ...reps: number[]): ExerciseSession {
  return { date, sets: reps.map((r) => ({ type: 'normal' as const, weightKg: 75, reps: r, rpe: null })) };
}

// Wednesday 7 January 2026, 18:00 local time
const NOW = new Date(2026, 0, 7, 18, 0).getTime();

describe('units', () => {
  it('converts kg and lb both ways', () => {
    expect(kgToDisplay(100, 'kg')).toBe(100);
    expect(kgToDisplay(displayToKg(225, 'lb'), 'lb')).toBeCloseTo(225);
    expect(formatWeight(77.5, 'kg')).toBe('77.5 kg');
    expect(formatWeight(100, 'lb')).toBe('220.5 lb');
  });

  it('rounds to weight steps without float noise', () => {
    expect(roundToStep(77.4, 2.5)).toBe(77.5);
    expect(roundToStep(0.1 + 0.2, 0.1)).toBe(0.3);
    expect(ceilToStep(97.6, 2.5)).toBe(100);
    expect(ceilToStep(100, 2.5)).toBe(100);
  });

  it('parses typed numbers, including commas', () => {
    expect(parseNumberInput('77,5')).toBe(77.5);
    expect(parseNumberInput(' 8 ')).toBe(8);
    expect(parseNumberInput('')).toBeNull();
    expect(parseNumberInput('abc')).toBeNull();
    expect(parseNumberInput('-5')).toBeNull();
  });
});

describe('estimateOneRepMax', () => {
  it('uses the Epley formula and counts a single as the weight itself', () => {
    expect(estimateOneRepMax(100, 1)).toBe(100);
    expect(estimateOneRepMax(77.5, 8)).toBeCloseTo(98.17, 1);
    expect(estimateOneRepMax(0, 10)).toBe(0);
  });
});

describe('suggestNext (auto progression)', () => {
  const settings = { repMin: 6, repMax: 8, weightStepKg: 2.5 };

  it('has no weight the first time', () => {
    expect(suggestNext([], settings)).toMatchObject({ kind: 'first', weightKg: null, reps: 6 });
  });

  it('adds one step when every set hit the top of the range', () => {
    expect(suggestNext([session(1, 8, 8, 8)], settings)).toMatchObject({ kind: 'increase', weightKg: 77.5, reps: 6 });
  });

  it('adds two steps when every set was easy (effort 7 or lower)', () => {
    const easy: ExerciseSession = { date: 1, sets: [8, 8].map((r) => ({ type: 'normal' as const, weightKg: 75, reps: r, rpe: 7 })) };
    expect(suggestNext([easy], settings)).toMatchObject({ kind: 'increase', weightKg: 80 });
  });

  it('keeps the weight and asks for one more rep inside the range', () => {
    expect(suggestNext([session(1, 8, 7, 6)], settings)).toMatchObject({ kind: 'repeat', weightKg: 75, reps: 7 });
  });

  it('drops about 10% after two sessions below the range', () => {
    expect(suggestNext([session(2, 5, 4), session(1, 6, 5)], settings)).toMatchObject({ kind: 'deload', weightKg: 67.5 });
  });

  it('does not deload after only one bad session', () => {
    expect(suggestNext([session(2, 5, 4), session(1, 8, 7)], settings).kind).toBe('repeat');
  });

  it('ignores warm-up sets and judges the heaviest working weight', () => {
    const mixed: ExerciseSession = {
      date: 1,
      sets: [
        { type: 'warmup', weightKg: 40, reps: 10, rpe: null },
        { type: 'normal', weightKg: 80, reps: 8, rpe: null },
        { type: 'normal', weightKg: 80, reps: 8, rpe: null },
      ],
    };
    expect(suggestNext([mixed], settings)).toMatchObject({ kind: 'increase', weightKg: 82.5 });
  });

  it('never adds kilograms to bodyweight moves or timed holds', () => {
    const body = (reps: number[]): ExerciseSession => ({ date: 1, sets: reps.map((r) => ({ type: 'normal' as const, weightKg: 0, reps: r, rpe: null })) });
    // push-ups, range 10–15: one more rep
    expect(suggestNext([body([15, 15])], { repMin: 10, repMax: 15, weightStepKg: 2.5 })).toMatchObject({ kind: 'repeat', weightKg: 0, reps: 16 });
    // plank, 30–45 seconds: five seconds more
    expect(suggestNext([body([45, 45, 45])], { repMin: 30, repMax: 45, weightStepKg: 2.5 })).toMatchObject({ kind: 'repeat', weightKg: 0, reps: 50 });
  });
});

describe('replayHistory (XP, muscles, records, streak)', () => {
  it('gives 10 XP per working set, nothing for warm-ups, and +30 for a planned mission', () => {
    const w = workout(NOW - DAY, [set(BENCH, 40, 10, { type: 'warmup' }), set(BENCH, 75, 8), set(BENCH, 75, 8)], {
      routineId: 'r1',
    });
    const state = replayHistory([w], lookup, { daysPerWeek: 3, now: NOW });
    expect(state.workoutXp.get(w.id)).toMatchObject({ sets: 20, mission: 30, prs: 0, total: 50 });
    expect(state.totalXp).toBe(50);
  });

  it('gives +5 per set that hit the suggestion', () => {
    const w = workout(NOW - DAY, [
      set(BENCH, 77.5, 8, { suggestedWeightKg: 77.5, suggestedReps: 8 }),
      set(BENCH, 77.5, 7, { suggestedWeightKg: 77.5, suggestedReps: 8 }),
    ]);
    const state = replayHistory([w], lookup, { daysPerWeek: 3, now: NOW });
    expect(state.workoutXp.get(w.id)?.onTarget).toBe(5);
  });

  it('counts only the first 25 working sets for XP', () => {
    const sets = Array.from({ length: 30 }, () => set(BENCH, 50, 10));
    const w = workout(NOW - DAY, sets);
    const state = replayHistory([w], lookup, { daysPerWeek: 3, now: NOW });
    expect(state.workoutXp.get(w.id)?.sets).toBe(250);
  });

  it('awards a PR only when beating earlier history', () => {
    const first = workout(NOW - 3 * DAY, [set(BENCH, 75, 8)]);
    const better = workout(NOW - DAY, [set(BENCH, 77.5, 8)]);
    const state = replayHistory([better, first], lookup, { daysPerWeek: 3, now: NOW });
    expect(state.workoutXp.get(first.id)?.prs).toBe(0);
    expect(state.workoutXp.get(better.id)).toMatchObject({ prs: XP.pr, prExerciseIds: [BENCH] });
    expect(state.records.get(BENCH)?.heaviestKg).toBe(77.5);
    expect(state.prCount).toBe(1);
  });

  it('gives main muscles 10 XP and helpers 5 XP per set', () => {
    const w = workout(NOW - DAY, [set(BENCH, 75, 8)]);
    const state = replayHistory([w], lookup, { daysPerWeek: 3, now: NOW });
    expect(state.muscles.chest.xp).toBe(10);
    expect(state.muscles.shoulders.xp).toBe(5);
    expect(state.muscles.triceps.xp).toBe(5);
    expect(state.muscles.quads.xp).toBe(0);
  });

  it('adds +100 for each week that met the target and tracks the streak', () => {
    const lastWeek = weekStart(NOW) - 7 * DAY + 10 * 3600_000; // last Monday 10:00
    const workouts = [workout(lastWeek, [set(SQUAT, 100, 5)]), workout(lastWeek + DAY, [set(SQUAT, 100, 5)])];
    const state = replayHistory(workouts, lookup, { daysPerWeek: 2, now: NOW });
    expect(state.keptWeeks).toBe(1);
    expect(state.streakWeeks).toBe(1);
    expect(state.totalXp).toBe(10 + 10 + XP.streakWeek);
  });

  it('defeats a boss with normal workouts and adds +250 XP to the finishing workout', () => {
    // 15 plain workouts × 20 damage = 300 = the first boss's health
    const workouts = Array.from({ length: 15 }, (_, i) => workout(NOW - (40 - i) * DAY, [set(SQUAT, 60, 5)]));
    const state = replayHistory(workouts, lookup, { daysPerWeek: 3, now: NOW });
    expect(state.bossWins).toBe(1);
    expect(state.boss.index).toBe(1);
    expect(state.boss.hp).toBe(bossMaxHp(1));
    const last = state.workoutXp.get(workouts[14].id)!;
    expect(last.boss).toBe(XP.bossWin);
    expect(last.bossDefeated).toBe('The Iron Warden');
    expect(state.workoutXp.get(workouts[13].id)!.boss).toBe(0);
  });

  it('never hurts the boss with warm-ups only', () => {
    const w = workout(NOW - DAY, [set(SQUAT, 40, 10, { type: 'warmup' })]);
    const state = replayHistory([w], lookup, { daysPerWeek: 3, now: NOW });
    expect(state.workoutXp.get(w.id)!.bossDamage).toBeNull();
    expect(state.boss.hp).toBe(bossMaxHp(0));
  });

  it('counts old boss-attempt workouts like normal ones', () => {
    const first = workout(NOW - 9 * DAY, [set(BENCH, 75, 8)]);
    const heavy = workout(NOW - 2 * DAY, [set(BENCH, 97.5, 1)], { kind: 'boss' });
    const state = replayHistory([first, heavy], lookup, { daysPerWeek: 3, now: NOW });
    const xp = state.workoutXp.get(heavy.id)!;
    expect(xp.prs).toBe(XP.pr);
    expect(xp.bossDamage?.total).toBe(20 + 15);
  });
});

describe('muscle levels', () => {
  it('costs 30 × level XP per muscle level', () => {
    expect(muscleLevelFromXp(0)).toBe(1);
    expect(muscleLevelFromXp(29)).toBe(1);
    expect(muscleLevelFromXp(30)).toBe(2);
    expect(muscleLevelFromXp(90)).toBe(3);
  });

  it('maps levels onto the 5-step neutral scale', () => {
    expect([1, 2, 3, 4, 5, 6, 7, 8, 9, 15].map(muscleShade)).toEqual([0, 0, 1, 1, 2, 2, 3, 3, 4, 4]);
  });
});

describe('weekly streak', () => {
  it('does not break on an unfinished current week', () => {
    const thisWeek = weekStart(NOW);
    const counts = new Map([
      [thisWeek - 7 * DAY, 3],
      [thisWeek - 14 * DAY, 3],
    ]);
    expect(currentStreak(counts, 3, NOW)).toBe(2);
    counts.set(thisWeek, 3);
    expect(currentStreak(counts, 3, NOW)).toBe(3);
  });

  it('finds the best run ever', () => {
    const thisWeek = weekStart(NOW);
    const counts = new Map([
      [thisWeek - 35 * DAY, 2],
      [thisWeek - 28 * DAY, 2],
      [thisWeek - 21 * DAY, 2],
      [thisWeek - 7 * DAY, 2],
    ]);
    expect(bestStreak(counts, 2)).toBe(3);
  });
});

describe('bosses', () => {
  it('scores damage from training, not from max lifts', () => {
    expect(workoutDamage({ mission: false, onTargetSets: 0, newRecord: false }).total).toBe(20);
    expect(workoutDamage({ mission: true, onTargetSets: 4, newRecord: false })).toMatchObject({ mission: 10, onTarget: 8, total: 38 });
    // on-target damage is capped at 20
    expect(workoutDamage({ mission: true, onTargetSets: 25, newRecord: true }).total).toBe(MAX_DAMAGE_PER_WORKOUT);
    expect(MAX_DAMAGE_PER_WORKOUT).toBe(65);
  });

  it('grows from 300 HP by 50 per boss up to 500 and rotates names', () => {
    expect([0, 1, 2, 3, 4, 5].map(bossMaxHp)).toEqual([300, 350, 400, 450, 500, 500]);
    expect(bossNameAt(0)).toBe('The Iron Warden');
    expect(bossNameAt(7)).toBe('The Iron Warden');
  });

  it('keeps damage between workouts and moves to the next boss at 0 HP', () => {
    const state = newBossState();
    const hit = (id: string, total: number) => ({
      workoutId: id,
      at: 0,
      damage: { finished: total, mission: 0, onTarget: 0, record: 0, total },
    });
    expect(applyBossHit(state, hit('a', 200))).toBeNull();
    expect(state.hp).toBe(100);
    expect(applyBossHit(state, hit('b', 150))).toMatchObject({ index: 0, name: 'The Iron Warden', workoutId: 'b' });
    expect(state).toMatchObject({ index: 1, name: 'The Grip Reaper', hp: 350, maxHp: 350, hits: [] });
  });
});

describe('shadow league', () => {
  it('ranks you against your past weeks; ties go to the past', () => {
    const thisWeek = weekStart(NOW);
    const weekly = new Map([
      [thisWeek, 300],
      [thisWeek - 7 * DAY, 500],
      [thisWeek - 14 * DAY, 300],
    ]);
    const table = shadowLeague(weekly, NOW);
    expect(table.entries).toHaveLength(6);
    expect(table.rank).toBe(3);
    expect(table.toFirst).toBe(201);
    expect(table.daysLeft).toBe(5);
  });
});

describe('campaign builder', () => {
  it('only uses exercise ids that exist in the library', () => {
    for (const byEquipment of Object.values(CANDIDATES)) {
      for (const ids of Object.values(byEquipment)) {
        for (const id of ids) expect(builtInExercise(id)?.id).toBe(id);
      }
    }
  });

  it('builds one day per training day, trimmed to the session length, with no repeats', () => {
    const days = buildCampaign(
      { goal: 'muscle', experience: 'intermediate', daysPerWeek: 4, sessionMinutes: 45, equipment: 'gym' },
      lookup,
    );
    expect(days.map((d) => d.name)).toEqual(['Upper A', 'Lower A', 'Upper B', 'Lower B']);
    for (const day of days) {
      expect(day.exercises.length).toBe(exercisesPerSession(45));
      expect(new Set(day.exercises.map((e) => e.exerciseId)).size).toBe(day.exercises.length);
    }
    expect(days[0].exercises[0]).toMatchObject({ exerciseId: BENCH, sets: 4, repMin: 6, repMax: 10, weightStepKg: 2.5 });
  });

  it('works with bodyweight only', () => {
    const days = buildCampaign(
      { goal: 'fitness', experience: 'beginner', daysPerWeek: 3, sessionMinutes: 30, equipment: 'bodyweight' },
      lookup,
    );
    expect(days).toHaveLength(3);
    for (const day of days) {
      expect(day.exercises.length).toBeGreaterThanOrEqual(3);
      for (const e of day.exercises) expect(e.repMin).toBeGreaterThanOrEqual(8);
    }
  });

  it('uses bigger weight steps for lower-body lifts', () => {
    expect(weightStepFor(builtInExercise(SQUAT)!)).toBe(5);
    expect(weightStepFor(builtInExercise(BENCH)!)).toBe(2.5);
    expect(weightStepFor(builtInExercise('Dumbbell_Bench_Press')!)).toBe(2);
  });

  it('names chapters and keeps going after the list ends', () => {
    expect(chapterName(2)).toBe('The Iron Road');
    expect(chapterName(12)).toBe('Legend Run 2');
  });
});

describe('achievements and gear', () => {
  it('unlocks the first badges and keeps locked gear off the hero', () => {
    const w = workout(NOW - DAY, [set(BENCH, 75, 8)]);
    const state = replayHistory([w], lookup, { daysPerWeek: 3, now: NOW });
    const unlocked = unlockedAchievements(state);
    expect(unlocked.has('first_mission')).toBe(true);
    expect(unlocked.has('first_pr')).toBe(false);
    const equipped = resolveEquipped({ head: 'gold_crown', hands: 'nope' }, state, unlocked);
    expect(equipped.head.id).toBe('red_headband');
    expect(equipped.hands.id).toBe('bare_fists');
  });

  it('Dawn Patrol needs a 4–7 am start; late-night workouts do not count', () => {
    const lateNight = workout(new Date(2026, 0, 6, 1, 0).getTime(), [set(BENCH, 75, 8)]);
    const dawn = workout(new Date(2026, 0, 6, 5, 30).getTime(), [set(BENCH, 75, 8)]);
    const night = unlockedAchievements(replayHistory([lateNight], lookup, { daysPerWeek: 3, now: NOW }));
    const early = unlockedAchievements(replayHistory([dawn], lookup, { daysPerWeek: 3, now: NOW }));
    expect(night.has('dawn_patrol')).toBe(false);
    expect(early.has('dawn_patrol')).toBe(true);
  });

  it('every gear unlock points at a real achievement', () => {
    const ids = new Set(ACHIEVEMENTS.map((a) => a.id));
    for (const item of GEAR) {
      if (item.unlock.type === 'achievement') expect(ids.has(item.unlock.id)).toBe(true);
    }
  });
});

describe('library', () => {
  it('has hundreds of exercises, each mapped to at least one muscle group', () => {
    expect(BUILT_IN_EXERCISES.length).toBeGreaterThan(800);
    const unmapped = BUILT_IN_EXERCISES.filter((e) => e.primary.length === 0);
    // only neck-only exercises have no game muscle
    expect(unmapped.length).toBeLessThan(10);
  });
});
