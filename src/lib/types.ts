/** One day's word, as the Worker hands it to the client. */
export interface Puzzle {
  id: number;
  /** The word to shrink, lowercase. */
  start: string;
  /** One route from `start` down to a single letter, inclusive, preferring everyday words. Shown when the Puzzle ends. */
  route: string[];
}
