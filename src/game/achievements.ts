/**
 * Achievements (badges). They are computed from the game state every time,
 * so they can never get out of sync with the training log.
 */
import { MUSCLE_GROUPS } from '@/library/muscles';

import type { GameState } from './history';

export interface Achievement {
  id: string;
  title: string;
  description: string;
  check: (state: GameState) => boolean;
}

export const ACHIEVEMENTS: Achievement[] = [
  {
    id: 'first_mission',
    title: 'First Mission',
    description: 'Finish your first workout',
    check: (s) => s.totalWorkouts >= 1,
  },
  {
    id: 'first_pr',
    title: 'New Record',
    description: 'Set your first personal record',
    check: (s) => s.prCount >= 1,
  },
  {
    id: 'regular',
    title: 'Regular',
    description: 'Finish 10 workouts',
    check: (s) => s.totalWorkouts >= 10,
  },
  {
    id: 'iron_will',
    title: 'Iron Will',
    description: 'Keep the weekly streak for 4 weeks',
    check: (s) => s.bestStreakWeeks >= 4,
  },
  {
    id: 'ten_tonnes',
    title: 'Ten Tonnes',
    description: 'Lift 10,000 kg in total',
    check: (s) => s.totalVolumeKg >= 10_000,
  },
  {
    id: 'boss_slayer',
    title: 'Boss Slayer',
    description: 'Defeat your first boss',
    check: (s) => s.bossWins >= 1,
  },
  {
    id: 'dawn_patrol',
    title: 'Dawn Patrol',
    description: 'Start a workout between 4 and 7 am',
    check: (s) => s.dawnWorkouts >= 1,
  },
  {
    id: 'veteran',
    title: 'Veteran',
    description: 'Finish 50 workouts',
    check: (s) => s.totalWorkouts >= 50,
  },
  {
    id: 'balanced',
    title: 'Balanced Build',
    description: 'Train every muscle group at least 10 times',
    check: (s) => MUSCLE_GROUPS.every((g) => s.muscles[g].xp >= 100),
  },
  {
    id: 'pr_hunter',
    title: 'PR Hunter',
    description: 'Set 25 personal records',
    check: (s) => s.prCount >= 25,
  },
  {
    id: 'hundred_tonnes',
    title: 'Hundred Tonnes',
    description: 'Lift 100,000 kg in total',
    check: (s) => s.totalVolumeKg >= 100_000,
  },
  {
    id: 'centurion',
    title: 'Centurion',
    description: 'Finish 100 workouts',
    check: (s) => s.totalWorkouts >= 100,
  },
];

/** Ids of all achievements the player has earned. */
export function unlockedAchievements(state: GameState): Set<string> {
  return new Set(ACHIEVEMENTS.filter((a) => a.check(state)).map((a) => a.id));
}
