import { describe, expect, it } from 'vitest';
import { currentWord, emptyRecord, giveUp, slip, step, takeHint, undo } from '../../src/lib/play';

describe('play', () => {
  it('stacks steps, one mark each, and wins on A or I', () => {
    let r = emptyRecord();
    for (const w of ['planet', 'plane', 'plan', 'pan', 'an']) r = step(r, w);
    expect(r.status).toBe('playing');
    r = step(r, 'a');
    expect(r.status).toBe('won');
    expect(r.marks).toHaveLength(6);
    expect(r.slips).toBe(0);
    expect(currentWord('planets', r)).toBe('a');
  });

  it('charges a wrong tile to the step being attempted', () => {
    const r = step(slip(slip(emptyRecord())), 'planet');
    expect(r.slips).toBe(2);
    expect(r.marks[0]).toEqual({ slips: 2, hint: false });
  });

  it('charges an undo, and the undone step carries its slips to the redo', () => {
    let r = step(slip(emptyRecord()), 'planet');
    r = undo(r);
    expect(r.steps).toEqual([]);
    expect(r.slips).toBe(2);
    r = step(r, 'planet');
    expect(r.marks[0]).toEqual({ slips: 2, hint: false });
  });

  it('does nothing when there is nothing to undo', () => {
    const r = emptyRecord();
    expect(undo(r)).toBe(r);
  });

  it('charges a hint and marks the step it went into', () => {
    let r = takeHint(emptyRecord(), { word: 'planets', index: 6 });
    expect(r.hint).toEqual({ word: 'planets', index: 6 });
    r = step(r, 'planet');
    expect(r.marks[0]).toEqual({ slips: 1, hint: true });
    expect(r.hint).toBeNull();
  });

  it('gives up', () => {
    expect(giveUp(emptyRecord()).status).toBe('gave-up');
  });
});
