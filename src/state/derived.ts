/** Small helpers that turn game data into what a screen shows. */
import type { HeroLook } from '@/components/HeroArt';
import type { Routine } from '@/db/types';
import { hairColorHex, safeHairStyle, skinHex } from '@/game/heroStyle';
import { RANKS } from '@/game/levels';
import { XP } from '@/game/history';

import type { GameData } from './gameData';
import { strengthOverview } from './strength';

/** 0 Rookie … 5 Legend. */
export function rankIndex(level: number): number {
  let index = 0;
  RANKS.forEach((rank, i) => {
    if (level >= rank.minLevel) index = i;
  });
  return index;
}

export function heroLook(data: GameData): HeroLook {
  return {
    head: data.equipped.head.color,
    body: data.equipped.body.color,
    hands: data.equipped.hands.id === 'bare_fists' ? null : data.equipped.hands.color,
    feet: data.equipped.feet.color,
    hair: safeHairStyle(data.profile?.hair),
    hairColor: hairColorHex(data.profile?.hairColor),
    skin: skinHex(data.profile?.skin),
    stage: strengthOverview(data).overall,
  };
}

export function heroName(data: GameData): string {
  return data.profile?.heroName?.trim() || 'Hero';
}

/** Total sets, a rough duration and the most XP a routine can give. */
export function missionEstimate(routine: Routine) {
  const sets = routine.exercises.reduce((sum, e) => sum + e.targetSets, 0);
  const seconds = routine.exercises.reduce((sum, e) => sum + e.targetSets * (e.restSeconds + 45), 0);
  const minutes = Math.max(10, Math.round(seconds / 60 / 5) * 5);
  const countedSets = Math.min(25, sets);
  return {
    sets,
    exercises: routine.exercises.length,
    minutes,
    maxXp: countedSets * (XP.set + XP.onTarget) + XP.mission,
  };
}

/** "Mission 3" short label like "PUSH DAY!" for speech bubbles. */
export function shout(text: string): string {
  return `${text.toUpperCase()}!`;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

/** "Tue 1 Dec" */
export function shortDate(time: number): string {
  const d = new Date(time);
  return `${WEEKDAYS[d.getDay()].slice(0, 3)} ${d.getDate()} ${MONTHS[d.getMonth()]}`;
}

/** "Tuesday, 1 December 2026" style without the year when it is this year. */
export function longDate(time: number, now = Date.now()): string {
  const d = new Date(time);
  const year = d.getFullYear() === new Date(now).getFullYear() ? '' : ` ${d.getFullYear()}`;
  return `${WEEKDAYS[d.getDay()]}, ${d.getDate()} ${MONTHS[d.getMonth()]}${year}`;
}

/** "32:15" or "1:02:03" */
export function clock(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const mm = h > 0 ? String(m).padStart(2, '0') : String(m);
  return `${h > 0 ? `${h}:` : ''}${mm}:${String(s).padStart(2, '0')}`;
}

/** "1h 05m" or "48 min" */
export function duration(ms: number): string {
  const minutes = Math.max(0, Math.round(ms / 60000));
  if (minutes < 60) return `${minutes} min`;
  return `${Math.floor(minutes / 60)}h ${String(minutes % 60).padStart(2, '0')}m`;
}

/** XP a workout earned, including a boss it defeated (streak bonuses count per week, not per workout). */
export function workoutXpTotal(data: GameData, workoutId: string): number {
  return data.state.workoutXp.get(workoutId)?.total ?? 0;
}

export function formatXp(xp: number): string {
  return xp.toLocaleString('en-US');
}
