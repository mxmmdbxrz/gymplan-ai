/**
 * Strength roadmap maths: how fast a lift is likely to grow, and how many
 * weeks until it reaches the next strength level.
 *
 * Cautious rates: new lifters add ~2.5% a week on leg lifts and ~1.5% on
 * upper-body lifts; intermediates half that, advanced a quarter. Gains slow
 * down a little every week.
 */
import type { Experience } from './types';

const WEEKLY_GAIN: Record<Experience, { lower: number; upper: number }> = {
  beginner: { lower: 0.025, upper: 0.015 },
  intermediate: { lower: 0.0125, upper: 0.0075 },
  advanced: { lower: 0.006, upper: 0.004 },
};

/** Projected max after `weeks`, with gains slowing down (each week 4% smaller than the last). */
export function projectLift(maxKg: number, weeks: number, experience: Experience, lower: boolean): number {
  const rate = WEEKLY_GAIN[experience][lower ? 'lower' : 'upper'];
  let value = maxKg;
  for (let w = 0; w < weeks; w++) value *= 1 + rate * Math.pow(0.96, w);
  return Math.round(value / 2.5) * 2.5;
}

/** Weeks until `fromKg` grows to `targetKg`, or null if it would take more than two years. */
export function weeksToReach(fromKg: number, targetKg: number, experience: Experience, lower: boolean): number | null {
  if (fromKg >= targetKg) return 0;
  if (fromKg <= 0) return null;
  const rate = WEEKLY_GAIN[experience][lower ? 'lower' : 'upper'];
  let value = fromKg;
  for (let w = 1; w <= 104; w++) {
    value *= 1 + rate * Math.pow(0.96, w - 1);
    if (value >= targetKg) return w;
  }
  return null;
}
