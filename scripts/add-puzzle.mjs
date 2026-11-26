// Appends Puzzles to worker/puzzles.json, with a route worked out from the Bundled list.
//
//   npm run puzzle -- <word> [--dry-run]               add one word you picked
//   npm run puzzle -- --fill <YYYY-MM-DD> [--dry-run]  pick words automatically through that date
//
// --fill follows the weekly rhythm in LENGTH_BY_WEEKDAY (short early in the week, longest on
// Sunday) and picks from data/start-words.txt: words with at least two routes down, one of them
// through everyday words only. It uses the most familiar words (tier 1) first and only falls back
// to tier 2 once a length runs out. Existing entries are never changed: players may already have played them.
import { readFile, writeFile } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const PUZZLES = new URL('worker/puzzles.json', root);
const WORDS = new URL('src/lib/words.json', root);

/** Start-word length by weekday of the Puzzle's date, Sunday first. */
const LENGTH_BY_WEEKDAY = [8, 5, 5, 6, 6, 7, 7];
const GOALS = new Set(['a', 'i']);
const DAY_MS = 86_400_000;

const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run');
const fillIndex = args.indexOf('--fill');
const fillThrough = fillIndex >= 0 ? args[fillIndex + 1] : null;
const word = args.find((a, i) => !a.startsWith('--') && i !== fillIndex + 1)?.toLowerCase();
if (!word && !fillThrough) fail('Usage: npm run puzzle -- <word> [--dry-run]  |  npm run puzzle -- --fill <YYYY-MM-DD> [--dry-run]');

const words = JSON.parse(await readFile(WORDS, 'utf8'));
const valid = new Set(words.valid.split(' '));
const common = new Set(words.common.split(' '));
const tiers = new Map(
  (await readFile(new URL('data/start-words.txt', root), 'utf8'))
    .split('\n')
    .filter(Boolean)
    .map((line) => line.split('\t'))
    .map(([w, tier]) => [w, Number(tier)]),
);
const launch = /LAUNCH_DATE = '(\d{4}-\d{2}-\d{2})'/.exec(await readFile(new URL('worker/puzzles.ts', root), 'utf8'))[1];
const puzzles = JSON.parse(await readFile(PUZZLES, 'utf8'));

const removals = (w) => [...new Set([...w].map((_, i) => w.slice(0, i) + w.slice(i + 1)).filter((s) => valid.has(s)))];
const memo = new Map();
const routeCount = (w) => {
  if (w.length === 1) return GOALS.has(w) ? 1 : 0;
  if (!memo.has(w)) memo.set(w, removals(w).reduce((t, s) => t + routeCount(s), 0));
  return memo.get(w);
};
const everyday = (w) => common.has(w) || GOALS.has(w);
const everydayMemo = new Map();
/** True when some route down goes through everyday words only. */
const everydayRoute = (w) => {
  if (w.length === 1) return GOALS.has(w);
  if (!everydayMemo.has(w)) everydayMemo.set(w, removals(w).some((s) => everyday(s) && everydayRoute(s)));
  return everydayMemo.get(w);
};
/** One route down, through everyday words wherever possible. */
const route = (w) => {
  const path = [w];
  while (path.at(-1).length > 1) {
    const next = removals(path.at(-1)).filter((s) => routeCount(s) > 0);
    path.push(next.find((s) => everyday(s) && everydayRoute(s)) ?? next.find(everyday) ?? next[0]);
  }
  return path;
};

const dateOf = (id) => new Date(Date.parse(`${launch}T00:00:00Z`) + (id - 1) * DAY_MS).toISOString().slice(0, 10);
const weekday = (id) => new Date(`${dateOf(id)}T00:00:00Z`).getUTCDay();
const used = new Set(puzzles.map((p) => p.start));
// Don't schedule both "chart" and "charts".
const tooClose = (w) => used.has(w) || used.has(`${w}s`) || (w.endsWith('s') && used.has(w.slice(0, -1)));

function describe(p) {
  const uncommon = p.route.slice(1, -1).filter((w) => !common.has(w));
  const note = uncommon.length ? `  (check: ${uncommon.join(', ')} not everyday)` : '';
  return `#${p.id} ${dateOf(p.id)} ${p.start.toUpperCase()}, ${routeCount(p.start)} routes: ${p.route.join(' → ')}${note}`;
}

const added = [];
if (word) {
  if (!valid.has(word)) fail(`${word} isn't in src/lib/words.json.`);
  if (routeCount(word) === 0) fail(`${word} has no route down to A or I.`);
  if (used.has(word)) fail(`${word} is already Puzzle ${puzzles.find((p) => p.start === word).id}.`);
  added.push({ id: puzzles.length + 1, start: word, route: route(word) });
} else {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fillThrough)) fail('--fill needs a date like 2027-04-30.');
  // Deterministic: the same inputs always pick the same words.
  let seed = puzzles.length + 1;
  const rand = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
  const pools = new Map();
  const poolFor = (len) => {
    if (!pools.has(len)) {
      const shuffled = (tier) => {
        const pool = [...tiers].filter(([w, t]) => t === tier && w.length === len && valid.has(w) && routeCount(w) >= 2 && everydayRoute(w)).map(([w]) => w);
        for (let i = pool.length - 1; i > 0; i--) {
          const j = Math.floor(rand() * (i + 1));
          [pool[i], pool[j]] = [pool[j], pool[i]];
        }
        return pool;
      };
      pools.set(len, shuffled(1));
      pools.set(`${len}:2`, shuffled(2));
    }
    return pools.get(len);
  };
  for (let id = puzzles.length + 1; dateOf(id) <= fillThrough; id++) {
    const want = LENGTH_BY_WEEKDAY[weekday(id)];
    // Familiar words first; then a familiar word one letter shorter; then a less familiar one.
    poolFor(want);
    poolFor(want - 1);
    const candidates = [...pools.get(want), ...pools.get(want - 1), ...pools.get(`${want}:2`)];
    const pick = candidates.find((w) => !tooClose(w));
    if (!pick) fail(`Ran out of ${want}-letter words at #${id} (${dateOf(id)}).`);
    if (pick.length !== want || tiers.get(pick) !== 1) console.log(`  note: familiar ${want}-letter words are used up; using ${pick} (tier ${tiers.get(pick)})`);
    used.add(pick);
    added.push({ id, start: pick, route: route(pick) });
  }
}

for (const p of added) console.log(describe(p));
if (dryRun || !added.length) process.exit(0);
puzzles.push(...added);
await writeFile(PUZZLES, `[\n${puzzles.map((p) => `  ${JSON.stringify(p)}`).join(',\n')}\n]\n`);
console.log(`Added ${added.length} to worker/puzzles.json (${puzzles.length} total, through ${dateOf(puzzles.length)}).`);

function fail(message) {
  console.error(message);
  process.exit(1);
}
