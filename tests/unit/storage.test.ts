import { describe, expect, it } from 'vitest';
import { emptyRecord, giveUp, slip, step, type PuzzleRecord } from '../../src/lib/play';
import { STORAGE_KEY, defaultState, distributionSlot, effectiveStreak, loadState, recordFor, recordResult, saveState, solvedPercent } from '../../src/lib/storage';
import { blockedStorage, memoryStorage } from './fixtures';

const won = (slips = 0): PuzzleRecord => {
  let r = emptyRecord();
  for (let i = 0; i < slips; i++) r = slip(r);
  for (const w of ['planet', 'plane', 'plan', 'pan', 'an', 'a']) r = step(r, w);
  return r;
};

describe('recordResult', () => {
  it('saves progress without touching stats', () => {
    const s = recordResult(defaultState(), 1, step(emptyRecord(), 'planet'));
    expect(recordFor(s, 1).steps).toEqual(['planet']);
    expect(s.stats.played).toBe(0);
  });

  it('counts a win once, in the right star row', () => {
    let s = recordResult(defaultState(), 1, won(3));
    s = recordResult(s, 1, won(0));
    expect(s.stats).toMatchObject({ played: 1, solved: 1, currentStreak: 1, maxStreak: 1, distribution: [0, 1, 0, 0], lastPuzzle: 1 });
    expect(recordFor(s, 1).slips).toBe(3);
  });

  it('builds a streak over consecutive days and breaks it on a give-up', () => {
    let s = recordResult(defaultState(), 1, won());
    s = recordResult(s, 2, won());
    expect(s.stats.currentStreak).toBe(2);
    s = recordResult(s, 3, giveUp(emptyRecord()));
    expect(s.stats).toMatchObject({ currentStreak: 0, maxStreak: 2, played: 3, solved: 2 });
    expect(solvedPercent(s.stats)).toBe(67);
  });

  it('starts over after a missed day', () => {
    let s = recordResult(defaultState(), 1, won());
    s = recordResult(s, 3, won());
    expect(s.stats.currentStreak).toBe(1);
  });
});

describe('distributionSlot', () => {
  it('puts three stars first and give-ups last', () => {
    expect(distributionSlot(won(0))).toBe(0);
    expect(distributionSlot(won(4))).toBe(1);
    expect(distributionSlot(won(9))).toBe(2);
    expect(distributionSlot(giveUp(emptyRecord()))).toBe(3);
  });
});

describe('effectiveStreak', () => {
  it('shows a lapsed streak as 0', () => {
    const s = recordResult(defaultState(), 1, won());
    expect(effectiveStreak(s.stats, 2)).toBe(1);
    expect(effectiveStreak(s.stats, 3)).toBe(0);
  });
});

describe('loadState / saveState', () => {
  it('round-trips', () => {
    const storage = memoryStorage();
    const s = recordResult(defaultState(), 4, won(1));
    saveState(s, storage);
    expect(loadState(storage)).toEqual(s);
  });

  it('survives junk, partial data and blocked storage', () => {
    expect(loadState(memoryStorage({ [STORAGE_KEY]: 'nope' }))).toEqual(defaultState());
    expect(loadState(blockedStorage())).toEqual(defaultState());
    expect(() => saveState(defaultState(), blockedStorage())).not.toThrow();
    const partial = loadState(memoryStorage({ [STORAGE_KEY]: JSON.stringify({ results: { 1: { steps: ['planet', 5], status: 'won' }, x: {} } }) }));
    expect(partial.results[1]).toMatchObject({ steps: ['planet'], marks: [{ slips: 0, hint: false }], status: 'won' });
    expect(Object.keys(partial.results)).toEqual(['1']);
  });
});
