/**
 * Bosses (v3, after the third design review).
 *
 * A boss is NOT a max-weight attempt. Each boss has a health bar, and normal,
 * well-prescribed training wears it down: finishing a workout, doing the
 * planned mission, hitting set targets and beating your own records.
 * When its health reaches 0 you win +250 XP and gear. Skipping training
 * never heals the boss: damage is never lost.
 *
 * Like everything else in the game, bosses are replayed from the workout log
 * (see `history.ts`), so changing these numbers re-scores old workouts.
 */

/** Names rotate in this order; after the last one the list starts again. */
export const BOSS_NAMES = [
  'The Iron Warden',
  'The Grip Reaper',
  'Stone Colossus',
  'Sky Titan',
  'The Rust Brawler',
  'The Grave Lifter',
  'The Stone Coil',
] as const;

export const BOSS_DAMAGE = {
  /** any finished workout with at least one working set */
  finished: 20,
  /** the workout was a planned mission (from a routine) */
  mission: 10,
  /** each working set that met its suggested weight and reps */
  perOnTargetSet: 2,
  /** most damage on-target sets can do in one workout */
  onTargetCap: 20,
  /** at least one new record (best estimated max) in the workout */
  record: 15,
} as const;

export const FIRST_BOSS_HP = 300;
export const BOSS_HP_STEP = 50;
export const MAX_BOSS_HP = 500;

/** Health of the boss with this index (0 = the first boss you meet). */
export function bossMaxHp(index: number): number {
  return Math.min(FIRST_BOSS_HP + BOSS_HP_STEP * Math.max(0, index), MAX_BOSS_HP);
}

export function bossNameAt(index: number): string {
  return BOSS_NAMES[Math.max(0, index) % BOSS_NAMES.length];
}

export interface BossDamage {
  finished: number;
  mission: number;
  onTarget: number;
  record: number;
  total: number;
}

/** The most damage one workout can do: 20 + 10 + 20 + 15. */
export const MAX_DAMAGE_PER_WORKOUT =
  BOSS_DAMAGE.finished + BOSS_DAMAGE.mission + BOSS_DAMAGE.onTargetCap + BOSS_DAMAGE.record;

/** Damage one finished workout does to the current boss. */
export function workoutDamage(input: { mission: boolean; onTargetSets: number; newRecord: boolean }): BossDamage {
  const finished = BOSS_DAMAGE.finished;
  const mission = input.mission ? BOSS_DAMAGE.mission : 0;
  const onTarget = Math.min(Math.max(0, input.onTargetSets) * BOSS_DAMAGE.perOnTargetSet, BOSS_DAMAGE.onTargetCap);
  const record = input.newRecord ? BOSS_DAMAGE.record : 0;
  return { finished, mission, onTarget, record, total: finished + mission + onTarget + record };
}

export interface BossHit {
  workoutId: string;
  at: number;
  damage: BossDamage;
}

export interface DefeatedBoss {
  index: number;
  name: string;
  defeatedAt: number;
  workoutId: string;
}

export interface BossState {
  /** index of the boss you are fighting now */
  index: number;
  name: string;
  maxHp: number;
  hp: number;
  /** hits on the current boss, oldest first */
  hits: BossHit[];
  defeated: DefeatedBoss[];
}

export function newBossState(): BossState {
  return { index: 0, name: bossNameAt(0), maxHp: bossMaxHp(0), hp: bossMaxHp(0), hits: [], defeated: [] };
}

/**
 * Apply one workout's damage. Mutates `state`; returns the defeated boss if
 * this hit finished it. Leftover damage does not carry over to the next boss.
 */
export function applyBossHit(state: BossState, hit: BossHit): DefeatedBoss | null {
  if (hit.damage.total <= 0) return null;
  state.hp = Math.max(0, state.hp - hit.damage.total);
  state.hits.push(hit);
  if (state.hp > 0) return null;

  const defeated: DefeatedBoss = { index: state.index, name: state.name, defeatedAt: hit.at, workoutId: hit.workoutId };
  state.defeated.push(defeated);
  state.index += 1;
  state.name = bossNameAt(state.index);
  state.maxHp = bossMaxHp(state.index);
  state.hp = state.maxHp;
  state.hits = [];
  return defeated;
}

/** Rough number of workouts left, assuming about `typical` damage each. */
export function workoutsToDefeat(hp: number, typical: number): number {
  if (hp <= 0) return 0;
  return Math.ceil(hp / Math.max(1, typical));
}
