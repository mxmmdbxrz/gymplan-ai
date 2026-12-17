import { describe, expect, it } from '@jest/globals';

import { builtInExercise, demoImageUrls, metricFor } from '@/library/exercises';
import { FOODS, foodById } from '@/library/foods';

import { COACH_STYLES, coachLine, effectiveStyle, type CoachEvent } from './coach';
import { HAIR_STYLES, safeHairStyle } from './heroStyle';
import { buildDayPlan, DIET_OPTIONS, foodAllowed, MEAL_TEMPLATES } from './mealPlan';
import { adjustForTrend, bmr, nutritionTargets } from './nutrition';
import {
  countSwaps,
  PROGRAM_CATEGORIES,
  PROGRAMS,
  programById,
  programToDays,
  recommendPrograms,
  scoreProgram,
  SWAP_TABLE,
} from './programs';

describe('program library', () => {
  it('has at least 25 programs with unique ids, in every category', () => {
    expect(PROGRAMS.length).toBeGreaterThanOrEqual(25);
    expect(new Set(PROGRAMS.map((p) => p.id)).size).toBe(PROGRAMS.length);
    for (const c of PROGRAM_CATEGORIES) expect(PROGRAMS.some((p) => p.category === c.value)).toBe(true);
  });

  it('uses only exercises that exist in the library', () => {
    const missing: string[] = [];
    for (const p of PROGRAMS)
      for (const d of p.days)
        for (const [id, sets, low, high] of d.rows) {
          if (!builtInExercise(id)) missing.push(`${p.id}: ${id}`);
          expect(sets).toBeGreaterThan(0);
          expect(high).toBeGreaterThanOrEqual(low);
        }
    expect(missing).toEqual([]);
  });

  it('only swaps to exercises that exist', () => {
    const missing: string[] = [];
    for (const table of Object.values(SWAP_TABLE))
      for (const [from, to] of Object.entries(table)) {
        if (!builtInExercise(from)) missing.push(from);
        if (to !== null && !builtInExercise(to)) missing.push(to);
      }
    expect(missing).toEqual([]);
  });

  it('turns a program into campaign days and applies knee swaps', () => {
    const p = programById('gym-full-body-3')!;
    const days = programToDays(p, builtInExercise);
    expect(days.map((d) => d.name)).toEqual(['Full Body A', 'Full Body B', 'Full Body C']);
    expect(days[0].exercises[0].exerciseId).toBe('Barbell_Squat');
    const knees = programToDays(p, builtInExercise, ['knees']);
    const ids = knees.flatMap((d) => d.exercises.map((e) => e.exerciseId));
    expect(ids).not.toContain('Barbell_Squat');
    expect(ids).not.toContain('Dumbbell_Lunges');
    expect(countSwaps(p, ['knees'])).toBeGreaterThan(0);
    // no duplicates inside a day after swapping
    for (const d of knees) expect(new Set(d.exercises.map((e) => e.exerciseId)).size).toBe(d.exercises.length);
  });

  it('recommends gym programs to gym-goers and bodyweight programs to people without kit', () => {
    const gym = recommendPrograms({ goal: 'muscle', experience: 'beginner', daysPerWeek: 3, sessionMinutes: 60, equipment: 'gym' });
    expect(gym[0].category).toBe('gym');
    expect(gym[0].level).toBe('beginner');
    const none = recommendPrograms({ goal: 'fatloss', experience: 'beginner', daysPerWeek: 3, sessionMinutes: 30, equipment: 'bodyweight' });
    expect(['bodyweight', 'travel']).toContain(none[0].category);
    // kettlebell programs need a kettlebell
    expect(none.some((p) => p.category === 'kettlebell')).toBe(false);
    const kb = programById('kb-starter-3')!;
    expect(scoreProgram(kb, { goal: 'fitness', experience: 'beginner', daysPerWeek: 3, sessionMinutes: 30, equipment: 'bodyweight', kit: ['kettlebell'] })).toBeGreaterThan(0);
  });
});

describe('exercise extras', () => {
  it('measures cardio in minutes and planks in seconds', () => {
    expect(metricFor(builtInExercise('Rowing_Stationary'))).toBe('min');
    expect(metricFor(builtInExercise('WR_Running_Outdoor'))).toBe('min');
    expect(metricFor(builtInExercise('Plank'))).toBe('sec');
    expect(metricFor(builtInExercise('Barbell_Squat'))).toBe('reps');
  });

  it('links two demo pictures for dataset exercises and none for our own', () => {
    expect(demoImageUrls(builtInExercise('Barbell_Squat')!)).toHaveLength(2);
    expect(demoImageUrls(builtInExercise('WR_Burpee')!)).toEqual([]);
  });
});

describe('nutrition targets', () => {
  const base = {
    sex: 'male' as const,
    age: 30,
    heightCm: 180,
    weightKg: 80,
    activity: 'light' as const,
    experience: 'beginner' as const,
    daysPerWeek: 3,
    sessionMinutes: 60,
  };

  it('uses Mifflin-St Jeor for resting energy', () => {
    expect(Math.round(bmr('male', 80, 180, 30))).toBe(1780);
    expect(Math.round(bmr('female', 60, 165, 30))).toBe(1320);
  });

  it('eats less to lose fat and more to build muscle', () => {
    const lose = nutritionTargets({ ...base, goal: 'fatloss' });
    const gain = nutritionTargets({ ...base, goal: 'muscle' });
    const keep = nutritionTargets({ ...base, goal: 'fitness' });
    expect(lose.kcal).toBeLessThan(keep.kcal);
    expect(gain.kcal).toBeGreaterThan(keep.kcal);
    expect(lose.weeklyChangeKg).toBeLessThan(0);
    expect(lose.proteinG).toBe(160); // 2.0 g/kg
    expect(keep.kcal - lose.kcal).toBeLessThanOrEqual(750);
  });

  it('adds up: protein, fat and carbs make the calories', () => {
    const t = nutritionTargets({ ...base, goal: 'muscle' });
    const fromMacros = t.proteinG * 4 + t.carbsG * 4 + t.fatG * 9;
    expect(Math.abs(fromMacros - t.kcal)).toBeLessThan(40);
  });

  it('never goes below a safe floor', () => {
    const t = nutritionTargets({ ...base, sex: 'female', weightKg: 45, heightCm: 150, age: 60, activity: 'sedentary', goal: 'fatloss', daysPerWeek: 0 });
    expect(t.kcal).toBeGreaterThanOrEqual(1200);
  });

  it('nudges calories when the scale moves off plan', () => {
    expect(adjustForTrend(2000, -0.5, -0.5).kcal).toBe(2000);
    expect(adjustForTrend(2000, -0.5, -1.2).kcal).toBe(2100);
    expect(adjustForTrend(2000, -0.5, 0).kcal).toBe(1850);
  });
});

describe('meal plan', () => {
  it('only uses foods that exist', () => {
    for (const m of MEAL_TEMPLATES) for (const [id] of m.items) expect(foodById(id)).toBeDefined();
    expect(FOODS.length).toBeGreaterThan(60);
  });

  it('lands close to the calorie target for every diet and meal count', () => {
    for (const { value: diet } of DIET_OPTIONS)
      for (const meals of [3, 4, 5])
        for (const kcal of [1600, 2400, 3200])
          for (const seed of [1, 7, 42]) {
            const plan = buildDayPlan({ kcal, diet, mealsPerDay: meals, seed });
            expect(plan.meals).toHaveLength(meals);
            expect(Math.abs(plan.kcal - kcal) / kcal).toBeLessThan(0.15);
            for (const meal of plan.meals) for (const item of meal.items) expect(foodAllowed(foodById(item.foodId)!, diet)).toBe(true);
          }
  });

  it('gives a different plan when shuffled', () => {
    const a = buildDayPlan({ kcal: 2200, diet: 'any', mealsPerDay: 4, seed: 1 });
    const b = buildDayPlan({ kcal: 2200, diet: 'any', mealsPerDay: 4, seed: 2 });
    expect(a.meals.map((m) => m.templateId).join()).not.toBe(b.meals.map((m) => m.templateId).join());
  });
});

describe('coach', () => {
  const events: CoachEvent[] = ['welcome', 'comeback', 'start', 'set', 'target', 'last', 'rest', 'record', 'finish'];

  it('has a line for every style and moment', () => {
    for (const { value } of COACH_STYLES)
      for (const e of events) for (const pick of [0, 0.5, 0.999]) expect(coachLine(value, e, 'Kai', pick).length).toBeGreaterThan(3);
  });

  it('fills in the name and shouts in drill-sergeant mode', () => {
    expect(coachLine('friend', 'welcome', 'Kai', 0)).toContain('Kai');
    const line = coachLine('sergeant', 'set', 'Kai', 0);
    expect(line).toBe(line.toUpperCase());
  });

  it('keeps the swearing coach off unless the player is 18+', () => {
    expect(effectiveStyle('savage', false)).toBe('hype');
    expect(effectiveStyle('savage', true)).toBe('savage');
    expect(effectiveStyle(undefined, true)).toBe('friend');
  });
});

describe('hero look', () => {
  it('has ten hair styles and falls back for unknown ones', () => {
    expect(HAIR_STYLES).toHaveLength(10);
    expect(safeHairStyle('afro-mullet')).toBe('spiky');
    expect(safeHairStyle('bun')).toBe('bun');
  });
});
