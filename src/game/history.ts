/**
 * Replays the whole training log to compute the game state.
 *
 * Game progress is never stored as the source of truth: it is always
 * recomputed from logged sets (spec: "Data model"). So when we rebalance XP,
 * old workouts simply replay under the new rules.
 *
 * XP rules (spec: "The game" → "XP, levels and ranks"):
 * | Complete a working set              | 10             |
 * | Hit today's suggested weight + reps | +5 per set     |
 * | Set a personal record               | +50            |
 * | Finish a planned workout (mission)  | +30            |
 * | Keep the weekly streak              | +100           |
 * | Defeat a boss                       | +250           |
 * Warm-ups earn nothing; only the first 25 working sets of a workout count.
 *
 * Every finished workout also damages the current boss (see `boss.ts`).
 */
import type { MuscleGroup } from '@/library/muscles';

import { applyBossHit, newBossState, workoutDamage, type BossDamage, type BossState } from './boss';
import { levelProgress } from './levels';
import {
  emptyMuscles,
  MUSCLE_XP_PRIMARY,
  MUSCLE_XP_SECONDARY,
  muscleLevelFromXp,
  type MuscleProgress,
} from './muscleLevels';
import { estimateOneRepMax } from './oneRepMax';
import { bestStreak, currentStreak, weekStart, weeklyTarget } from './weeks';
import { isWorkingSet, type ExerciseInfo, type LoggedWorkout } from './types';

export const XP = {
  set: 10,
  onTarget: 5,
  pr: 50,
  mission: 30,
  streakWeek: 100,
  bossWin: 250,
} as const;

export const MAX_COUNTED_SETS = 25;

export interface WorkoutXp {
  sets: number;
  onTarget: number;
  prs: number;
  mission: number;
  /** +250 when this workout defeated a boss */
  boss: number;
  total: number;
  /** exercise ids that got a new record in this workout */
  prExerciseIds: string[];
  countedSets: number;
  /** how many counted sets met their target */
  onTargetSets: number;
  /** damage this workout did to the boss (null when it had no working sets) */
  bossDamage: BossDamage | null;
  /** name of the boss this workout defeated */
  bossDefeated: string | null;
}

export interface ExerciseRecord {
  /** estimated one-rep max from the best set: a guess, never a lift you did */
  bestE1rmKg: number;
  bestE1rmAt: number;
  /** the set you actually lifted that gave the best estimate */
  bestSetKg: number;
  bestSetReps: number;
  heaviestKg: number;
  heaviestReps: number;
  sessions: number;
  lastAt: number;
}

export interface HeroStats {
  strength: number;
  endurance: number;
  discipline: number;
}

export interface GameState {
  totalXp: number;
  progress: ReturnType<typeof levelProgress>;
  workoutXp: Map<string, WorkoutXp>;
  muscles: Record<MuscleGroup, MuscleProgress>;
  stats: HeroStats;
  records: Map<string, ExerciseRecord>;
  streakWeeks: number;
  bestStreakWeeks: number;
  keptWeeks: number;
  /** week start (Unix ms) → XP earned that week (workouts + streak bonus + bosses) */
  weeklyXp: Map<number, number>;
  /** week start → number of workouts */
  weeklyWorkouts: Map<number, number>;
  totalWorkouts: number;
  plannedWorkouts: number;
  totalWorkingSets: number;
  totalVolumeKg: number;
  prCount: number;
  bossWins: number;
  boss: BossState;
  firstWorkoutAt: number | null;
  lastWorkoutAt: number | null;
  /** workouts started between 4:00 and 6:59, for the "Dawn Patrol" badge */
  dawnWorkouts: number;
}

export interface ReplayOptions {
  daysPerWeek: number;
  now: number;
}

type Lookup = (exerciseId: string) => ExerciseInfo | undefined;

export function replayHistory(
  workouts: LoggedWorkout[],
  lookup: Lookup,
  options: ReplayOptions,
): GameState {
  const ordered = [...workouts].sort((a, b) => a.startedAt - b.startedAt);
  const muscles = emptyMuscles();
  const records = new Map<string, ExerciseRecord>();
  const workoutXp = new Map<string, WorkoutXp>();
  const weeklyXp = new Map<number, number>();
  const weeklyWorkouts = new Map<number, number>();
  const addWeekXp = (time: number, xp: number) => {
    const week = weekStart(time);
    weeklyXp.set(week, (weeklyXp.get(week) ?? 0) + xp);
  };

  let heavySets = 0;
  let enduranceSets = 0;
  let plannedWorkouts = 0;
  let totalWorkingSets = 0;
  let totalVolumeKg = 0;
  let prCount = 0;
  let totalWorkouts = 0;
  let dawnWorkouts = 0;
  const boss = newBossState();

  for (const workout of ordered) {
    const xp: WorkoutXp = {
      sets: 0,
      onTarget: 0,
      prs: 0,
      mission: 0,
      boss: 0,
      total: 0,
      prExerciseIds: [],
      countedSets: 0,
      onTargetSets: 0,
      bossDamage: null,
      bossDefeated: null,
    };
    const working = workout.sets.filter(isWorkingSet);

    for (const set of working) {
      totalWorkingSets += 1;
      totalVolumeKg += set.weightKg * set.reps;
      const info = lookup(set.exerciseId);
      if (set.reps >= 1 && set.reps <= 6 && set.weightKg > 0) heavySets += 1;
      if (set.reps >= 12 || info?.category === 'cardio') enduranceSets += 1;

      if (xp.countedSets >= MAX_COUNTED_SETS) continue;
      xp.countedSets += 1;
      xp.sets += XP.set;
      if (
        set.suggestedReps !== null &&
        set.reps >= set.suggestedReps &&
        (set.suggestedWeightKg === null || set.weightKg >= set.suggestedWeightKg - 0.001)
      ) {
        xp.onTarget += XP.onTarget;
        xp.onTargetSets += 1;
      }
      if (info) {
        for (const group of info.primary) {
          const m = muscles[group];
          m.xp += MUSCLE_XP_PRIMARY;
          m.lastTrainedAt = Math.max(m.lastTrainedAt ?? 0, workout.startedAt);
        }
        for (const group of info.secondary) {
          const m = muscles[group];
          m.xp += MUSCLE_XP_SECONDARY;
          m.lastTrainedAt = Math.max(m.lastTrainedAt ?? 0, workout.startedAt);
        }
      }
    }

    // Records and PRs, one per exercise per workout
    const exerciseIds = [...new Set(working.map((s) => s.exerciseId))];
    for (const exerciseId of exerciseIds) {
      const sets = working.filter((s) => s.exerciseId === exerciseId);
      const bestSet = sets.reduce((a, b) =>
        estimateOneRepMax(b.weightKg, b.reps) > estimateOneRepMax(a.weightKg, a.reps) ? b : a,
      );
      const e1rm = estimateOneRepMax(bestSet.weightKg, bestSet.reps);
      const heaviest = sets.reduce((a, b) => (b.weightKg > a.weightKg ? b : a));
      const prev = records.get(exerciseId);
      if (!prev) {
        records.set(exerciseId, {
          bestE1rmKg: e1rm,
          bestE1rmAt: workout.startedAt,
          bestSetKg: bestSet.weightKg,
          bestSetReps: bestSet.reps,
          heaviestKg: heaviest.weightKg,
          heaviestReps: heaviest.reps,
          sessions: 1,
          lastAt: workout.startedAt,
        });
        continue;
      }
      prev.sessions += 1;
      prev.lastAt = workout.startedAt;
      if (heaviest.weightKg > prev.heaviestKg) {
        prev.heaviestKg = heaviest.weightKg;
        prev.heaviestReps = heaviest.reps;
      }
      if (e1rm > prev.bestE1rmKg + 0.01) {
        prev.bestE1rmKg = e1rm;
        prev.bestE1rmAt = workout.startedAt;
        prev.bestSetKg = bestSet.weightKg;
        prev.bestSetReps = bestSet.reps;
        xp.prs += XP.pr;
        xp.prExerciseIds.push(exerciseId);
        prCount += 1;
      }
    }

    if (working.length > 0) {
      totalWorkouts += 1;
      const week = weekStart(workout.startedAt);
      weeklyWorkouts.set(week, (weeklyWorkouts.get(week) ?? 0) + 1);
      const hour = new Date(workout.startedAt).getHours();
      if (hour >= 4 && hour < 7) dawnWorkouts += 1;
      if (workout.routineId !== null) {
        xp.mission = XP.mission;
        plannedWorkouts += 1;
      }
      xp.bossDamage = workoutDamage({
        mission: workout.routineId !== null,
        onTargetSets: xp.onTargetSets,
        newRecord: xp.prExerciseIds.length > 0,
      });
      const defeated = applyBossHit(boss, { workoutId: workout.id, at: workout.startedAt, damage: xp.bossDamage });
      if (defeated) {
        xp.boss = XP.bossWin;
        xp.bossDefeated = defeated.name;
      }
    }

    xp.total = xp.sets + xp.onTarget + xp.prs + xp.mission + xp.boss;
    workoutXp.set(workout.id, xp);
    addWeekXp(workout.startedAt, xp.total);
  }

  // Weekly streak bonus: +100 for every week that met the target
  const target = weeklyTarget(options.daysPerWeek);
  let keptWeeks = 0;
  for (const [week, count] of weeklyWorkouts) {
    if (count >= target) {
      keptWeeks += 1;
      weeklyXp.set(week, (weeklyXp.get(week) ?? 0) + XP.streakWeek);
    }
  }

  for (const group of Object.keys(muscles) as MuscleGroup[]) {
    muscles[group].level = muscleLevelFromXp(muscles[group].xp);
  }

  let totalXp = keptWeeks * XP.streakWeek;
  for (const xp of workoutXp.values()) totalXp += xp.total;

  return {
    totalXp,
    progress: levelProgress(totalXp),
    workoutXp,
    muscles,
    stats: {
      strength: 1 + Math.floor(heavySets / 3),
      endurance: 1 + Math.floor(enduranceSets / 3),
      discipline: 1 + plannedWorkouts,
    },
    records,
    streakWeeks: currentStreak(weeklyWorkouts, target, options.now),
    bestStreakWeeks: bestStreak(weeklyWorkouts, target),
    keptWeeks,
    weeklyXp,
    weeklyWorkouts,
    totalWorkouts,
    plannedWorkouts,
    totalWorkingSets,
    totalVolumeKg,
    prCount,
    bossWins: boss.defeated.length,
    boss,
    firstWorkoutAt: ordered.length > 0 ? ordered[0].startedAt : null,
    lastWorkoutAt: ordered.length > 0 ? ordered[ordered.length - 1].startedAt : null,
    dawnWorkouts,
  };
}
