# Puzzles are served one day at a time by the Worker; the Bundled list ships with the client

The prototype picked each day's word in the page from a seeded random number, so anyone could work out every future word, and the list repeated. As in Chain, `worker/puzzles.json` lives in the Cloudflare Worker, which serves `GET /api/puzzle/<YYYY-MM-DD>` only for a date that is "today" somewhere on Earth and returns `{ number, puzzle }`. Players must be online once per day; the Puzzle is cached in `localStorage` so a game in progress works offline.

The Bundled list does ship: checking taps, counting Routes and finding Hints need it on every tap, offline included, and it's the same every day.

## Consequences

- The Puzzle number and Launch date live only on the server.
- When the Puzzles run out the server returns 404 and the app shows "Back tomorrow". The build warns when fewer than 14 remain.
- The prototype's free play ("New word", lengths 5–8) is gone: one Puzzle a day, one attempt.
