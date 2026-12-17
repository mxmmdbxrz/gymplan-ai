/** The player's strength level on every lift they have done (and the program's main lifts). */
import { weeksToReach } from '@/game/roadmap';
import { LEVEL_NAMES, liftLevel, overallLevel, standardsFor, type LiftLevel } from '@/game/strengthLevels';
import { isWorkingSet, type Sex } from '@/game/types';
import type { LibraryExercise } from '@/library/exercises';

import type { GameData } from './gameData';

const LOWER = new Set(['quads', 'hamstrings', 'glutes', 'calves']);

export interface PlayerLift {
  exercise: LibraryExercise;
  level: LiftLevel;
  sessions: number;
  /** weeks to the next level at a steady pace; null for reps or very far away */
  weeksToNext: number | null;
}

export interface StrengthOverview {
  bodyWeightKg: number | null;
  sex: Sex;
  lifts: PlayerLift[];
  /** program lifts with a standard that you haven't done yet */
  untried: { exercise: LibraryExercise; thresholds: [number, number, number, number]; metric: 'kg' | 'reps' }[];
  /** 0 Beginner … 4 Elite (middle of your lifts) */
  overall: number;
  overallName: (typeof LEVEL_NAMES)[number];
}

export function strengthOverview(data: GameData): StrengthOverview {
  const sex: Sex = data.profile?.sex ?? 'male';
  const experience = data.profile?.experience ?? 'beginner';
  const bodyWeightKg = data.bodyWeights.at(-1)?.weightKg ?? null;
  const lifts: PlayerLift[] = [];
  if (bodyWeightKg !== null) {
    // Loaded lifts: estimated one-rep max from records.
    for (const [id, record] of data.state.records) {
      const exercise = data.exerciseById.get(id);
      if (!exercise || record.bestE1rmKg <= 0) continue;
      const level = liftLevel(exercise, record.bestE1rmKg, bodyWeightKg, sex);
      if (!level || level.metric !== 'kg') continue;
      const lower = exercise.primary.some((m) => LOWER.has(m));
      lifts.push({
        exercise,
        level,
        sessions: record.sessions,
        weeksToNext: level.next ? weeksToReach(record.bestE1rmKg, level.next.target, experience, lower) : null,
      });
    }
    // Bodyweight lifts: most reps in one set.
    const bestReps = new Map<string, { reps: number; sessions: number }>();
    for (const w of data.workouts) {
      const seen = new Set<string>();
      for (const s of w.sets) {
        if (!isWorkingSet(s) || s.weightKg > 0) continue;
        const cur = bestReps.get(s.exerciseId) ?? { reps: 0, sessions: 0 };
        cur.reps = Math.max(cur.reps, s.reps);
        if (!seen.has(s.exerciseId)) cur.sessions += 1;
        seen.add(s.exerciseId);
        bestReps.set(s.exerciseId, cur);
      }
    }
    for (const [id, best] of bestReps) {
      const exercise = data.exerciseById.get(id);
      if (!exercise) continue;
      const level = liftLevel(exercise, best.reps, bodyWeightKg, sex);
      if (!level || level.metric !== 'reps') continue;
      lifts.push({ exercise, level, sessions: best.sessions, weeksToNext: null });
    }
  }
  lifts.sort((a, b) => b.sessions - a.sessions);

  const done = new Set(lifts.map((l) => l.exercise.id));
  const untried: StrengthOverview['untried'] = [];
  if (bodyWeightKg !== null) {
    for (const routine of data.campaignRoutines) {
      for (const re of routine.exercises) {
        const exercise = data.exerciseById.get(re.exerciseId);
        if (!exercise || done.has(exercise.id) || untried.some((u) => u.exercise.id === exercise.id)) continue;
        if (exercise.mechanic !== 'compound') continue;
        const standard = standardsFor(exercise, bodyWeightKg, sex);
        if (standard) untried.push({ exercise, ...standard });
      }
    }
  }

  // Overall: the middle level of your most-trained lifts (up to 5).
  const overall = overallLevel(lifts.slice(0, 5).map((l) => l.level.level));
  return { bodyWeightKg, sex, lifts, untried: untried.slice(0, 5), overall, overallName: LEVEL_NAMES[overall] };
}
