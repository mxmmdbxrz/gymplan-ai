/** Food diary helpers for screens: the day's entries and the player's targets. */
import { useEffect, useState } from 'react';

import { listFoodLog } from '@/db/repo';
import type { FoodLogEntry } from '@/db/types';
import { ageFrom, nutritionTargets, type NutritionTargets } from '@/game/nutrition';
import type { Profile } from '@/game/types';

import { useDataVersion } from './gameData';

/** Calorie and macro targets, or null until the player has entered their body stats. */
export function targetsFor(profile: Profile | null, weightKg: number | null): NutritionTargets | null {
  if (!profile || !profile.sex || !profile.birthYear || !profile.heightCm || weightKg === null) return null;
  return nutritionTargets({
    sex: profile.sex,
    age: ageFrom(profile.birthYear),
    heightCm: profile.heightCm,
    weightKg,
    activity: profile.activity ?? 'light',
    goal: profile.goal,
    experience: profile.experience,
    daysPerWeek: profile.daysPerWeek,
    sessionMinutes: profile.sessionMinutes,
  });
}

/** The food entries of one day; reloads when anything is logged. */
export function useFoodDay(day: string): { entries: FoodLogEntry[] | null; error: string | null } {
  const version = useDataVersion((s) => s.version);
  const [result, setResult] = useState<{ day: string; version: number; entries: FoodLogEntry[] } | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    listFoodLog(day)
      .then((entries) => alive && setResult({ day, version, entries }))
      .catch((e: unknown) => alive && setError(e instanceof Error ? e.message : String(e)));
    return () => {
      alive = false;
    };
  }, [day, version]);
  return { entries: result && result.day === day ? result.entries : null, error };
}

export function totalsOf(entries: FoodLogEntry[]) {
  return entries.reduce(
    (t, e) => ({ kcal: t.kcal + e.kcal, protein: t.protein + e.protein, carbs: t.carbs + e.carbs, fat: t.fat + e.fat }),
    { kcal: 0, protein: 0, carbs: 0, fat: 0 },
  );
}
