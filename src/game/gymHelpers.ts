/**
 * Small gym helpers: which plates to load, warm-up sets before heavy lifts,
 * and good replacements when a machine is busy.
 */
import { movementOf } from './movements';
import type { ExerciseInfo, Units } from './types';
import { kgToDisplay, roundToStep } from './units';

// ——— Plate calculator ———

const KG_PLATES = [25, 20, 15, 10, 5, 2.5, 1.25];
const LB_PLATES = [45, 35, 25, 10, 5, 2.5];

/**
 * Plates for each side of a standard bar (20 kg / 45 lb).
 * Returns null when the weight is lighter than the empty bar.
 */
export function platesPerSide(totalKg: number, units: Units): { plates: number[]; leftover: number } | null {
  const bar = units === 'kg' ? 20 : 45;
  const total = Math.round(kgToDisplay(totalKg, units) * 100) / 100;
  if (total < bar - 0.01) return null;
  let side = (total - bar) / 2;
  const plates: number[] = [];
  for (const p of units === 'kg' ? KG_PLATES : LB_PLATES) {
    while (side >= p - 0.001) {
      plates.push(p);
      side -= p;
    }
  }
  return { plates, leftover: Math.round(side * 100) / 100 };
}

/** "25 + 10 + 2.5 per side", "just the bar" */
export function platesText(totalKg: number, units: Units): string | null {
  const r = platesPerSide(totalKg, units);
  if (!r) return null;
  if (r.plates.length === 0) return 'Just the bar';
  return `${r.plates.join(' + ')} ${units} per side${r.leftover > 0 ? ` (+${r.leftover} short)` : ''}`;
}

// ——— Warm-up sets ———

/**
 * Warm-up sets before a heavy compound lift, lighter and lighter in reps.
 * Barbell: empty bar × 10, then ~50% × 5, ~70% × 3, ~85% × 2 (only the ones that fit).
 * Dumbbells: ~50% × 8, ~75% × 4. Nothing for light weights or isolation moves.
 */
export function warmupSets(exercise: Pick<ExerciseInfo, 'equipment' | 'mechanic'>, workKg: number): { weightKg: number; reps: number }[] {
  if (exercise.mechanic !== 'compound') return [];
  if (exercise.equipment === 'barbell') {
    if (workKg < 40) return [];
    const plan: [number, number][] = [
      [20, 10],
      [workKg * 0.5, 5],
      [workKg * 0.7, 3],
      [workKg * 0.85, 2],
    ];
    const out: { weightKg: number; reps: number }[] = [];
    for (const [w, reps] of plan) {
      const weightKg = Math.max(20, roundToStep(w, 2.5));
      const prev = out.at(-1)?.weightKg ?? 0;
      if (weightKg <= prev || weightKg >= workKg - 2.5) continue;
      out.push({ weightKg, reps });
    }
    return out;
  }
  if (exercise.equipment === 'dumbbell') {
    if (workKg < 16) return [];
    return [
      { weightKg: roundToStep(workKg * 0.5, 2), reps: 8 },
      { weightKg: roundToStep(workKg * 0.75, 2), reps: 4 },
    ].filter((s, i, all) => s.weightKg < workKg && (i === 0 || s.weightKg > all[i - 1].weightKg));
  }
  return [];
}

// ——— Exercise swap ———

type Swappable = ExerciseInfo & { level?: string | null; force?: string | null };

/** Exercises that train the same thing in the same way, best first (same kit first). */
export function alternativesFor<T extends Swappable>(exercise: T, library: T[], limit = 8): T[] {
  const movement = movementOf(exercise);
  const main = exercise.primary[0];
  if (!main) return [];
  return library
    .filter((e) => e.id !== exercise.id && e.primary[0] === main && e.category === exercise.category && movementOf(e) === movement)
    .map((e) => {
      let score = 0;
      if (e.equipment === exercise.equipment) score += 2;
      if (e.mechanic === exercise.mechanic) score += 1;
      if (e.level === 'beginner' || e.level === 'intermediate') score += 0.5;
      return { e, score };
    })
    .sort((a, b) => b.score - a.score || a.e.name.localeCompare(b.e.name))
    .slice(0, limit)
    .map((x) => x.e);
}
