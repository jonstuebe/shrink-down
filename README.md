# Shrink Down

A daily word puzzle. Tap a tile to take that letter out; what's left must still be a real word, letters in the same order. Keep going until only **A** or **I** is left. Wrong taps, undos and hints are slips: up to 2 slips earns three stars, up to 5 earns two. Then a spoiler-free result line like `🟩🟩🟨🟩💡🟩 ★★☆`.

- One Puzzle per day, the same for everyone, chosen from the player's **local** date. Short words early in the week, the longest on Sunday.
- A small Cloudflare Worker serves only today's Puzzle, so future words can't be read from the page source (see [ADR 0001](docs/adr/0001-puzzles-served-by-worker.md)).
- One attempt per day. Progress mid-puzzle, results, streaks and stats live in `localStorage` (`shrinkdown:v1`); today's Puzzle is cached in `shrinkdown:puzzle`.
- Installable PWA. It needs the network once a day to fetch the Puzzle; after that, today's game plays offline.

Built the same way as [Chain](https://github.com/jonstuebe/chain), from the single-file prototype in `docs/prototype.html`.

## Develop

```sh
npm install
npm run seed-words   # once: load the big dictionary into local D1
npm run dev          # http://localhost:5173, with the Worker API running in workerd
npm run build        # typecheck + production build into dist/client (site) and dist/shrink_down (Worker)
npm run preview      # serve the build, Worker included (service worker enabled)
```

Node 26 (`mise.toml`). The first `npm install` may ask you to approve native install scripts: `npm install-scripts approve workerd esbuild sharp`.

## Test

```sh
npm test             # Vitest: the word lists, routes and hints, slips and scoring, share text,
                     # storage and streaks, the Worker's date gate, and every shipped Puzzle's route
npm run test:e2e     # Playwright: plays to three stars, slips, undo, hints, give-up, the big dictionary,
                     # offline, and axe accessibility in light and dark
```

## Deploy

First time only:

```sh
npx wrangler d1 create shrink-down-words   # paste the database_id into wrangler.jsonc
npm run seed-words -- --remote
```

Then `npm run deploy` builds and deploys to https://shrink-down.jonstuebe.com (the route in `wrangler.jsonc`).

One Cloudflare Worker serves the static site and:

- `GET /api/puzzle/<YYYY-MM-DD>` → `{ number, puzzle }`, only while that date is "today" somewhere on Earth (UTC−12 to UTC+14). Every other date gets a 404.
- `GET /api/words/<word>` → `{ word, valid }`, from the big dictionary in D1 (binding `WORDS`, database `shrink-down-words`).

Re-run `npm run seed-words -- --remote` whenever `data/dictionary.txt` changes.

## Content

Puzzles live in `worker/puzzles.json` and never ship in the client bundle. Puzzle number = days since `LAUNCH_DATE` in `worker/puzzles.ts` (#1 on launch day). When the list runs out, players see "Back tomorrow"; it never loops. The build warns when fewer than 14 are left.

```sh
npm run puzzle -- planets                       # append one word you picked
npm run puzzle -- --fill 2027-06-30             # pick words automatically through that date
npm run puzzle -- --fill 2027-06-30 --dry-run   # just show what it would add
```

`--fill` follows the weekly rhythm (Mon/Tue 5 letters, Wed/Thu 6, Fri/Sat 7, Sun 8) and picks from `data/start-words.txt`: words with at least two routes down, one of them through everyday words only, the most familiar (SCOWL size 20) first. When familiar 8-letter words run out, Sundays get a familiar 7-letter word. Never reorder or remove Puzzles after launch: players may have played them.

### Word lists

The same sources as Chain, built by `npm run words -- <scowl-2020.12.07/final> <words_alpha.txt>`:

- `src/lib/words.json` is the **Bundled list**, from [SCOWL](http://wordlist.aspell.net/) (english + american words, size 55; `common` is size 35), minus `data/blocklist.txt`. Only words a player could ever reach are kept: every word some shrinkable word can be whittled down to. That covers any possible Puzzle in 41 KB. It ships on purpose: it's the same every day, so it gives nothing away. It alone decides routes, Hints and dead ends.
- `data/dictionary.txt` is the **Big dictionary**: every 3–9 letter word from [dwyl/english-words](https://github.com/dwyl/english-words) (public domain) plus the Bundled list. It lives in D1, never in the bundle. When online, a tile the Bundled list rejects is checked against it. See [ADR 0002](docs/adr/0002-big-dictionary-in-d1.md).
- `data/blocklist.txt` starts with exactly the words Chain removed from SCOWL, extended to longer words.

## Structure

```
worker/
  index.ts           GET /api/puzzle/:date with the "today somewhere" gate
  words.ts           GET /api/words/:word lookups, from D1
  puzzles.ts         launch date, puzzle number, date window
  puzzles.json       every Puzzle (server only)
src/
  lib/daily.ts       fetch today's Puzzle, cache it for offline play
  lib/puzzle.ts      local date key, DST-safe day maths, next midnight
  lib/shrink.ts      removals, route counts, dead ends, Hints, stars
  lib/play.ts        game moves as pure functions: step, slip, undo, hint, give up
  lib/words.ts       the Bundled list, from words.json
  lib/dictionary.ts  big-dictionary lookups, remembered offline
  lib/share.ts       share text + Web Share API / clipboard fallback
  lib/storage.ts     versioned localStorage, streaks, stats
  lib/pwa.ts         service worker registration + update prompt
  components/        Game, Result, sheets (help, stats, settings), toasts
scripts/
  add-puzzle.mjs     npm run puzzle
  build-words.mjs    npm run words
  seed-words.mjs     npm run seed-words
  make-icons.mjs     npm run icons
data/                blocklist, start-word tiers, the big dictionary
migrations/          D1 schema for the big dictionary
```
