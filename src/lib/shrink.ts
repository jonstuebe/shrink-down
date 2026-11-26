import { COMMON, VALID } from './words';

/** The only single letters a Puzzle can end on. */
export const GOALS: ReadonlySet<string> = new Set(['a', 'i']);

export const NOT_A_WORD = 'isn’t a word';

export function removeAt(word: string, index: number): string {
  return word.slice(0, index) + word.slice(index + 1);
}

/** Distinct Bundled words one removal away. */
export function removals(word: string, dict: ReadonlySet<string> = VALID): string[] {
  const out = new Set<string>();
  for (let i = 0; i < word.length; i++) {
    const next = removeAt(word, i);
    if (dict.has(next)) out.add(next);
  }
  return [...out];
}

const routeMemo = new Map<string, number>();

/**
 * How many different routes lead from `word` down to A or I. Works for any string, including a
 * Big-dictionary word the Bundled list doesn't have: its routes go through Bundled words below it.
 */
export function routeCount(word: string): number {
  if (word.length <= 1) return GOALS.has(word) ? 1 : 0;
  const memo = routeMemo.get(word);
  if (memo !== undefined) return memo;
  let total = 0;
  for (const next of removals(word)) total += routeCount(next);
  routeMemo.set(word, total);
  return total;
}

/** A word with no way down to a single A or I. */
export function isDeadEnd(word: string): boolean {
  return routeCount(word) === 0;
}

/** Up to `limit` routes from `word` to one letter, inclusive, everyday words first. */
export function routes(word: string, limit: number): string[][] {
  const found: string[][] = [];
  const walk = (current: string, path: string[]) => {
    if (found.length >= limit) return;
    if (current.length === 1) {
      if (GOALS.has(current)) found.push(path.slice());
      return;
    }
    const next = removals(current).filter((w) => routeCount(w) > 0);
    next.sort((a, b) => Number(COMMON.has(b)) - Number(COMMON.has(a)));
    for (const w of next) {
      path.push(w);
      walk(w, path);
      path.pop();
      if (found.length >= limit) return;
    }
  };
  walk(word, [word]);
  return found;
}

export interface Hint {
  /** The word the Hint is for; it lapses once the player moves on. */
  word: string;
  /** The tile to take out. */
  index: number;
}

/** A tile whose removal keeps a route open, preferring one that leaves an everyday word. Null when stuck. */
export function findHint(word: string): Hint | null {
  let fallback: number | null = null;
  for (let i = 0; i < word.length; i++) {
    const next = removeAt(word, i);
    if (!VALID.has(next) || routeCount(next) === 0) continue;
    if (COMMON.has(next) || next.length === 1) return { word, index: i };
    fallback ??= i;
  }
  return fallback === null ? null : { word, index: fallback };
}

/** Slips are wrong tiles, undos and hints. Up to 2 earns three stars, up to 5 two, more one. */
export function starsFor(slips: number): 1 | 2 | 3 {
  return slips <= 2 ? 3 : slips <= 5 ? 2 : 1;
}

export const STAR_NAMES = { 3: 'Nicely shrunk', 2: 'Shrunk', 1: 'Made it down' } as const;
