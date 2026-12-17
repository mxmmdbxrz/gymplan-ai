/**
 * Daily meal plan: picks simple meals that fit the player's diet and scales
 * the portions so the day lands on their calorie target. Rule-based and
 * offline; an AI chef can replace it later with the same output shape.
 */
import { FOODS, foodById, macrosFor, type Food, type FoodTag } from '@/library/foods';

import type { Diet } from './types';

export type MealSlot = 'breakfast' | 'lunch' | 'dinner' | 'snack';

export const MEAL_LABELS: Record<MealSlot, string> = {
  breakfast: 'Breakfast',
  lunch: 'Lunch',
  dinner: 'Dinner',
  snack: 'Snack',
};

export const DIET_OPTIONS: { value: Diet; label: string; detail: string }[] = [
  { value: 'any', label: 'I eat everything', detail: 'Meat, fish, dairy, eggs' },
  { value: 'halal', label: 'Halal / no pork', detail: 'No pork; choose halal meat' },
  { value: 'pescatarian', label: 'Pescatarian', detail: 'Fish, no meat' },
  { value: 'vegetarian', label: 'Vegetarian', detail: 'No meat or fish' },
  { value: 'vegan', label: 'Vegan', detail: 'Plants only' },
];

const BLOCKED: Record<Diet, FoodTag[]> = {
  any: [],
  halal: ['pork'],
  pescatarian: ['meat', 'pork'],
  vegetarian: ['meat', 'pork', 'fish'],
  vegan: ['meat', 'pork', 'fish', 'dairy', 'egg', 'honey'],
};

export function foodAllowed(food: Food, diet: Diet): boolean {
  return !food.tags.some((t) => BLOCKED[diet].includes(t));
}

export function allowedFoods(diet: Diet): Food[] {
  return FOODS.filter((f) => foodAllowed(f, diet));
}

interface MealTemplate {
  id: string;
  name: string;
  slot: MealSlot;
  items: [foodId: string, grams: number][];
}

const t = (id: string, name: string, slot: MealSlot, items: [string, number][]): MealTemplate => ({ id, name, slot, items });

export const MEAL_TEMPLATES: MealTemplate[] = [
  // breakfast
  t('oats_whey', 'Protein oats with banana', 'breakfast', [['oats', 60], ['whey', 30], ['milk', 200], ['banana', 120]]),
  t('eggs_toast', 'Eggs on toast', 'breakfast', [['eggs', 150], ['wholegrain_bread', 70], ['tomato', 120]]),
  t('yogurt_bowl', 'Greek yogurt bowl', 'breakfast', [['greek_yogurt_2', 250], ['berries', 100], ['granola', 40], ['honey', 10]]),
  t('tofu_scramble', 'Tofu scramble on toast', 'breakfast', [['tofu', 200], ['wholegrain_bread', 70], ['spinach', 60], ['olive_oil', 5]]),
  t('vegan_oats', 'Peanut butter oats', 'breakfast', [['oats', 70], ['plant_protein', 30], ['banana', 120], ['peanut_butter', 16]]),
  t('cottage_fruit', 'Cottage cheese with fruit and nuts', 'breakfast', [['cottage_cheese', 250], ['berries', 100], ['almonds', 20]]),
  t('omelette', 'Omelette with toast', 'breakfast', [['eggs', 150], ['egg_whites', 100], ['bell_pepper', 80], ['cheddar', 20], ['white_bread', 60]]),
  t('buckwheat_kefir', 'Buckwheat with kefir', 'breakfast', [['buckwheat', 200], ['kefir', 250], ['berries', 80]]),
  // lunch
  t('chicken_rice', 'Chicken, rice and broccoli', 'lunch', [['chicken_breast', 150], ['white_rice', 200], ['broccoli', 150], ['olive_oil', 7]]),
  t('beef_potato', 'Beef and potato bowl', 'lunch', [['beef_lean_mince', 150], ['potato', 300], ['salad', 100], ['olive_oil', 7]]),
  t('tuna_wrap', 'Tuna wrap', 'lunch', [['tuna_can', 120], ['tortilla', 60], ['salad', 80], ['greek_yogurt_0', 50]]),
  t('lentil_bowl', 'Lentil and quinoa bowl', 'lunch', [['lentils', 200], ['quinoa', 150], ['spinach', 60], ['olive_oil', 10], ['hummus', 40]]),
  t('turkey_sandwich', 'Turkey sandwich', 'lunch', [['turkey_breast', 100], ['wholegrain_bread', 105], ['cheddar', 20], ['tomato', 80], ['cucumber', 80]]),
  t('salmon_sweet_potato', 'Salmon and sweet potato', 'lunch', [['salmon', 150], ['sweet_potato', 250], ['green_beans', 150]]),
  t('chickpea_curry', 'Chickpea curry with rice', 'lunch', [['chickpeas', 200], ['white_rice', 180], ['spinach', 80], ['olive_oil', 10]]),
  t('buckwheat_chicken', 'Buckwheat with chicken thigh', 'lunch', [['chicken_thigh', 150], ['buckwheat', 250], ['cucumber', 100], ['tomato', 100]]),
  t('egg_salad_wrap', 'Egg and hummus wrap', 'lunch', [['eggs', 100], ['tortilla', 60], ['hummus', 50], ['salad', 80]]),
  // dinner
  t('salmon_rice', 'Salmon, rice and vegetables', 'dinner', [['salmon', 150], ['brown_rice', 200], ['mixed_veg', 150]]),
  t('beef_pasta', 'Lean beef pasta', 'dinner', [['beef_lean_mince', 130], ['pasta', 220], ['tomato', 150], ['mozzarella_light', 20]]),
  t('tofu_stirfry', 'Tofu stir-fry', 'dinner', [['tofu', 200], ['white_rice', 200], ['mixed_veg', 200], ['olive_oil', 10]]),
  t('fajitas', 'Chicken fajitas', 'dinner', [['chicken_breast', 150], ['tortilla', 120], ['bell_pepper', 150], ['avocado', 50]]),
  t('cod_potatoes', 'White fish and potatoes', 'dinner', [['cod', 200], ['potato', 300], ['broccoli', 150], ['butter', 10]]),
  t('tempeh_quinoa', 'Tempeh and quinoa', 'dinner', [['tempeh', 150], ['quinoa', 180], ['broccoli', 150], ['olive_oil', 7]]),
  t('pork_veg', 'Pork loin with potatoes', 'dinner', [['pork_loin', 150], ['potato', 250], ['carrot', 120]]),
  t('shrimp_bowl', 'Shrimp rice bowl', 'dinner', [['shrimp', 180], ['brown_rice', 200], ['edamame', 80], ['bell_pepper', 100]]),
  t('bean_chili', 'Black bean chili with rice', 'dinner', [['black_beans', 250], ['white_rice', 150], ['tomato', 150], ['avocado', 50]]),
  t('steak_potato', 'Steak, potatoes and salad', 'dinner', [['beef_steak', 180], ['potato', 250], ['salad', 100], ['olive_oil', 7]]),
  // snacks
  t('shake_banana', 'Protein shake and banana', 'snack', [['whey', 30], ['milk', 250], ['banana', 120]]),
  t('yogurt_almonds', 'Greek yogurt with almonds', 'snack', [['greek_yogurt_0', 200], ['almonds', 20]]),
  t('apple_pb', 'Apple and peanut butter', 'snack', [['apple', 180], ['peanut_butter', 16]]),
  t('ricecakes_hummus', 'Rice cakes with hummus', 'snack', [['rice_cakes', 27], ['hummus', 60]]),
  t('cottage_berries', 'Cottage cheese and berries', 'snack', [['cottage_cheese', 200], ['berries', 100]]),
  t('vegan_shake', 'Plant protein shake', 'snack', [['plant_protein', 30], ['banana', 120], ['almonds', 15]]),
  t('edamame_snack', 'Edamame', 'snack', [['edamame', 150]]),
  t('kefir_dates', 'Kefir and dates', 'snack', [['kefir', 300], ['dates', 24]]),
];

/** Share of the day's calories for each meal. */
export function mealSlots(mealsPerDay: number): { slot: MealSlot; share: number }[] {
  if (mealsPerDay <= 3) {
    return [
      { slot: 'breakfast', share: 0.3 },
      { slot: 'lunch', share: 0.35 },
      { slot: 'dinner', share: 0.35 },
    ];
  }
  if (mealsPerDay === 4) {
    return [
      { slot: 'breakfast', share: 0.25 },
      { slot: 'lunch', share: 0.3 },
      { slot: 'snack', share: 0.15 },
      { slot: 'dinner', share: 0.3 },
    ];
  }
  return [
    { slot: 'breakfast', share: 0.22 },
    { slot: 'snack', share: 0.1 },
    { slot: 'lunch', share: 0.28 },
    { slot: 'snack', share: 0.12 },
    { slot: 'dinner', share: 0.28 },
  ];
}

export interface PlannedItem {
  foodId: string;
  name: string;
  grams: number;
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
}

export interface PlannedMeal {
  slot: MealSlot;
  templateId: string;
  name: string;
  items: PlannedItem[];
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
}

export interface DayPlan {
  meals: PlannedMeal[];
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
}

function templateAllowed(template: MealTemplate, diet: Diet): boolean {
  return template.items.every(([id]) => {
    const food = foodById(id);
    return food !== undefined && foodAllowed(food, diet);
  });
}

function templateKcal(template: MealTemplate): number {
  return template.items.reduce((sum, [id, grams]) => sum + macrosFor(foodById(id)!, grams).kcal, 0);
}

/** Small seeded random so "shuffle" gives a new but repeatable plan. */
function seeded(seed: number) {
  let x = Math.abs(Math.floor(seed)) % 2147483647 || 1;
  return () => {
    x = (x * 48271) % 2147483647;
    return x / 2147483647;
  };
}

function roundGrams(grams: number): number {
  if (grams < 20) return Math.max(5, Math.round(grams));
  return Math.round(grams / 5) * 5;
}

export function buildDayPlan({ kcal, diet, mealsPerDay, seed = 1 }: { kcal: number; diet: Diet; mealsPerDay: number; seed?: number }): DayPlan {
  const random = seeded(seed);
  const used = new Set<string>();
  const meals: PlannedMeal[] = mealSlots(mealsPerDay).map(({ slot, share }) => {
    const options = MEAL_TEMPLATES.filter((m) => m.slot === slot && templateAllowed(m, diet));
    const fresh = options.filter((m) => !used.has(m.id));
    const pool = fresh.length > 0 ? fresh : options;
    const template = pool[Math.floor(random() * pool.length)];
    used.add(template.id);
    const scale = Math.min(2, Math.max(0.5, (kcal * share) / templateKcal(template)));
    const items = template.items.map(([foodId, grams]) => {
      const food = foodById(foodId)!;
      const g = roundGrams(grams * scale);
      return { foodId, name: food.name, grams: g, ...macrosFor(food, g) };
    });
    return { slot, templateId: template.id, name: template.name, items, ...sumMacros(items) };
  });
  return { meals, ...sumMacros(meals) };
}

export function sumMacros(list: { kcal: number; protein: number; carbs: number; fat: number }[]) {
  const total = list.reduce(
    (acc, x) => ({ kcal: acc.kcal + x.kcal, protein: acc.protein + x.protein, carbs: acc.carbs + x.carbs, fat: acc.fat + x.fat }),
    { kcal: 0, protein: 0, carbs: 0, fat: 0 },
  );
  return {
    kcal: Math.round(total.kcal),
    protein: Math.round(total.protein),
    carbs: Math.round(total.carbs),
    fat: Math.round(total.fat),
  };
}
