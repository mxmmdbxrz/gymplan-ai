/**
 * Estimated one-rep max (Epley formula): 1RM = w × (1 + r / 30).
 * A single rep counts as the weight itself.
 */
import { isWorkingSet, type LoggedSet } from './types';

export function estimateOneRepMax(weightKg: number, reps: number): number {
  if (weightKg <= 0 || reps <= 0) return 0;
  if (reps === 1) return weightKg;
  return weightKg * (1 + reps / 30);
}

/** The best estimated 1RM among the working sets given (0 if none). */
export function bestOneRepMax(sets: Pick<LoggedSet, 'type' | 'weightKg' | 'reps'>[]): number {
  let best = 0;
  for (const set of sets) {
    if (!isWorkingSet(set)) continue;
    best = Math.max(best, estimateOneRepMax(set.weightKg, set.reps));
  }
  return best;
}

/** Total volume (weight × reps) of the working sets, in kg. */
export function volumeKg(sets: Pick<LoggedSet, 'type' | 'weightKg' | 'reps'>[]): number {
  let total = 0;
  for (const set of sets) {
    if (isWorkingSet(set)) total += set.weightKg * set.reps;
  }
  return total;
}
