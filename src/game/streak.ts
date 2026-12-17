/**
 * Day streak: how many days in a row you have kept going to the gym.
 *
 * Rest days are part of training, so a streak only breaks when the gap
 * between two workouts is longer than your plan allows:
 * at most ceil(7 / workouts per week) + 1 days (3 a week → 4 days).
 * The streak counts calendar days from its first workout up to today.
 */

const DAY = 24 * 60 * 60 * 1000;

/** Local calendar day number (days since 1970 in the phone's time zone). */
export function dayNumber(time: number): number {
  const d = new Date(time);
  return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY);
}

/** Longest allowed gap in days between two workouts before the streak breaks. */
export function maxGapDays(daysPerWeek: number): number {
  return Math.ceil(7 / Math.min(7, Math.max(1, daysPerWeek))) + 1;
}

export interface DayStreak {
  /** days in a row, 0 when broken or not started */
  days: number;
  /** longest streak ever */
  bestDays: number;
  /** day number the current streak started, null when there is none */
  startDay: number | null;
  /** rest days left before the streak breaks; null when there is no streak */
  restDaysLeft: number | null;
  /** every day with a workout, as day numbers */
  workoutDays: Set<number>;
}

export function dayStreak(workoutTimes: number[], daysPerWeek: number, now: number): DayStreak {
  const workoutDays = new Set(workoutTimes.map(dayNumber));
  const days = [...workoutDays].sort((a, b) => a - b);
  const today = dayNumber(now);
  const gap = maxGapDays(daysPerWeek);
  if (days.length === 0) return { days: 0, bestDays: 0, startDay: null, restDaysLeft: null, workoutDays };

  // Split the workout days into chains where no gap is longer than allowed.
  let best = 0;
  let chainStart = days[0];
  for (let i = 1; i < days.length; i++) {
    if (days[i] - days[i - 1] > gap) {
      best = Math.max(best, days[i - 1] - chainStart + 1);
      chainStart = days[i];
    }
  }
  const last = days[days.length - 1];
  best = Math.max(best, last - chainStart + 1);

  const alive = today - last <= gap;
  if (!alive) return { days: 0, bestDays: best, startDay: null, restDaysLeft: null, workoutDays };
  const current = today - chainStart + 1;
  return {
    days: current,
    bestDays: Math.max(best, current),
    startDay: chainStart,
    restDaysLeft: Math.max(0, last + gap - today),
    workoutDays,
  };
}
