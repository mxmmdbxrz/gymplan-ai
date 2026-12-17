/**
 * Which reminders to schedule for the next week. Pure function; the app
 * schedules the result as local notifications (nothing leaves the phone).
 *
 * - Training day: once the usual rest is over (7 / workouts per week days).
 * - Streak at risk: on the last day before the streak would break.
 * - After a broken streak: a friendly nudge every few days.
 * - Photo day: when the next progress photo is due.
 * When a workout is logged the plan is rebuilt, so done days get no nag.
 */
import { dayNumber, maxGapDays } from './streak';
import type { CoachStyle } from './types';

const DAY = 24 * 60 * 60 * 1000;

export type ReminderKind = 'train' | 'streak' | 'comeback' | 'photo';

export interface Reminder {
  at: number;
  kind: ReminderKind;
  title: string;
  body: string;
}

export interface ReminderInput {
  now: number;
  workoutTimes: number[];
  daysPerWeek: number;
  /** hour of day, 0–23 */
  hour: number;
  streakDays: number;
  /** days until the next progress photo, null = photo reminders off */
  photoDueInDays: number | null;
  style: CoachStyle;
  name: string;
}

const TRAIN: Record<CoachStyle, (name: string) => string> = {
  calm: () => 'Today is a training day. Start when you are ready.',
  friend: (n) => `Training day, ${n}! Your workout is ready.`,
  hype: (n) => `It's GO time, ${n}! Training day!`,
  sergeant: (n) => `${n.toUpperCase()}! TRAINING DAY. MOVE IT!`,
  savage: (n) => `Get your ass to the gym, ${n}. No excuses.`,
};

/** Local time `hour`:00 on a day number. */
function atHour(day: number, hour: number): number {
  const d = new Date(day * DAY);
  return new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), hour, 0, 0).getTime();
}

export function planReminders(input: ReminderInput): Reminder[] {
  const { now, daysPerWeek, hour, streakDays, style, name } = input;
  const today = dayNumber(now);
  const days = input.workoutTimes.map(dayNumber);
  const lastDay = days.length > 0 ? Math.max(...days) : null;
  const ideal = Math.max(1, Math.floor(7 / Math.min(7, Math.max(1, daysPerWeek))));
  const maxGap = maxGapDays(daysPerWeek);
  const out: Reminder[] = [];

  for (let d = today; d < today + 7; d++) {
    const at = atHour(d, hour);
    if (at <= now) continue;
    if (lastDay === null) {
      if ((d - today) % ideal === 0) out.push({ at, kind: 'train', title: 'First workout', body: TRAIN[style](name) });
      continue;
    }
    const gap = d - lastDay;
    if (gap <= 0) continue;
    if (gap === maxGap && streakDays > 0) {
      out.push({
        at,
        kind: 'streak',
        title: `Your ${streakDays + (d - today)}-day streak ends tonight`,
        body: 'A short workout today keeps it alive. Even 20 minutes counts.',
      });
    } else if (gap >= ideal && gap < maxGap) {
      out.push({ at, kind: 'train', title: 'Training day', body: TRAIN[style](name) });
    } else if (gap > maxGap && (gap - maxGap) % ideal === 0) {
      out.push({ at, kind: 'comeback', title: 'Start a new streak', body: 'No guilt. One workout today and the streak starts again.' });
    }
  }

  if (input.photoDueInDays !== null) {
    const day = today + Math.max(0, input.photoDueInDays);
    let at = atHour(day, Math.min(23, hour + 1));
    if (at <= now) at = atHour(day + 1, Math.min(23, hour + 1));
    out.push({ at, kind: 'photo', title: 'Photo day', body: 'Same place, same light, same pose. Your future self will thank you.' });
  }

  return out.sort((a, b) => a.at - b.at).slice(0, 10);
}
