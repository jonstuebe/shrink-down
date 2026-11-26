# The Bundled list is only what a player can reach; a big dictionary in D1 accepts extra Steps

Chain bundles every 3–5 letter SCOWL word. Shrink Down needs every length from 1 to 9, which as a full SCOWL list is about 460 KB. But a player only ever sees words reachable by taking letters out of a shrinkable start word, so the bundle keeps exactly those: every Bundled word that some word with a Route down can be whittled to. That's about 3,700 words, 41 KB, and still covers any Puzzle the script could ever schedule (start words must have a Route, by definition).

Like Chain, dwyl/english-words (3–9 letters, about 200,000) sits in D1 behind `GET /api/words/<word>`. A tap the Bundled list rejects is checked there when online, and accepted words are remembered in `localStorage` (`shrinkdown:extra-words`).

## Why the Bundled list still decides Routes and Hints

dwyl is full of obscure words. Letting it count Routes would make dead ends that look alive and Hints that land on words nobody knows. A Step onto a Big-dictionary word still counts Routes through the Bundled words below it.

## Consequences

- Offline, a tap the Bundled list doesn't know counts as a slip ("isn't a word (offline)"), as it would have in the prototype.
- Two-letter words come only from SCOWL (dwyl has nearly every pair of letters); single letters are only A and I.
- After the first deploy, run `npm run seed-words -- --remote`, and again whenever `data/dictionary.txt` changes.
