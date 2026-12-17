/**
 * Weeks run Monday 00:00 to Sunday 23:59 in the phone's local time.
 * The streak counts weeks, not days (spec: rest days never break it).
 */

export const DAY_MS = 24 * 60 * 60 * 1000;

/** Unix ms of the Monday 00:00 that starts the week containing `time`. */
export function weekStart(time: number): number {
  const d = new Date(time);
  const daysSinceMonday = (d.getDay() + 6) % 7;
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() - daysSinceMonday).getTime();
}

/** The week start one week earlier (safe across daylight-saving changes). */
export function previousWeekStart(start: number): number {
  const d = new Date(start);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() - 7).getTime();
}

/** How many workouts a week needs to keep the streak (the player's days per week, 1–7). */
export function weeklyTarget(daysPerWeek: number): number {
  return Math.min(7, Math.max(1, Math.round(daysPerWeek)));
}

/**
 * The current streak in weeks.
 * `counts` maps week start → number of workouts that week.
 * This week only counts once it is already kept; an unfinished current week
 * never breaks the streak.
 */
export function currentStreak(counts: Map<number, number>, target: number, now: number): number {
  let week = weekStart(now);
  let streak = 0;
  if ((counts.get(week) ?? 0) >= target) streak += 1;
  week = previousWeekStart(week);
  while ((counts.get(week) ?? 0) >= target) {
    streak += 1;
    week = previousWeekStart(week);
  }
  return streak;
}

/** The longest run of kept weeks ever. */
export function bestStreak(counts: Map<number, number>, target: number): number {
  const kept = [...counts.entries()]
    .filter(([, count]) => count >= target)
    .map(([week]) => week)
    .sort((a, b) => a - b);
  let best = 0;
  let run = 0;
  let previous: number | null = null;
  for (const week of kept) {
    run = previous !== null && previousWeekStart(week) === previous ? run + 1 : 1;
    best = Math.max(best, run);
    previous = week;
  }
  return best;
}

/** "Mon", "Tue", … for a Unix ms time. */
export function weekdayShort(time: number): string {
  return ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][new Date(time).getDay()];
}
