/**
 * Loads everything the main screens need and computes the game state from the
 * training log. Screens call `useGameData()`, which reloads when the screen
 * comes into focus or after any save (`bumpData()`).
 */
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { create } from 'zustand';

import { unlockedAchievements } from '@/game/achievements';
import { defaultProgression } from '@/game/campaign';
import { resolveEquipped, type GearItem, type GearSlot } from '@/game/gear';
import { replayHistory, type GameState } from '@/game/history';
import type { LoggedWorkout, Profile, ProgressionSettings } from '@/game/types';
import { DAY_MS } from '@/game/weeks';
import {
  getCampaignStart,
  getEquippedGear,
  getExerciseOverride,
  getExercises,
  getProfile,
  listBodyWeights,
  listProgressPhotos,
  listRoutines,
  loadLoggedWorkouts,
} from '@/db/repo';
import type { BodyWeightEntry, ProgressPhoto, Routine } from '@/db/types';
import type { LibraryExercise } from '@/library/exercises';

/** Bumped after every write so open screens reload. */
export const useDataVersion = create<{ version: number; bump: () => void }>((set) => ({
  version: 0,
  bump: () => set((s) => ({ version: s.version + 1 })),
}));

export const bumpData = () => useDataVersion.getState().bump();

export interface GameData {
  now: number;
  profile: Profile | null;
  exercises: LibraryExercise[];
  exerciseById: Map<string, LibraryExercise>;
  workouts: LoggedWorkout[];
  state: GameState;
  achievements: Set<string>;
  equippedIds: Record<string, string>;
  equipped: Record<GearSlot, GearItem>;
  routines: Routine[];
  /** body weights, oldest first */
  bodyWeights: BodyWeightEntry[];
  /** progress photos, oldest first */
  photos: ProgressPhoto[];
  campaignRoutines: Routine[];
  /** when the current campaign (program) started */
  campaignStartedAt: number;
  nextMission: Routine | null;
  chapter: number;
  /** 1-based number of the next mission inside this chapter (week) */
  missionInChapter: number;
}

/** Rep range and step for an exercise: routine target, then saved override, then defaults. */
export async function settingsFor(
  exercise: LibraryExercise,
  routineTarget?: { repMin: number; repMax: number; weightStepKg: number },
): Promise<ProgressionSettings> {
  if (routineTarget) return routineTarget;
  const override = await getExerciseOverride(exercise.id);
  if (override) return { repMin: override.repMin, repMax: override.repMax, weightStepKg: override.weightStepKg };
  return defaultProgression(exercise);
}

export async function loadGameData(): Promise<GameData> {
  const now = Date.now();
  const [profile, exercises, routines, equippedIds, campaignStart, bodyWeights, photos] = await Promise.all([
    getProfile(),
    getExercises(),
    listRoutines(),
    getEquippedGear(),
    getCampaignStart(),
    listBodyWeights(),
    listProgressPhotos(),
  ]);
  const workouts = await loadLoggedWorkouts();
  const lookup = (id: string) => exercises.byId.get(id);
  const state = replayHistory(workouts, lookup, {
    daysPerWeek: profile?.daysPerWeek ?? 3,
    now,
  });
  const achievements = unlockedAchievements(state);
  const equipped = resolveEquipped(equippedIds, state, achievements);

  // Campaign: which mission is next, and which chapter (week) we are in.
  const campaignRoutines = routines.filter((r) => r.isCampaign).sort((a, b) => a.position - b.position);
  const campaignIds = new Set(campaignRoutines.map((r) => r.id));
  const lastCampaignWorkout = [...workouts].reverse().find((w) => w.routineId && campaignIds.has(w.routineId));
  let nextMission: Routine | null = campaignRoutines[0] ?? null;
  if (lastCampaignWorkout) {
    const index = campaignRoutines.findIndex((r) => r.id === lastCampaignWorkout.routineId);
    nextMission = campaignRoutines[(index + 1) % campaignRoutines.length] ?? nextMission;
  }
  const start = campaignStart ?? profile?.createdAt ?? now;
  const chapter = Math.max(1, Math.floor((now - start) / (7 * DAY_MS)) + 1);
  const chapterStart = start + (chapter - 1) * 7 * DAY_MS;
  const doneThisChapter = workouts.filter(
    (w) => w.routineId && campaignIds.has(w.routineId) && w.startedAt >= chapterStart,
  ).length;

  return {
    now,
    profile,
    exercises: exercises.list,
    exerciseById: exercises.byId,
    workouts,
    state,
    achievements,
    equippedIds,
    equipped,
    routines,
    bodyWeights,
    photos,
    campaignRoutines,
    campaignStartedAt: start,
    nextMission,
    chapter,
    missionInChapter: doneThisChapter + 1,
  };
}

/** Loads game data and reloads it when the screen gains focus or data changes. */
export function useGameData() {
  const version = useDataVersion((s) => s.version);
  const [data, setData] = useState<GameData | null>(null);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(() => {
    let cancelled = false;
    loadGameData()
      .then((d) => {
        if (!cancelled) {
          setData(d);
          setError(null);
        }
      })
      .catch((e: unknown) => {
        if (!cancelled) setError(e instanceof Error ? e.message : String(e));
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useFocusEffect(reload);
  useEffect(() => reload(), [version, reload]);

  return { data, error, reload };
}
