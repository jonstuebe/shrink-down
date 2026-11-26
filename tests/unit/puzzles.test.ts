import { describe, expect, it } from 'vitest';
import puzzles from '../../worker/puzzles.json';
import { GOALS, routeCount } from '../../src/lib/shrink';
import { VALID } from '../../src/lib/words';

describe('every shipped Puzzle', () => {
  it('is numbered 1, 2, 3… with no repeats', () => {
    expect(puzzles.map((p) => p.id)).toEqual(puzzles.map((_, i) => i + 1));
    expect(new Set(puzzles.map((p) => p.start)).size).toBe(puzzles.length);
  });

  it.each(puzzles.map((p) => [p.id, p] as const))('#%i has a real route down', (_, p) => {
    expect(VALID.has(p.start)).toBe(true);
    expect(routeCount(p.start)).toBeGreaterThan(0);
    expect(p.route[0]).toBe(p.start);
    expect(GOALS.has(p.route.at(-1)!)).toBe(true);
    for (let i = 1; i < p.route.length; i++) {
      const [prev, next] = [p.route[i - 1], p.route[i]];
      expect(VALID.has(next)).toBe(true);
      expect([...prev].some((_, j) => prev.slice(0, j) + prev.slice(j + 1) === next)).toBe(true);
    }
  });
});
