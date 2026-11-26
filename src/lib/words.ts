import words from './words.json';

/**
 * Every word a step may land on, from SCOWL (see scripts/build-words.mjs). Only words that
 * some shrinkable word can be whittled down to are kept, which covers any possible Puzzle.
 * It ships to the client on purpose: it's the same every day, so it gives nothing away.
 */
export const VALID: ReadonlySet<string> = new Set(words.valid.split(' '));

/** The everyday subset of VALID, preferred when a Hint has to pick a tile. */
export const COMMON: ReadonlySet<string> = new Set(words.common.split(' '));
