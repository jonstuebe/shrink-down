# Shrink Down

A daily word puzzle: every player gets the same start word and shrinks it, one letter at a time, down to a single A or I.

## Language

**Puzzle**:
The single daily challenge every player shares: a start word, and one route down shown when it ends.
_Avoid_: Round, level, daily

**Puzzle number**:
The position of a Puzzle counted from the Launch date, where the Launch date's Puzzle is #1.

**Launch date**:
The local calendar date on which Puzzle #1 is played.

**Step**:
Taking one tile out, leaving a real word.
_Avoid_: Move, turn

**Slip**:
A wrong tap (what's left isn't a word), an Undo, or a Hint. Slips decide the stars.

**Route**:
A chain of Steps from a word all the way down to A or I. **Routes** on the board counts them for the start word.
_Avoid_: Solution, path (the player's own steps are "your path")

**Dead end**:
A word with no Route down at all.

**Hint**:
A glowing tile whose removal keeps a Route open. Costs a Slip.

**Bundled list**:
The SCOWL-based dictionary that ships with the app (`src/lib/words.json`). Routes, Hints and Dead ends come from it alone.

**Big dictionary**:
dwyl/english-words, held in D1 by the Worker. When online it accepts Steps the Bundled list doesn't have. It never changes Routes.
