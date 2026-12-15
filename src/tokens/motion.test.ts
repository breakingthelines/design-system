import { describe, expect, it } from 'vitest';

import { motion } from './motion';

describe('First Touch springs', () => {
  it('match the motion table (k, c, mass 1)', () => {
    const table = {
      follow: [900, 60],
      tilt: [170, 26],
      rest: [60, 9],
      arrive: [120, 14],
      carry: [140, 22],
      pop: [300, 20],
      shape: [260, 32],
      hint: [170, 26],
    } as const;
    for (const [name, [k, c]] of Object.entries(table)) {
      const s = motion.spring[name as keyof typeof table];
      expect([s.stiffness, s.damping, s.mass]).toEqual([k, c, 1]);
    }
  });

  it('bakes the one-shot springs to linear() with 25 points that start at 0 and end at 1', () => {
    for (const name of ['carry', 'arrive', 'pop', 'rest'] as const) {
      const { duration, easing } = motion.springEasing[name];
      const pts = easing.slice('linear('.length, -1).split(',').map(Number);
      expect(pts).toHaveLength(25);
      expect(pts[0]).toBe(0);
      expect(pts[24]).toBe(1);
      expect(duration).toBeGreaterThan(400);
    }
    expect(motion.springEasing.carry.duration).toBe(510);
  });

  it('carry never overshoots, arrive and pop do', () => {
    const peak = (n: 'carry' | 'arrive' | 'pop') =>
      Math.max(...motion.springEasing[n].easing.slice(7, -1).split(',').map(Number));
    expect(peak('carry')).toBeLessThanOrEqual(1);
    expect(peak('arrive')).toBeGreaterThan(1.05);
    expect(peak('pop')).toBeGreaterThan(1.05);
  });
});
