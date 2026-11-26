import { describe, expect, it } from 'vitest';
import { findHint, isDeadEnd, removals, removeAt, routeCount, routes, starsFor } from '../../src/lib/shrink';
import { COMMON, VALID } from '../../src/lib/words';

describe('the Bundled list', () => {
  it('has the two goals and the everyday words inside it', () => {
    expect(VALID.has('a')).toBe(true);
    expect(VALID.has('i')).toBe(true);
    for (const w of COMMON) expect(VALID.has(w)).toBe(true);
  });

  it('keeps blocked words out', () => {
    for (const w of ['shit', 'fuck', 'breasts', 'cs']) expect(VALID.has(w)).toBe(false);
  });
});

describe('removals', () => {
  it('lists each distinct word one tile shorter', () => {
    expect(removals('planet').sort()).toEqual(['plane', 'plant'].sort());
    expect(removeAt('planet', 5)).toBe('plane');
  });
});

describe('routeCount', () => {
  it('is 1 for the goals and 0 for other single letters', () => {
    expect(routeCount('a')).toBe(1);
    expect(routeCount('i')).toBe(1);
    expect(routeCount('o')).toBe(0);
  });

  it('counts every way down', () => {
    expect(routeCount('an')).toBe(1);
    expect(routeCount('planets')).toBeGreaterThan(1);
  });

  it('works for a word the Bundled list does not have, through Bundled words below it', () => {
    expect(VALID.has('zplan')).toBe(false);
    expect(routeCount('zplan')).toBeGreaterThan(0);
  });
});

describe('routes', () => {
  it('only gives real routes ending in A or I', () => {
    for (const r of routes('planets', 10)) {
      expect(r[0]).toBe('planets');
      expect(['a', 'i']).toContain(r.at(-1));
      for (let i = 1; i < r.length; i++) {
        expect(r[i].length).toBe(r[i - 1].length - 1);
        expect(VALID.has(r[i])).toBe(true);
      }
    }
  });
});

describe('findHint', () => {
  it('points at a tile that keeps a route open', () => {
    const hint = findHint('planets')!;
    expect(hint.word).toBe('planets');
    expect(isDeadEnd(removeAt('planets', hint.index))).toBe(false);
  });

  it('is null in a dead end', () => {
    const dead = [...VALID].find((w) => w.length > 2 && isDeadEnd(w))!;
    expect(findHint(dead)).toBeNull();
  });
});

describe('starsFor', () => {
  it.each([
    [0, 3],
    [2, 3],
    [3, 2],
    [5, 2],
    [6, 1],
  ])('%i slips earn %i stars', (slips, stars) => {
    expect(starsFor(slips)).toBe(stars);
  });
});
