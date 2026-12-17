/**
 * Shadow league: until online friend leagues exist, you compete against your
 * own past weeks, ranked by the kilograms you lifted that week (weight × reps
 * of every working set). Beat your past self to climb.
 */
import { previousWeekStart, weekStart } from './weeks';

export interface LeagueEntry {
  key: string;
  label: string;
  /** kg lifted that week */
  value: number;
  isYou: boolean;
}

export interface LeagueTable {
  /** sorted by kg lifted, highest first */
  entries: LeagueEntry[];
  /** your place, 1-based */
  rank: number;
  /** kg you still need to take first place (0 if you lead) */
  toFirst: number;
  /** whole days until the week resets (Monday 00:00) */
  daysLeft: number;
}

const PAST_LABELS = ['Last week', '2 weeks ago', '3 weeks ago', '4 weeks ago', '5 weeks ago'];

export function shadowLeague(weekly: Map<number, number>, now: number): LeagueTable {
  const thisWeek = weekStart(now);
  const entries: LeagueEntry[] = [{ key: 'you', label: 'You', value: weekly.get(thisWeek) ?? 0, isYou: true }];
  let week = thisWeek;
  for (const label of PAST_LABELS) {
    week = previousWeekStart(week);
    entries.push({ key: String(week), label, value: weekly.get(week) ?? 0, isYou: false });
  }
  // Ties go to the past self: you have to beat it, not match it.
  entries.sort((a, b) => b.value - a.value || (a.isYou ? 1 : 0) - (b.isYou ? 1 : 0));
  const rank = entries.findIndex((e) => e.isYou) + 1;
  const you = entries[rank - 1];
  // Past selves win ties, so you need one kg more than the leader.
  const toFirst = rank === 1 ? 0 : entries[0].value - you.value + 1;
  const nextMonday = new Date(thisWeek);
  nextMonday.setDate(nextMonday.getDate() + 7);
  const daysLeft = Math.max(0, Math.ceil((nextMonday.getTime() - now) / (24 * 60 * 60 * 1000)));
  return { entries, rank, toFirst, daysLeft };
}

/** Kilograms lifted per week (week start → weight × reps of working sets). */
export function weeklyVolume(workouts: { startedAt: number; sets: { type: string; weightKg: number; reps: number }[] }[]): Map<number, number> {
  const out = new Map<number, number>();
  for (const w of workouts) {
    const week = weekStart(w.startedAt);
    const kg = w.sets.filter((s) => s.type !== 'warmup').reduce((sum, s) => sum + s.weightKg * s.reps, 0);
    out.set(week, (out.get(week) ?? 0) + kg);
  }
  return out;
}
