/**
 * Sample data for store screenshots (development builds only).
 *
 * In the browser console of `npx expo start --web`: `await __seedDemo()`, then reload the page.
 * It wipes this browser's data and fills in a profile on "Full Body Foundations",
 * six weeks of workouts that progress like a real lifter, body weights and today's food.
 */
import {
  addBodyWeight,
  addFoodLog,
  dayKey,
  listRoutines,
  replaceCampaign,
  saveEquippedGear,
  saveFinishedWorkout,
  saveProfile,
  setWater,
  wipeAllData,
} from '@/db/repo';
import { STARTING_GEAR } from '@/game/gear';
import { programById, programToDays } from '@/game/programs';
import type { Profile } from '@/game/types';
import { builtInExercise } from '@/library/exercises';
import { draftFromRoutine } from '@/state/activeWorkout';
import { bumpData } from '@/state/gameData';

const DAY = 24 * 60 * 60 * 1000;

/** Local 18:00 on the day `daysAgo` days before today. */
function eveningOf(daysAgo: number): number {
  const d = new Date();
  d.setHours(18, 0, 0, 0);
  return d.getTime() - daysAgo * DAY;
}

export async function seedDemoData(): Promise<{ workouts: number; lastWorkoutId: string }> {
  await wipeAllData();
  const startDaysAgo = 41;
  const profile: Profile = {
    heroName: 'Kai',
    hair: 'spiky',
    hairColor: 'black',
    skin: 'warm',
    goal: 'muscle',
    experience: 'intermediate',
    daysPerWeek: 3,
    sessionMinutes: 60,
    equipment: 'gym',
    units: 'kg',
    restSeconds: 90,
    createdAt: eveningOf(startDaysAgo + 1),
    sex: 'male',
    birthYear: new Date().getFullYear() - 27,
    heightCm: 180,
    targetWeightKg: 80,
    activity: 'moderate',
    focus: ['chest', 'back'],
    limits: [],
    kit: [],
    diet: 'any',
    mealsPerDay: 3,
    coachStyle: 'hype',
    coachVoice: false,
    adult: true,
    photoEvery: 'month',
    programId: 'gym-full-body-3',
    autoWarmup: true,
    reminders: false,
    reminderHour: 18,
  };
  await saveProfile(profile);
  await saveEquippedGear({ ...STARTING_GEAR });
  const program = programById('gym-full-body-3');
  if (!program) throw new Error('Program gym-full-body-3 is missing');
  await replaceCampaign(programToDays(program, builtInExercise, []));
  const days = (await listRoutines()).filter((r) => r.isCampaign).sort((a, b) => a.position - b.position);

  // Body weight: a slow cut from 83.4 kg, one weigh-in a week.
  for (let week = 0; week <= 6; week++) {
    await addBodyWeight(Math.round((83.4 - week * 0.45) * 10) / 10, eveningOf(startDaysAgo - week * 7) - 10 * 60 * 60 * 1000);
  }

  // Three sessions a week (gaps of 2, 2, 3 days), the last one yesterday.
  const gaps = [2, 2, 3];
  const sessionDaysAgo: number[] = [];
  for (let d = startDaysAgo, i = 0; d >= 1; d -= gaps[i % 3], i++) sessionDaysAgo.push(d);
  if (sessionDaysAgo[sessionDaysAgo.length - 1] !== 1) sessionDaysAgo.push(1);

  let lastWorkoutId = '';
  for (const [i, daysAgo] of sessionDaysAgo.entries()) {
    const routine = days[i % days.length];
    const draft = await draftFromRoutine(routine);
    const startedAt = eveningOf(daysAgo);
    draft.startedAt = startedAt;
    draft.exercises = draft.exercises.map((e) => ({
      ...e,
      sets: e.sets.map((s, n) => ({
        ...s,
        done: true,
        weightKg: s.weightKg ?? 0,
        // Hit the top of the rep range most weeks so the weights go up; the odd set falls one short.
        reps: s.type === 'warmup' ? (s.reps ?? 5) : (n + i) % 5 === 4 ? Math.max(1, e.settings.repMax - 1) : e.settings.repMax,
      })),
    }));
    lastWorkoutId = await saveFinishedWorkout(draft, startedAt + 58 * 60 * 1000);
  }

  // Today's food and water.
  const today = dayKey();
  await addFoodLog([
    { day: today, meal: 'breakfast', foodId: null, name: 'Oats with milk and banana', grams: 350, kcal: 520, protein: 22, carbs: 84, fat: 11 },
    { day: today, meal: 'breakfast', foodId: null, name: 'Eggs (3)', grams: 150, kcal: 215, protein: 19, carbs: 1, fat: 15 },
    { day: today, meal: 'lunch', foodId: null, name: 'Chicken, rice and salad', grams: 450, kcal: 640, protein: 52, carbs: 78, fat: 13 },
    { day: today, meal: 'snack', foodId: null, name: 'Greek yogurt with berries', grams: 250, kcal: 210, protein: 20, carbs: 24, fat: 4 },
  ]);
  await setWater(today, 1750);

  bumpData();
  // Reload the page after this to see it.
  return { workouts: sessionDaysAgo.length, lastWorkoutId };
}
