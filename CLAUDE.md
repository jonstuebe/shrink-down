# Shrink Down

A daily word puzzle. Take out one letter at a time; what's left must be a real word, letters in the same order. Finish on a single A or I.

- Wrong taps, undos and hints are slips. ≤2 slips is three stars, ≤5 two, else one.
- Everyone gets the same start word each day (local date), served one day at a time by the Worker.

Example: PLANETS → PLANET → PLANE → PLAN → PAN → AN → A

Same architecture and conventions as jonstuebe/chain. Domain terms are in `GLOSSARY.md`; decisions in `docs/adr/`.

- Puzzles: `npm run puzzle`. Never reorder or delete entries in `worker/puzzles.json` after launch.
- Word lists: `npm run words` regenerates `src/lib/words.json`, `data/start-words.txt` and `data/dictionary.txt` from SCOWL + dwyl. Don't hand-edit them; edit `data/blocklist.txt` and rebuild.
- `npm test` and `npm run test:e2e` before shipping.
