import { describe, expect, it } from '@jest/globals';

import { projectLift, weeksToReach } from './roadmap';

describe('strength roadmap maths', () => {
  it('projects bigger gains for beginners and leg lifts, slowing down', () => {
    const squat = projectLift(60, 12, 'beginner', true);
    const bench = projectLift(60, 12, 'beginner', false);
    const advanced = projectLift(60, 12, 'advanced', true);
    expect(squat).toBeGreaterThan(bench);
    expect(bench).toBeGreaterThan(advanced);
    expect(squat).toBeLessThan(60 * 1.35);
  });

  it('estimates the weeks to a target', () => {
    expect(weeksToReach(60, 60, 'beginner', true)).toBe(0);
    const w = weeksToReach(60, 75, 'beginner', true)!;
    expect(w).toBeGreaterThan(5);
    expect(w).toBeLessThan(15);
    const advanced = weeksToReach(60, 75, 'advanced', false);
    expect(advanced === null || advanced > w).toBe(true);
    expect(weeksToReach(60, 600, 'beginner', true)).toBeNull();
  });
});
