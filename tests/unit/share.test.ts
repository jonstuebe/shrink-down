import { describe, expect, it, vi } from 'vitest';
import { emptyRecord, giveUp, slip, step, takeHint } from '../../src/lib/play';
import { buildShareText, resultLine, shareResults } from '../../src/lib/share';
import { puzzle } from './fixtures';

describe('resultLine', () => {
  it('marks each step clean, slipped or hinted, then the stars', () => {
    let r = step(emptyRecord(), 'planet');
    r = step(slip(r), 'plane');
    r = step(takeHint(r, { word: 'plane', index: 4 }), 'plan');
    for (const w of ['pan', 'an', 'a']) r = step(r, w);
    expect(resultLine(r)).toBe('🟩🟨💡🟩🟩🟩 ★★★');
  });

  it('says so on a give-up', () => {
    expect(resultLine(giveUp(emptyRecord()))).toBe('🏳️ Gave up');
  });
});

describe('buildShareText', () => {
  it('names the Puzzle and its word, never the route', () => {
    let r = emptyRecord();
    for (const w of ['planet', 'plane', 'plan', 'pan', 'an', 'a']) r = step(r, w);
    const text = buildShareText(12, puzzle(), r);
    expect(text.split('\n')[0]).toBe('Shrink Down #12 PLANETS');
    expect(text).not.toMatch(/plane\b|PLANE\b/);
  });
});

describe('shareResults', () => {
  it('uses the share sheet when it can', async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    await expect(shareResults('x', { share, canShare: () => true } as unknown as Navigator)).resolves.toBe('shared');
  });

  it('falls back to the clipboard, then to manual copy', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    await expect(shareResults('x', { clipboard: { writeText } } as unknown as Navigator)).resolves.toBe('copied');
    await expect(shareResults('x', {} as Navigator)).resolves.toBe('failed');
  });
});
