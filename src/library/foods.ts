/**
 * A small offline food list: common foods with calories and macros per 100 g
 * (approximate values based on USDA FoodData Central, which is public domain).
 * Enough to log most meals without internet. A barcode scanner and a bigger
 * online database can come later.
 */
export type FoodTag = 'meat' | 'pork' | 'fish' | 'dairy' | 'egg' | 'honey' | 'plant';

export interface Food {
  id: string;
  name: string;
  /** per 100 g */
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  /** a normal portion */
  serving: { grams: number; label: string };
  tags: FoodTag[];
}

type Row = [id: string, name: string, kcal: number, protein: number, carbs: number, fat: number, servingG: number, servingLabel: string, tags: FoodTag[]];

const ROWS: Row[] = [
  // protein
  ['chicken_breast', 'Chicken breast, cooked', 165, 31, 0, 3.6, 150, '1 breast', ['meat']],
  ['chicken_thigh', 'Chicken thigh, cooked, no skin', 209, 26, 0, 10.9, 120, '1 thigh', ['meat']],
  ['turkey_breast', 'Turkey breast, cooked', 147, 30, 0, 2.1, 100, '1 portion', ['meat']],
  ['beef_lean_mince', 'Lean beef mince 5%, cooked', 170, 26, 0, 7, 125, '1 portion', ['meat']],
  ['beef_steak', 'Beef steak (sirloin), cooked', 206, 30, 0, 9, 180, '1 steak', ['meat']],
  ['pork_loin', 'Pork loin, cooked', 196, 27, 0, 9, 150, '1 chop', ['pork']],
  ['ham', 'Ham, sliced', 145, 21, 1.5, 6, 30, '1 slice', ['pork']],
  ['salmon', 'Salmon, cooked', 206, 22, 0, 12, 150, '1 fillet', ['fish']],
  ['tuna_can', 'Tuna in water, canned', 116, 26, 0, 1, 120, '1 can', ['fish']],
  ['cod', 'Cod / white fish, cooked', 105, 23, 0, 0.9, 150, '1 fillet', ['fish']],
  ['shrimp', 'Shrimp / prawns, cooked', 99, 24, 0.2, 0.3, 120, '1 portion', ['fish']],
  ['eggs', 'Egg', 143, 12.6, 0.7, 9.5, 50, '1 egg', ['egg']],
  ['egg_whites', 'Egg whites', 52, 11, 0.7, 0.2, 100, '3 whites', ['egg']],
  ['greek_yogurt_0', 'Greek yogurt 0%', 59, 10, 3.6, 0.4, 170, '1 pot', ['dairy']],
  ['greek_yogurt_2', 'Greek yogurt 2%', 73, 10, 4, 2, 170, '1 pot', ['dairy']],
  ['cottage_cheese', 'Cottage cheese 2%', 84, 11, 4.3, 2.3, 200, '1 cup', ['dairy']],
  ['milk', 'Milk 1.5% (ml)', 47, 3.4, 4.9, 1.5, 250, '1 glass', ['dairy']],
  ['kefir', 'Kefir 1% (ml)', 40, 3.4, 4.5, 1, 250, '1 glass', ['dairy']],
  ['cheddar', 'Cheese (cheddar)', 403, 25, 1.3, 33, 30, '1 slice', ['dairy']],
  ['mozzarella_light', 'Mozzarella, light', 254, 24, 2.8, 16, 30, '1 portion', ['dairy']],
  ['whey', 'Whey protein powder', 400, 80, 8, 6, 30, '1 scoop', ['dairy']],
  ['plant_protein', 'Plant protein powder', 380, 78, 5, 6, 30, '1 scoop', ['plant']],
  ['tofu', 'Tofu, firm', 144, 17, 3, 9, 150, '1/2 block', ['plant']],
  ['tempeh', 'Tempeh', 192, 20, 7.6, 11, 100, '1 portion', ['plant']],
  ['lentils', 'Lentils, cooked', 116, 9, 20, 0.4, 200, '1 cup', ['plant']],
  ['chickpeas', 'Chickpeas, cooked', 164, 8.9, 27, 2.6, 160, '1 cup', ['plant']],
  ['black_beans', 'Black beans, cooked', 132, 8.9, 24, 0.5, 170, '1 cup', ['plant']],
  ['edamame', 'Edamame', 121, 12, 9, 5, 150, '1 cup', ['plant']],
  // carbs
  ['white_rice', 'White rice, cooked', 130, 2.7, 28, 0.3, 200, '1 cup', ['plant']],
  ['brown_rice', 'Brown rice, cooked', 123, 2.7, 26, 1, 200, '1 cup', ['plant']],
  ['buckwheat', 'Buckwheat, cooked', 92, 3.4, 20, 0.6, 200, '1 cup', ['plant']],
  ['oats', 'Oats, dry', 389, 17, 66, 7, 50, '1/2 cup', ['plant']],
  ['pasta', 'Pasta, cooked', 158, 5.8, 31, 0.9, 200, '1 plate', ['plant']],
  ['wholegrain_bread', 'Wholegrain bread', 247, 13, 41, 3.4, 35, '1 slice', ['plant']],
  ['white_bread', 'White bread', 265, 9, 49, 3.2, 30, '1 slice', ['plant']],
  ['potato', 'Potato, boiled', 87, 1.9, 20, 0.1, 200, '1 large', ['plant']],
  ['sweet_potato', 'Sweet potato, baked', 90, 2, 21, 0.2, 200, '1 medium', ['plant']],
  ['quinoa', 'Quinoa, cooked', 120, 4.4, 21, 1.9, 185, '1 cup', ['plant']],
  ['tortilla', 'Tortilla wrap', 310, 8, 52, 7.5, 60, '1 wrap', ['plant']],
  ['granola', 'Granola', 471, 10, 64, 20, 45, '1/2 cup', ['plant']],
  ['rice_cakes', 'Rice cakes', 387, 8, 82, 2.8, 9, '1 cake', ['plant']],
  // fruit and veg
  ['banana', 'Banana', 89, 1.1, 23, 0.3, 120, '1 banana', ['plant']],
  ['apple', 'Apple', 52, 0.3, 14, 0.2, 180, '1 apple', ['plant']],
  ['orange', 'Orange', 47, 0.9, 12, 0.1, 130, '1 orange', ['plant']],
  ['berries', 'Berries, mixed', 50, 0.8, 12, 0.3, 100, '1 cup', ['plant']],
  ['grapes', 'Grapes', 69, 0.7, 18, 0.2, 100, '1 cup', ['plant']],
  ['dates', 'Dates, dried', 282, 2.5, 75, 0.4, 24, '3 dates', ['plant']],
  ['broccoli', 'Broccoli', 35, 2.4, 7, 0.4, 150, '1 cup', ['plant']],
  ['spinach', 'Spinach', 23, 2.9, 3.6, 0.4, 60, '2 handfuls', ['plant']],
  ['salad', 'Mixed salad leaves', 17, 1.2, 3.3, 0.2, 80, '1 bowl', ['plant']],
  ['tomato', 'Tomato', 18, 0.9, 3.9, 0.2, 120, '1 tomato', ['plant']],
  ['cucumber', 'Cucumber', 15, 0.7, 3.6, 0.1, 100, '1/2 cucumber', ['plant']],
  ['carrot', 'Carrot', 41, 0.9, 10, 0.2, 80, '1 carrot', ['plant']],
  ['bell_pepper', 'Bell pepper', 31, 1, 6, 0.3, 120, '1 pepper', ['plant']],
  ['mixed_veg', 'Frozen mixed vegetables, cooked', 65, 3.3, 13, 0.5, 150, '1 cup', ['plant']],
  ['green_beans', 'Green beans', 35, 1.9, 7.9, 0.3, 125, '1 cup', ['plant']],
  // fats
  ['olive_oil', 'Olive oil', 884, 0, 0, 100, 10, '1 tbsp', ['plant']],
  ['butter', 'Butter', 717, 0.9, 0.1, 81, 10, '1 tsp+', ['dairy']],
  ['peanut_butter', 'Peanut butter', 588, 25, 20, 50, 16, '1 tbsp', ['plant']],
  ['almonds', 'Almonds', 579, 21, 22, 50, 28, '1 handful', ['plant']],
  ['walnuts', 'Walnuts', 654, 15, 14, 65, 28, '1 handful', ['plant']],
  ['avocado', 'Avocado', 160, 2, 8.5, 14.7, 75, '1/2 avocado', ['plant']],
  ['dark_chocolate', 'Dark chocolate 70%', 598, 7.8, 46, 43, 20, '2 squares', ['plant']],
  ['hummus', 'Hummus', 166, 7.9, 14, 9.6, 50, '3 tbsp', ['plant']],
  // other
  ['honey', 'Honey', 304, 0.3, 82, 0, 15, '1 tbsp', ['honey']],
  ['sugar', 'Sugar', 387, 0, 100, 0, 5, '1 tsp', ['plant']],
  ['protein_bar', 'Protein bar', 350, 30, 35, 11, 60, '1 bar', ['dairy']],
  ['pizza', 'Pizza', 266, 11, 33, 10, 110, '1 slice', ['dairy']],
  ['burger', 'Burger (fast food)', 250, 13, 24, 11, 220, '1 burger', ['meat', 'dairy']],
  ['fries', 'French fries', 312, 3.4, 41, 15, 120, '1 medium', ['plant']],
  ['latte', 'Latte, whole milk (ml)', 56, 3.3, 4.7, 2.7, 350, '1 cup', ['dairy']],
  ['cola', 'Cola (ml)', 42, 0, 10.6, 0, 330, '1 can', ['plant']],
  ['orange_juice', 'Orange juice (ml)', 45, 0.7, 10, 0.2, 250, '1 glass', ['plant']],
  ['beer', 'Beer (ml)', 43, 0.5, 3.6, 0, 500, '1 pint', ['plant']],
];

export const FOODS: Food[] = ROWS.map(([id, name, kcal, protein, carbs, fat, grams, label, tags]) => ({
  id,
  name,
  kcal,
  protein,
  carbs,
  fat,
  serving: { grams, label },
  tags,
}));

const byId = new Map(FOODS.map((f) => [f.id, f]));

export function foodById(id: string): Food | undefined {
  return byId.get(id);
}

/** Calories and macros of `grams` of a food. */
export function macrosFor(food: Pick<Food, 'kcal' | 'protein' | 'carbs' | 'fat'>, grams: number) {
  const k = grams / 100;
  return {
    kcal: Math.round(food.kcal * k),
    protein: Math.round(food.protein * k * 10) / 10,
    carbs: Math.round(food.carbs * k * 10) / 10,
    fat: Math.round(food.fat * k * 10) / 10,
  };
}

export function searchFoods(query: string): Food[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return FOODS;
  return FOODS.filter((f) => words.every((w) => f.name.toLowerCase().includes(w)));
}
