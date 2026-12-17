/**
 * The mission in progress. Kept in memory for fast typing and saved to the
 * database after every change, so a closed or crashed app loses nothing.
 */
import { create } from 'zustand';

import { newId } from '@/db/db';
import {
  clearDraft,
  getDraft,
  getProfile,
  getExerciseOverride,
  getExerciseSessions,
  getExercises,
  saveDraft,
  saveFinishedWorkout,
} from '@/db/repo';
import type { DraftExercise, DraftSet, Routine, WorkoutDraft } from '@/db/types';
import { weightStepFor } from '@/game/campaign';
import { warmupSets } from '@/game/gymHelpers';
import { suggestNext } from '@/game/progression';
import { withStartingGuess } from '@/game/startingWeights';
import type { SetType } from '@/game/types';

import { loadAthlete } from './athlete';
import { bumpData, settingsFor } from './gameData';

const DEFAULT_REST = 90;

function makeSet(type: SetType, weightKg: number | null, reps: number | null, suggested: boolean): DraftSet {
  return {
    key: newId(),
    type,
    weightKg,
    reps,
    rpe: null,
    done: false,
    suggestedWeightKg: suggested ? weightKg : null,
    suggestedReps: suggested ? reps : null,
  };
}

/** One exercise of a draft, with today's suggestion pre-filled in every set. */
export async function buildDraftExercise(
  exerciseId: string,
  options: { targetSets?: number; restSeconds?: number; target?: { repMin: number; repMax: number; weightStepKg: number } } = {},
): Promise<DraftExercise> {
  const { byId } = await getExercises();
  const exercise = byId.get(exerciseId);
  const override = await getExerciseOverride(exerciseId);
  const settings = exercise
    ? await settingsFor(exercise, options.target)
    : { repMin: 8, repMax: 12, weightStepKg: 2.5 };
  const sessions = await getExerciseSessions(exerciseId, 2);
  const suggestion = withStartingGuess(suggestNext(sessions, settings), exercise, sessions.length === 0 ? await loadAthlete() : null);
  const lastSets = (sessions[0]?.sets ?? [])
    .filter((s) => s.type !== 'warmup')
    .map((s) => ({ weightKg: s.weightKg, reps: s.reps }));
  const count = options.targetSets ?? 3;
  const hasSuggestion = suggestion.weightKg !== null;
  // Weight and reps are pre-filled (the first time from a starting guess); the player only ticks sets.
  const sets = Array.from({ length: count }, () => makeSet('normal', suggestion.weightKg, suggestion.reps, hasSuggestion));
  return {
    key: newId(),
    exerciseId,
    restSeconds: options.restSeconds ?? override?.restSeconds ?? DEFAULT_REST,
    settings,
    suggestion,
    lastSets,
    sets,
  };
}

/** Puts warm-up sets in front of the first two heavy compound lifts (if the player wants them). */
async function withWarmups(exercises: DraftExercise[]): Promise<DraftExercise[]> {
  const profile = await getProfile();
  if (profile?.autoWarmup === false) return exercises;
  const { byId } = await getExercises();
  let added = 0;
  return exercises.map((e) => {
    const info = byId.get(e.exerciseId);
    const work = e.suggestion.weightKg;
    if (added >= 2 || !info || work === null || work <= 0) return e;
    const warmups = warmupSets(info, work);
    if (warmups.length === 0) return e;
    added += 1;
    return { ...e, sets: [...warmups.map((w) => makeSet('warmup', w.weightKg, w.reps, false)), ...e.sets] };
  });
}

export async function draftFromRoutine(routine: Routine): Promise<WorkoutDraft> {
  const built: DraftExercise[] = [];
  for (const re of routine.exercises) {
    built.push(
      await buildDraftExercise(re.exerciseId, {
        targetSets: re.targetSets,
        restSeconds: re.restSeconds,
        target: { repMin: re.repMin, repMax: re.repMax, weightStepKg: re.weightStepKg },
      }),
    );
  }
  const exercises = await withWarmups(built);
  return {
    id: newId(),
    name: routine.name,
    routineId: routine.id,
    kind: 'normal',
    startedAt: Date.now(),
    notes: '',
    exercises,
  };
}

export function emptyDraft(): WorkoutDraft {
  return {
    id: newId(),
    name: 'Free Training',
    routineId: null,
    kind: 'normal',
    startedAt: Date.now(),
    notes: '',
    exercises: [],
  };
}

interface ActiveWorkoutState {
  draft: WorkoutDraft | null;
  hydrated: boolean;
  restEndsAt: number | null;
  restTotal: number;
  hydrate: () => Promise<void>;
  start: (draft: WorkoutDraft) => void;
  updateSet: (exerciseKey: string, setKey: string, patch: Partial<DraftSet>) => void;
  toggleDone: (exerciseKey: string, setKey: string) => void;
  addSet: (exerciseKey: string) => void;
  removeSet: (exerciseKey: string, setKey: string) => void;
  addExercise: (exerciseId: string) => Promise<void>;
  /** replace an exercise with another one (same sets, reps and rest) */
  swapExercise: (exerciseKey: string, exerciseId: string) => Promise<void>;
  removeExercise: (exerciseKey: string) => void;
  moveExercise: (exerciseKey: string, direction: -1 | 1) => void;
  setRestSeconds: (exerciseKey: string, seconds: number) => void;
  setNotes: (notes: string) => void;
  startRest: (seconds: number) => void;
  adjustRest: (seconds: number) => void;
  skipRest: () => void;
  discard: () => Promise<void>;
  /** Saves the mission; returns the workout id, or null if nothing was logged. */
  finish: () => Promise<{ workoutId: string } | null>;
}

function persist(draft: WorkoutDraft | null) {
  if (draft) void saveDraft(draft);
}

function mapExercise(draft: WorkoutDraft, key: string, fn: (e: DraftExercise) => DraftExercise): WorkoutDraft {
  return { ...draft, exercises: draft.exercises.map((e) => (e.key === key ? fn(e) : e)) };
}

export const useActiveWorkout = create<ActiveWorkoutState>((set, get) => {
  const change = (fn: (draft: WorkoutDraft) => WorkoutDraft) => {
    const draft = get().draft;
    if (!draft) return;
    const next = fn(draft);
    set({ draft: next });
    persist(next);
  };

  return {
    draft: null,
    hydrated: false,
    restEndsAt: null,
    restTotal: 0,

    hydrate: async () => {
      if (get().hydrated) return;
      const draft = await getDraft();
      set({ draft, hydrated: true });
    },

    start: (draft) => {
      set({ draft, restEndsAt: null, restTotal: 0 });
      persist(draft);
    },

    updateSet: (exerciseKey, setKey, patch) =>
      change((d) =>
        mapExercise(d, exerciseKey, (e) => {
          const index = e.sets.findIndex((s) => s.key === setKey);
          const typedWeight = patch.weightKg !== undefined && patch.weightKg !== null ? patch.weightKg : null;
          return {
            ...e,
            sets: e.sets.map((s, i) => {
              if (s.key === setKey) return { ...s, ...patch };
              // A weight typed in one set fills the empty, unfinished working sets below it.
              if (typedWeight !== null && i > index && !s.done && s.weightKg === null && s.type !== 'warmup') {
                return { ...s, weightKg: typedWeight };
              }
              return s;
            }),
          };
        }),
      ),

    toggleDone: (exerciseKey, setKey) => {
      const draft = get().draft;
      const exercise = draft?.exercises.find((e) => e.key === exerciseKey);
      const target = exercise?.sets.find((s) => s.key === setKey);
      if (!exercise || !target) return;
      const nowDone = !target.done;
      if (nowDone && (target.weightKg === null || target.reps === null)) return;
      get().updateSet(exerciseKey, setKey, { done: nowDone });
      if (nowDone && target.type !== 'warmup') get().startRest(exercise.restSeconds);
    },

    addSet: (exerciseKey) =>
      change((d) =>
        mapExercise(d, exerciseKey, (e) => {
          const last = e.sets[e.sets.length - 1];
          const fresh = makeSet('normal', last?.weightKg ?? e.suggestion.weightKg, last?.reps ?? e.suggestion.reps, false);
          fresh.suggestedWeightKg = e.suggestion.weightKg;
          fresh.suggestedReps = e.suggestion.weightKg !== null ? e.suggestion.reps : null;
          return { ...e, sets: [...e.sets, fresh] };
        }),
      ),

    removeSet: (exerciseKey, setKey) =>
      change((d) => mapExercise(d, exerciseKey, (e) => ({ ...e, sets: e.sets.filter((s) => s.key !== setKey) }))),

    addExercise: async (exerciseId) => {
      const exercise = await buildDraftExercise(exerciseId);
      change((d) => ({ ...d, exercises: [...d.exercises, exercise] }));
    },

    swapExercise: async (exerciseKey, exerciseId) => {
      const old = get().draft?.exercises.find((e) => e.key === exerciseKey);
      if (!old) return;
      const { byId } = await getExercises();
      const info = byId.get(exerciseId);
      const fresh = await buildDraftExercise(exerciseId, {
        targetSets: Math.max(1, old.sets.filter((s) => s.type !== 'warmup').length),
        restSeconds: old.restSeconds,
        target: { repMin: old.settings.repMin, repMax: old.settings.repMax, weightStepKg: info ? weightStepFor(info) : old.settings.weightStepKg },
      });
      change((d) => ({ ...d, exercises: d.exercises.map((e) => (e.key === exerciseKey ? fresh : e)) }));
    },

    removeExercise: (exerciseKey) =>
      change((d) => ({ ...d, exercises: d.exercises.filter((e) => e.key !== exerciseKey) })),

    moveExercise: (exerciseKey, direction) =>
      change((d) => {
        const index = d.exercises.findIndex((e) => e.key === exerciseKey);
        const to = index + direction;
        if (index < 0 || to < 0 || to >= d.exercises.length) return d;
        const list = [...d.exercises];
        [list[index], list[to]] = [list[to], list[index]];
        return { ...d, exercises: list };
      }),

    setRestSeconds: (exerciseKey, seconds) =>
      change((d) => mapExercise(d, exerciseKey, (e) => ({ ...e, restSeconds: Math.max(0, seconds) }))),

    setNotes: (notes) => change((d) => ({ ...d, notes })),

    startRest: (seconds) => {
      if (seconds <= 0) return;
      set({ restEndsAt: Date.now() + seconds * 1000, restTotal: seconds });
    },

    adjustRest: (seconds) => {
      const { restEndsAt, restTotal } = get();
      if (!restEndsAt) return;
      set({ restEndsAt: restEndsAt + seconds * 1000, restTotal: Math.max(1, restTotal + seconds) });
    },

    skipRest: () => set({ restEndsAt: null, restTotal: 0 }),

    discard: async () => {
      set({ draft: null, restEndsAt: null, restTotal: 0 });
      await clearDraft();
    },

    finish: async () => {
      const draft = get().draft;
      if (!draft) return null;
      const anyDone = draft.exercises.some((e) => e.sets.some((s) => s.done));
      if (!anyDone) return null;
      const workoutId = await saveFinishedWorkout(draft, Date.now());
      await clearDraft();
      set({ draft: null, restEndsAt: null, restTotal: 0 });
      bumpData();
      return { workoutId };
    },
  };
});
