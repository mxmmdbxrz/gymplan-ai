/** The routine being edited (so the exercise picker can add to it). */
import { create } from 'zustand';

import { newId } from '@/db/db';
import type { Routine } from '@/db/types';
import { defaultProgression } from '@/game/campaign';
import type { ExerciseInfo } from '@/game/types';
import { builtInExercise } from '@/library/exercises';

export interface DraftRoutineExercise {
  key: string;
  exerciseId: string;
  targetSets: number;
  repMin: number;
  repMax: number;
  restSeconds: number;
  weightStepKg: number;
}

interface RoutineDraftState {
  routineId: string | null;
  isCampaign: boolean;
  name: string;
  exercises: DraftRoutineExercise[];
  load: (routine: Routine | null) => void;
  setName: (name: string) => void;
  addExercise: (exerciseId: string, info?: Pick<ExerciseInfo, 'primary' | 'equipment' | 'mechanic'>) => void;
  update: (key: string, patch: Partial<DraftRoutineExercise>) => void;
  remove: (key: string) => void;
  move: (key: string, direction: -1 | 1) => void;
}

export const useRoutineDraft = create<RoutineDraftState>((set) => ({
  routineId: null,
  isCampaign: false,
  name: '',
  exercises: [],

  load: (routine) =>
    set({
      routineId: routine?.id ?? null,
      isCampaign: routine?.isCampaign ?? false,
      name: routine?.name ?? '',
      exercises: (routine?.exercises ?? []).map((e) => ({
        key: newId(),
        exerciseId: e.exerciseId,
        targetSets: e.targetSets,
        repMin: e.repMin,
        repMax: e.repMax,
        restSeconds: e.restSeconds,
        weightStepKg: e.weightStepKg,
      })),
    }),

  setName: (name) => set({ name }),

  addExercise: (exerciseId, info) => {
    const exercise = info ?? builtInExercise(exerciseId);
    const defaults = exercise ? defaultProgression(exercise) : { repMin: 8, repMax: 12, weightStepKg: 2.5 };
    set((s) => ({
      exercises: [
        ...s.exercises,
        {
          key: newId(),
          exerciseId,
          targetSets: 3,
          repMin: defaults.repMin,
          repMax: defaults.repMax,
          restSeconds: 90,
          weightStepKg: defaults.weightStepKg,
        },
      ],
    }));
  },

  update: (key, patch) => set((s) => ({ exercises: s.exercises.map((e) => (e.key === key ? { ...e, ...patch } : e)) })),

  remove: (key) => set((s) => ({ exercises: s.exercises.filter((e) => e.key !== key) })),

  move: (key, direction) =>
    set((s) => {
      const index = s.exercises.findIndex((e) => e.key === key);
      const to = index + direction;
      if (index < 0 || to < 0 || to >= s.exercises.length) return s;
      const list = [...s.exercises];
      [list[index], list[to]] = [list[to], list[index]];
      return { exercises: list };
    }),
}));
