/**
 * Today's targets for a routine, before the workout starts: the suggested
 * weight for every exercise, how it changed from last time, and the last
 * sets. Shown on Home and Train so you know the plan before you press start.
 */
import { useEffect, useState } from 'react';

import { getExerciseSessions } from '@/db/repo';
import type { Routine } from '@/db/types';
import { suggestNext, type SuggestionKind } from '@/game/progression';
import { withStartingGuess } from '@/game/startingWeights';
import { isWorkingSet } from '@/game/types';
import type { LibraryExercise } from '@/library/exercises';

import { loadAthlete } from './athlete';
import { useDataVersion } from './gameData';

export interface ExercisePreview {
  exerciseId: string;
  name: string;
  targetSets: number;
  repMin: number;
  repMax: number;
  kind: SuggestionKind;
  /** today's suggested weight, null the first time */
  weightKg: number | null;
  /** today's rep goal */
  reps: number;
  /** last session's top weight, null the first time */
  lastWeightKg: number | null;
  /** reps of last session's working sets at the top weight */
  lastReps: number[];
}

export async function loadMissionPreview(routine: Routine, byId: Map<string, LibraryExercise>): Promise<ExercisePreview[]> {
  const athlete = await loadAthlete();
  return Promise.all(
    routine.exercises.map(async (re) => {
      const sessions = await getExerciseSessions(re.exerciseId, 2);
      const settings = { repMin: re.repMin, repMax: re.repMax, weightStepKg: re.weightStepKg };
      const suggestion = withStartingGuess(suggestNext(sessions, settings), byId.get(re.exerciseId), athlete);
      const working = (sessions[0]?.sets ?? []).filter(isWorkingSet);
      const lastWeightKg = working.length > 0 ? Math.max(...working.map((s) => s.weightKg)) : null;
      const lastReps = working.filter((s) => s.weightKg === lastWeightKg).map((s) => s.reps);
      return {
        exerciseId: re.exerciseId,
        name: byId.get(re.exerciseId)?.name ?? 'Exercise',
        targetSets: re.targetSets,
        repMin: re.repMin,
        repMax: re.repMax,
        kind: suggestion.kind,
        weightKg: suggestion.weightKg,
        reps: suggestion.reps,
        lastWeightKg,
        lastReps,
      };
    }),
  );
}

/** Loads the preview for a routine and reloads it after any save. */
export function useMissionPreview(routine: Routine | null, byId: Map<string, LibraryExercise> | undefined) {
  const version = useDataVersion((s) => s.version);
  const [preview, setPreview] = useState<{ routineId: string; items: ExercisePreview[] } | null>(null);
  useEffect(() => {
    if (!routine || !byId) return;
    let cancelled = false;
    loadMissionPreview(routine, byId)
      .then((items) => {
        if (!cancelled) setPreview({ routineId: routine.id, items });
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [routine, byId, version]);
  return routine && preview?.routineId === routine.id ? preview.items : null;
}
