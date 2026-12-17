/**
 * Level and rank rules (spec: "The game" → "XP, levels and ranks").
 *
 * Going from level n to level n + 1 costs 50 × n XP:
 *   level 1 → 2 costs 50, level 2 → 3 costs 100, level 9 → 10 costs 450, …
 *
 * Every function here is "pure": same input, same output, no side effects.
 * That makes the rules easy to test, and lets the server reuse this exact
 * file later to re-check league XP.
 */

export const XP_PER_LEVEL_STEP = 50;

/** Ranks in order. A player holds the last rank whose minLevel they have reached. */
export const RANKS = [
  { name: 'Rookie', minLevel: 1 },
  { name: 'Squire', minLevel: 10 },
  { name: 'Knight', minLevel: 20 },
  { name: 'Champion', minLevel: 30 },
  { name: 'Hero', minLevel: 40 },
  { name: 'Legend', minLevel: 50 },
] as const;

export type RankName = (typeof RANKS)[number]['name'];

/** XP needed to go from `level` to `level + 1`. */
export function xpToNextLevel(level: number): number {
  assertLevel(level);
  return XP_PER_LEVEL_STEP * level;
}

/** Total XP a player needs to reach `level`, starting from level 1 with 0 XP. */
export function totalXpForLevel(level: number): number {
  assertLevel(level);
  // 50 × (1 + 2 + … + (level − 1)), and 1 + 2 + … + k = k × (k + 1) / 2
  return (XP_PER_LEVEL_STEP * (level - 1) * level) / 2;
}

/** The level a player is at after earning `totalXp` XP in total. */
export function levelFromXp(totalXp: number): number {
  if (!Number.isFinite(totalXp) || totalXp < 0) {
    throw new RangeError(`totalXp must be a number ≥ 0, got ${totalXp}`);
  }
  let level = 1;
  while (totalXpForLevel(level + 1) <= totalXp) {
    level += 1;
  }
  return level;
}

/** The rank name for a level, e.g. 12 → "Squire". */
export function rankForLevel(level: number): RankName {
  assertLevel(level);
  let rank: RankName = RANKS[0].name;
  for (const r of RANKS) {
    if (level >= r.minLevel) {
      rank = r.name;
    }
  }
  return rank;
}

/** Everything an XP bar needs: current level, rank, and progress inside the level. */
export function levelProgress(totalXp: number) {
  const level = levelFromXp(totalXp);
  const xpIntoLevel = totalXp - totalXpForLevel(level);
  const xpForNext = xpToNextLevel(level);
  return {
    level,
    rank: rankForLevel(level),
    xpIntoLevel,
    xpForNext,
    /** 0 to 1, for drawing the bar */
    fraction: xpIntoLevel / xpForNext,
  };
}

function assertLevel(level: number): void {
  if (!Number.isInteger(level) || level < 1) {
    throw new RangeError(`level must be a whole number ≥ 1, got ${level}`);
  }
}
