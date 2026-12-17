/**
 * Cosmetic gear (spec: gear is cosmetic only and never gives a training advantage).
 * Each item changes the colors of one part of the hero drawing.
 */
import type { GameState } from './history';

export type GearSlot = 'head' | 'body' | 'hands' | 'feet';
export type Rarity = 'common' | 'rare' | 'epic' | 'legendary';

export type Unlock =
  | { type: 'start' }
  | { type: 'achievement'; id: string }
  | { type: 'workouts'; count: number }
  | { type: 'boss'; wins: number };

export interface GearItem {
  id: string;
  name: string;
  slot: GearSlot;
  rarity: Rarity;
  /** main color used in the hero drawing */
  color: string;
  unlock: Unlock;
}

export const GEAR: GearItem[] = [
  { id: 'red_headband', name: 'Red Headband', slot: 'head', rarity: 'common', color: '#C8102E', unlock: { type: 'start' } },
  { id: 'blue_headband', name: 'Record Band', slot: 'head', rarity: 'rare', color: '#2F4A6B', unlock: { type: 'achievement', id: 'first_pr' } },
  { id: 'storm_band', name: 'Storm Band', slot: 'head', rarity: 'epic', color: '#4B3B6B', unlock: { type: 'achievement', id: 'iron_will' } },
  { id: 'gold_crown', name: 'Champion Band', slot: 'head', rarity: 'legendary', color: '#D4A72C', unlock: { type: 'workouts', count: 100 } },

  { id: 'white_tank', name: 'Tank Top', slot: 'body', rarity: 'common', color: '#0B0B0D', unlock: { type: 'start' } },
  { id: 'red_gi', name: 'Fighter Gi', slot: 'body', rarity: 'rare', color: '#7A1020', unlock: { type: 'achievement', id: 'regular' } },
  { id: 'knight_gi', name: 'Knight Gi', slot: 'body', rarity: 'epic', color: '#2E3440', unlock: { type: 'workouts', count: 40 } },
  { id: 'gold_armor', name: 'Golden Armor', slot: 'body', rarity: 'legendary', color: '#D4A72C', unlock: { type: 'boss', wins: 3 } },

  { id: 'bare_fists', name: 'Bare Fists', slot: 'hands', rarity: 'common', color: '#E8DCC8', unlock: { type: 'start' } },
  { id: 'hand_wraps', name: 'Hand Wraps', slot: 'hands', rarity: 'rare', color: '#F4EFE6', unlock: { type: 'achievement', id: 'ten_tonnes' } },
  { id: 'iron_gauntlets', name: 'Iron Gauntlets', slot: 'hands', rarity: 'epic', color: '#6B6B70', unlock: { type: 'boss', wins: 1 } },

  { id: 'red_kicks', name: 'Red Kicks', slot: 'feet', rarity: 'common', color: '#C8102E', unlock: { type: 'start' } },
  { id: 'dawn_kicks', name: 'Dawn Kicks', slot: 'feet', rarity: 'rare', color: '#B5651D', unlock: { type: 'achievement', id: 'dawn_patrol' } },
  { id: 'lightning_boots', name: 'Lightning Boots', slot: 'feet', rarity: 'epic', color: '#4B3B6B', unlock: { type: 'achievement', id: 'balanced' } },
];

export const STARTING_GEAR: Record<GearSlot, string> = {
  head: 'red_headband',
  body: 'white_tank',
  hands: 'bare_fists',
  feet: 'red_kicks',
};

export const RARITY_COLORS: Record<Rarity, { border: string; text: string; label: string }> = {
  common: { border: '#8C857A', text: '#5A5650', label: 'COMMON' },
  rare: { border: '#2F4A6B', text: '#2F4A6B', label: 'RARE' },
  epic: { border: '#4B3B6B', text: '#4B3B6B', label: 'EPIC' },
  legendary: { border: '#D4A72C', text: '#8A6A12', label: 'LEGENDARY' },
};

export function gearById(id: string): GearItem | undefined {
  return GEAR.find((g) => g.id === id);
}

export function isGearUnlocked(item: GearItem, state: GameState, achievements: Set<string>): boolean {
  switch (item.unlock.type) {
    case 'start':
      return true;
    case 'achievement':
      return achievements.has(item.unlock.id);
    case 'workouts':
      return state.totalWorkouts >= item.unlock.count;
    case 'boss':
      return state.bossWins >= item.unlock.wins;
  }
}

/** How to earn an item, in a few words, for locked slots. */
export function unlockHint(item: GearItem, achievementTitle: (id: string) => string): string {
  switch (item.unlock.type) {
    case 'start':
      return 'Starter gear';
    case 'achievement':
      return `Badge: ${achievementTitle(item.unlock.id)}`;
    case 'workouts':
      return `Finish ${item.unlock.count} workouts`;
    case 'boss':
      return item.unlock.wins === 1 ? 'Defeat a boss' : `Defeat ${item.unlock.wins} bosses`;
  }
}

/** The equipped item per slot, falling back to starter gear if something is locked or unknown. */
export function resolveEquipped(
  equipped: Partial<Record<GearSlot, string>>,
  state: GameState,
  achievements: Set<string>,
): Record<GearSlot, GearItem> {
  const result = {} as Record<GearSlot, GearItem>;
  for (const slot of Object.keys(STARTING_GEAR) as GearSlot[]) {
    const wanted = equipped[slot] ? gearById(equipped[slot]!) : undefined;
    const ok = wanted && wanted.slot === slot && isGearUnlocked(wanted, state, achievements);
    result[slot] = ok ? wanted! : gearById(STARTING_GEAR[slot])!;
  }
  return result;
}
