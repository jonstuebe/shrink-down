import type { Puzzle } from './types';
import type { Mark, PuzzleRecord } from './play';
import { starsFor } from './shrink';

export const GAME_URL = 'shrink-down.jonstuebe.com';

export const MARKS = {
  /** A Step made without a slip. */
  clean: '🟩',
  /** A Step that took a wrong tile or an undo. */
  slipped: '🟨',
  /** A Step that needed a Hint. */
  hint: '💡',
  gaveUp: '🏳️',
};

export function markFor(mark: Mark): string {
  if (mark.hint) return MARKS.hint;
  return mark.slips ? MARKS.slipped : MARKS.clean;
}

export function starLine(slips: number): string {
  const stars = starsFor(slips);
  return '★'.repeat(stars) + '☆'.repeat(3 - stars);
}

/** The spoiler-free result row, e.g. `🟩🟩🟨🟩💡🟩 ★★☆`: no words from the chain itself. */
export function resultLine(record: PuzzleRecord): string {
  if (record.status !== 'won') return `${MARKS.gaveUp} Gave up`;
  return `${record.marks.map(markFor).join('')} ${starLine(record.slips)}`;
}

export function buildShareText(puzzleNumber: number, puzzle: Puzzle, record: PuzzleRecord): string {
  return `Shrink Down #${puzzleNumber} ${puzzle.start.toUpperCase()}\n${resultLine(record)}\n\n${GAME_URL}`;
}

export type ShareOutcome = 'shared' | 'copied' | 'aborted' | 'failed';

/**
 * Native share sheet where available (phones), clipboard otherwise.
 * 'failed' means the caller should show the text for manual copying.
 */
export async function shareResults(text: string, nav: Navigator = navigator): Promise<ShareOutcome> {
  if (typeof nav.share === 'function' && typeof nav.canShare === 'function' && nav.canShare({ text })) {
    try {
      await nav.share({ text });
      return 'shared';
    } catch (err) {
      if ((err as { name?: string } | null)?.name === 'AbortError') return 'aborted';
      // Otherwise fall through to the clipboard.
    }
  }
  try {
    if (!nav.clipboard?.writeText) throw new Error('Clipboard unavailable');
    await nav.clipboard.writeText(text);
    return 'copied';
  } catch {
    return 'failed';
  }
}
