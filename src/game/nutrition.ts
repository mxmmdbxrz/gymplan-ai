/**
 * Daily food targets from the player's body and goal.
 *
 * - Energy at rest: Mifflin-St Jeor equation (the one dietitians use most).
 * - Daily life: an activity factor for movement outside the gym.
 * - Training: about 5 kcal per kg per hour of lifting, spread over the week.
 * - Goal: fat loss eats ~20% less (max 750 kcal less), muscle gain ~5–10% more.
 * - Protein 1.6–2.2 g per kg, fat at least 25% of calories, carbs fill the rest.
 *
 * These are starting points. The weekly check-in compares the scale with the
 * plan and nudges calories (see `adjustForTrend`).
 */
import type { Activity, Experience, Goal, Sex } from './types';

export interface NutritionInput {
  sex: Sex;
  age: number;
  heightCm: number;
  weightKg: number;
  activity: Activity;
  goal: Goal;
  experience: Experience;
  daysPerWeek: number;
  sessionMinutes: number;
}

export interface NutritionTargets {
  kcal: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fiberG: number;
  waterMl: number;
  /** energy at complete rest */
  bmr: number;
  /** energy to stay the same weight */
  maintenance: number;
  /** expected change per week in kg (negative = losing) */
  weeklyChangeKg: number;
}

const ACTIVITY_FACTOR: Record<Activity, number> = {
  sedentary: 1.2,
  light: 1.3,
  moderate: 1.4,
  active: 1.5,
  very: 1.65,
};

export const ACTIVITY_OPTIONS: { value: Activity; label: string; detail: string }[] = [
  { value: 'sedentary', label: 'Mostly sitting', detail: 'Desk job, car, under 5,000 steps' },
  { value: 'light', label: 'A bit active', detail: '5,000–8,000 steps a day' },
  { value: 'moderate', label: 'On my feet', detail: '8,000–12,000 steps, or standing work' },
  { value: 'active', label: 'Very active', detail: 'Physical job or 12,000+ steps' },
  { value: 'very', label: 'Athlete / hard labour', detail: 'Heavy physical work all day' },
];

/** Energy burned at complete rest (Mifflin-St Jeor). */
export function bmr(sex: Sex, weightKg: number, heightCm: number, age: number): number {
  return 10 * weightKg + 6.25 * heightCm - 5 * age + (sex === 'male' ? 5 : -161);
}

/** Body mass index, kg/m². */
export function bmi(weightKg: number, heightCm: number): number {
  const m = heightCm / 100;
  return weightKg / (m * m);
}

const KCAL_PER_KG_FAT = 7700;

export function nutritionTargets(input: NutritionInput): NutritionTargets {
  const rest = bmr(input.sex, input.weightKg, input.heightCm, input.age);
  const training = (5 * input.weightKg * (input.sessionMinutes / 60) * input.daysPerWeek) / 7;
  const maintenance = rest * ACTIVITY_FACTOR[input.activity] + training;

  let kcal = maintenance;
  switch (input.goal) {
    case 'fatloss':
      kcal = maintenance - Math.min(750, maintenance * 0.2);
      break;
    case 'muscle':
      kcal = maintenance + Math.min(350, maintenance * (input.experience === 'beginner' ? 0.1 : 0.06));
      break;
    case 'strength':
      kcal = maintenance + Math.min(250, maintenance * 0.05);
      break;
    case 'fitness':
      kcal = maintenance;
      break;
  }
  const floor = input.sex === 'male' ? 1500 : 1200;
  kcal = Math.max(floor, kcal);

  // People with a lot of body fat need protein for their lean mass, not their full weight.
  const heightM = input.heightCm / 100;
  const referenceKg = bmi(input.weightKg, input.heightCm) > 30 ? 27 * heightM * heightM : input.weightKg;
  const proteinPerKg = input.goal === 'fatloss' ? 2.0 : input.goal === 'fitness' ? 1.6 : 1.8;
  const proteinG = proteinPerKg * referenceKg;
  const fatG = Math.max(0.6 * referenceKg, (kcal * 0.25) / 9);
  const carbsG = Math.max(50, (kcal - proteinG * 4 - fatG * 9) / 4);

  return {
    kcal: roundTo(kcal, 10),
    proteinG: Math.round(proteinG),
    carbsG: Math.round(carbsG),
    fatG: Math.round(fatG),
    fiberG: Math.round((kcal / 1000) * 14),
    waterMl: roundTo(input.weightKg * 35, 50),
    bmr: Math.round(rest),
    maintenance: roundTo(maintenance, 10),
    weeklyChangeKg: Math.round((((kcal - maintenance) * 7) / KCAL_PER_KG_FAT) * 100) / 100,
  };
}

/**
 * Weekly check-in: if the scale moves much faster or slower than planned,
 * change calories by 100–150 kcal. `actualKgPerWeek` comes from the body-weight log.
 */
export function adjustForTrend(targetKcal: number, plannedKgPerWeek: number, actualKgPerWeek: number): { kcal: number; reason: string } {
  const gap = actualKgPerWeek - plannedKgPerWeek;
  if (Math.abs(gap) < 0.15) return { kcal: targetKcal, reason: 'Right on plan. Keep going.' };
  if (gap < 0) {
    return { kcal: targetKcal + 100, reason: 'You are losing faster than planned, so eat 100 kcal more to keep your muscle.' };
  }
  return { kcal: targetKcal - 150, reason: 'The scale is moving slower than planned, so eat 150 kcal less.' };
}

function roundTo(value: number, step: number): number {
  return Math.round(value / step) * step;
}

/** Age in whole years from a birth year. */
export function ageFrom(birthYear: number, now = new Date()): number {
  return Math.max(13, now.getFullYear() - birthYear);
}

/**
 * A typical body weight for a height, used as the starting value in setup so
 * nobody has to type it. BMI ~24.5 for men and ~23 for women, a little more
 * after 40. The player can change it.
 */
export function typicalWeightKg(sex: Sex, heightCm: number, age: number): number {
  const bmiValue = (sex === 'male' ? 24.5 : 23) + (age >= 40 ? 0.8 : 0);
  const m = heightCm / 100;
  return Math.round(bmiValue * m * m * 2) / 2;
}
