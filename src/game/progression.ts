/**
 * Auto progression (spec: "AI design" → "Auto progression (rules, no AI model)").
 *
 * Double progression: stay at a weight and add reps until every working set
 * reaches the top of the rep range, then add one weight step and start again
 * at the bottom of the range.
 *
 * | Last time at this exercise                          | Today                         |
 * |-----------------------------------------------------|-------------------------------|
 * | every working set at the top of the range           | +1 step (+2 if effort ≤ 7)    |
 * | inside the range, not at the top on every set       | same weight, one more rep     |
 * | below the bottom of the range two sessions in a row | about −10% and build back up  |
 * | no history                                          | no weight; start at repMin    |
 */
import { roundToStep } from './units';
import { isWorkingSet, type LoggedSet, type ProgressionSettings } from './types';

export type SuggestionKind = 'first' | 'increase' | 'repeat' | 'deload';

export interface Suggestion {
  kind: SuggestionKind;
  /** null when there is no history yet */
  weightKg: number | null;
  reps: number;
  /** Short coach line, shown under today's target */
  reason: string;
}

/** One past session of a single exercise: its sets in the order they were done. */
export interface ExerciseSession {
  date: number;
  sets: Pick<LoggedSet, 'type' | 'weightKg' | 'reps' | 'rpe'>[];
}

/** The sets done at the heaviest working weight of a session. */
function topSets(session: ExerciseSession) {
  const working = session.sets.filter(isWorkingSet);
  if (working.length === 0) return null;
  const topWeight = Math.max(...working.map((s) => s.weightKg));
  return { weight: topWeight, sets: working.filter((s) => s.weightKg === topWeight) };
}

/**
 * Suggest today's weight and reps.
 * `sessions` are this exercise's past sessions, newest first.
 */
export function suggestNext(sessions: ExerciseSession[], settings: ProgressionSettings): Suggestion {
  const { repMin, repMax, weightStepKg } = settings;
  const last = sessions.length > 0 ? topSets(sessions[0]) : null;

  if (!last) {
    return {
      kind: 'first',
      weightKg: null,
      reps: repMin,
      reason: `First time: pick a weight you can lift ${repMin}–${repMax} times with good form.`,
    };
  }

  const allAtTop = last.sets.every((s) => s.reps >= repMax);
  // Bodyweight moves and timed holds (no weight): go past the top of the range instead of adding kilograms.
  if (allAtTop && last.weight <= 0) {
    const best = Math.max(...last.sets.map((s) => s.reps));
    const target = best + (repMax >= 30 ? 5 : 1);
    return {
      kind: 'repeat',
      weightKg: 0,
      reps: target,
      reason: `Every set hit the top of the range. Aim for ${target} today.`,
    };
  }
  if (allAtTop) {
    const easy = last.sets.every((s) => s.rpe !== null && s.rpe <= 7);
    const steps = easy ? 2 : 1;
    return {
      kind: 'increase',
      weightKg: roundToStep(last.weight + steps * weightStepKg, weightStepKg),
      reps: repMin,
      reason: easy
        ? `Every set hit ${repMax} reps and felt easy, so the weight goes up ${steps} steps.`
        : `Every set hit the top of the range, so the weight goes up.`,
    };
  }

  const previous = sessions.length > 1 ? topSets(sessions[1]) : null;
  const belowLast = last.sets.some((s) => s.reps < repMin);
  const belowBefore = previous !== null && previous.sets.some((s) => s.reps < repMin);
  if (belowLast && belowBefore && last.weight > 0) {
    const lighter = Math.max(0, roundToStep(last.weight * 0.9, weightStepKg));
    return {
      kind: 'deload',
      weightKg: lighter,
      reps: repMin,
      reason: 'Two hard sessions in a row: about 10% lighter today, then build back up.',
    };
  }

  const fewestReps = Math.min(...last.sets.map((s) => s.reps));
  const target = Math.min(repMax, Math.max(repMin, fewestReps + 1));
  return {
    kind: 'repeat',
    weightKg: last.weight,
    reps: target,
    reason: `Same weight; aim for ${target} reps on every set.`,
  };
}

/** True when the last session hit the top of the range on every working set. */
export function isReadyToProgress(sessions: ExerciseSession[], settings: ProgressionSettings): boolean {
  return suggestNext(sessions, settings).kind === 'increase';
}
