import { describe, expect, it } from '@jest/globals';

import {
  levelFromXp,
  levelProgress,
  rankForLevel,
  totalXpForLevel,
  xpToNextLevel,
} from './levels';

describe('xpToNextLevel', () => {
  it('costs 50 × level', () => {
    expect(xpToNextLevel(1)).toBe(50);
    expect(xpToNextLevel(9)).toBe(450);
    expect(xpToNextLevel(49)).toBe(2450);
  });

  it('rejects levels that do not exist', () => {
    expect(() => xpToNextLevel(0)).toThrow(RangeError);
    expect(() => xpToNextLevel(1.5)).toThrow(RangeError);
  });
});

describe('totalXpForLevel', () => {
  it('matches the numbers in the spec', () => {
    expect(totalXpForLevel(1)).toBe(0);
    expect(totalXpForLevel(2)).toBe(50);
    expect(totalXpForLevel(10)).toBe(2250); // about 3 weeks at ~700 XP a week
    expect(totalXpForLevel(50)).toBe(61250); // about 20 months
  });
});

describe('levelFromXp', () => {
  it('levels up exactly at the threshold', () => {
    expect(levelFromXp(0)).toBe(1);
    expect(levelFromXp(49)).toBe(1);
    expect(levelFromXp(50)).toBe(2);
    expect(levelFromXp(2249)).toBe(9);
    expect(levelFromXp(2250)).toBe(10);
  });

  it('is the inverse of totalXpForLevel for levels 1–100', () => {
    for (let level = 1; level <= 100; level++) {
      expect(levelFromXp(totalXpForLevel(level))).toBe(level);
      expect(levelFromXp(totalXpForLevel(level + 1) - 1)).toBe(level);
    }
  });

  it('rejects negative or broken XP', () => {
    expect(() => levelFromXp(-1)).toThrow(RangeError);
    expect(() => levelFromXp(Number.NaN)).toThrow(RangeError);
  });
});

describe('rankForLevel', () => {
  it('changes rank every 10 levels and stays Legend after 50', () => {
    expect(rankForLevel(1)).toBe('Rookie');
    expect(rankForLevel(9)).toBe('Rookie');
    expect(rankForLevel(10)).toBe('Squire');
    expect(rankForLevel(29)).toBe('Knight');
    expect(rankForLevel(49)).toBe('Hero');
    expect(rankForLevel(50)).toBe('Legend');
    expect(rankForLevel(120)).toBe('Legend');
  });
});

describe('levelProgress', () => {
  it('reports how far through the level a player is', () => {
    // 100 XP: level 2 starts at 50, level 3 at 150, so 50 of 100 done
    expect(levelProgress(100)).toEqual({
      level: 2,
      rank: 'Rookie',
      xpIntoLevel: 50,
      xpForNext: 100,
      fraction: 0.5,
    });
  });
});
