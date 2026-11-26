// Builds both word lists from their sources, the same sources Chain uses:
//   src/lib/words.json   the Bundled list, from SCOWL (english + american words, size 55; common = size 35)
//   data/dictionary.txt  the Big dictionary, from dwyl/english-words (words_alpha.txt), loaded into D1
//   data/start-words.txt candidate daily words for `npm run puzzle -- --fill`: shrinkable words from
//                        SCOWL size 20 (tier 1, most familiar) and size 35 (tier 2)
//
// Usage: npm run words -- <scowl-2020.12.07/final> <words_alpha.txt>
//   SCOWL:  https://sourceforge.net/projects/wordlist/files/SCOWL/2020.12.07/
//   dwyl:   https://github.com/dwyl/english-words (words_alpha.txt, public domain)
//
// Only words a player could ever reach ship in the bundle: every Bundled word that some
// shrinkable word (one with a route down to A or I) can be whittled down to. That covers any
// possible Puzzle and is far smaller than SCOWL itself.
import { readFile, readdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const [scowlDir, dwylFile] = process.argv.slice(2);
if (!scowlDir || !dwylFile) {
  console.error('Usage: npm run words -- <scowl/final dir> <dwyl words_alpha.txt>');
  process.exit(1);
}

const root = new URL('../', import.meta.url);
const MAX_LEN = 9;
const GOALS = ['a', 'i'];

const blocked = new Set(
  (await readFile(new URL('data/blocklist.txt', root), 'utf8'))
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith('#')),
);

async function scowl(maxSize) {
  const out = new Set(GOALS);
  for (const name of await readdir(scowlDir)) {
    const m = /^(english|american)-words\.(\d+)$/.exec(name);
    if (!m || Number(m[2]) > maxSize) continue;
    for (const line of (await readFile(join(scowlDir, name), 'latin1')).split('\n')) {
      const w = line.trim();
      if (/^[a-z]{2,}$/.test(w) && w.length <= MAX_LEN && !blocked.has(w)) out.add(w);
    }
  }
  return out;
}

const full = await scowl(55);
const everyday = await scowl(35);
const familiar = await scowl(20);

// Words with at least one route down to a single A or I.
const memo = new Map();
const removals = (w) => {
  const seen = new Set();
  for (let i = 0; i < w.length; i++) {
    const s = w.slice(0, i) + w.slice(i + 1);
    if (full.has(s)) seen.add(s);
  }
  return [...seen];
};
const shrinkable = (w) => {
  if (w.length === 1) return GOALS.includes(w);
  if (!memo.has(w)) memo.set(w, removals(w).some(shrinkable));
  return memo.get(w);
};

// Everything reachable by single valid removals from any shrinkable word.
const reach = new Set();
const queue = [...full].filter(shrinkable);
for (const w of queue) reach.add(w);
for (let i = 0; i < queue.length; i++) {
  for (const s of removals(queue[i])) if (!reach.has(s)) { reach.add(s); queue.push(s); }
}

const starts = [...full].filter((w) => w.length >= 5 && shrinkable(w) && everyday.has(w)).sort();
await writeFile(new URL('data/start-words.txt', root), starts.map((w) => `${w}\t${familiar.has(w) ? 1 : 2}`).join('\n') + '\n');

const sortWords = (set) => [...set].sort((a, b) => a.length - b.length || (a < b ? -1 : 1));
const valid = sortWords(reach);
const common = valid.filter((w) => everyday.has(w));
await writeFile(new URL('src/lib/words.json', root), JSON.stringify({ valid: valid.join(' '), common: common.join(' ') }) + '\n');

// The Big dictionary: dwyl 3..MAX_LEN letters, plus every Bundled word. Two-letter words come only
// from SCOWL (dwyl has nearly every pair of letters), single letters are only A and I.
const big = new Set(valid);
for (const line of (await readFile(dwylFile, 'utf8')).split('\n')) {
  const w = line.trim().toLowerCase();
  if (/^[a-z]+$/.test(w) && w.length >= 3 && w.length <= MAX_LEN) big.add(w);
}
await writeFile(new URL('data/dictionary.txt', root), [...big].sort().join('\n') + '\n');

const byLen = (list) => Array.from({ length: MAX_LEN }, (_, i) => list.filter((w) => w.length === i + 1).length).join('/');
console.log(`Bundled: ${valid.length} words (by length ${byLen(valid)}), ${common.length} everyday`);
console.log(`Shrinkable start words: ${byLen(queue.slice(0, [...full].filter(shrinkable).length))}`);
console.log(`Big dictionary: ${big.size} words`);
