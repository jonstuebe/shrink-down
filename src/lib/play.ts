import type { Hint } from './shrink';
import { GOALS } from './shrink';

export type GameStatus = 'playing' | 'won' | 'gave-up';

/** What happened while making one Step: wrong tiles, undos and hints that went into it. */
export interface Mark {
  slips: number;
  hint: boolean;
}

/** One Puzzle as played. `steps` is the words after the start word. */
export interface PuzzleRecord {
  steps: string[];
  /** One per Step, in order. */
  marks: Mark[];
  /** Slips gathered towards the Step not yet made. */
  pending: Mark;
  /** Every slip so far: the score. */
  slips: number;
  /** The Hint showing right now, if any. */
  hint: Hint | null;
  status: GameStatus;
}

export function emptyRecord(): PuzzleRecord {
  return { steps: [], marks: [], pending: { slips: 0, hint: false }, slips: 0, hint: null, status: 'playing' };
}

export const currentWord = (start: string, record: PuzzleRecord) => record.steps.at(-1) ?? start;

/** A real word: it joins the chain. Reaching A or I wins. */
export function step(record: PuzzleRecord, word: string): PuzzleRecord {
  return {
    ...record,
    steps: [...record.steps, word],
    marks: [...record.marks, record.pending],
    pending: { slips: 0, hint: false },
    hint: null,
    status: GOALS.has(word) ? 'won' : 'playing',
  };
}

/** A tile that didn't leave a real word. */
export function slip(record: PuzzleRecord): PuzzleRecord {
  return { ...record, slips: record.slips + 1, pending: { ...record.pending, slips: record.pending.slips + 1 } };
}

/** Takes back the last Step. Costs a slip, and the undone Step's slips carry over to its redo. */
export function undo(record: PuzzleRecord): PuzzleRecord {
  if (!record.steps.length) return record;
  const undone = record.marks.at(-1)!;
  return {
    ...record,
    steps: record.steps.slice(0, -1),
    marks: record.marks.slice(0, -1),
    pending: { slips: undone.slips + record.pending.slips + 1, hint: undone.hint || record.pending.hint },
    slips: record.slips + 1,
    hint: null,
  };
}

/** Shows a Hint. Costs a slip. */
export function takeHint(record: PuzzleRecord, hint: Hint): PuzzleRecord {
  return { ...record, slips: record.slips + 1, pending: { slips: record.pending.slips + 1, hint: true }, hint };
}

export function giveUp(record: PuzzleRecord): PuzzleRecord {
  return { ...record, hint: null, status: 'gave-up' };
}
