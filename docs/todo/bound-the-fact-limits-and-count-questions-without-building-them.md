# Bound the fact limits, and count questions without building them

A big addition or subtraction limit freezes the setup screen, crashes the tab when the game starts, and keeps freezing
it on every later visit.

The number of facts grows with the square of the limit: addition to `L` has `(L/2 + 1)²` facts. Nothing caps the
limit. The inputs in [`Setup.tsx`](../../src/components/Setup.tsx) have `max={10000}`, but that's only a hint to the
browser: the form submits through `onSubmit` and `canStart`, which check the minutes but not the limits. A limit of
10,000, the field's own maximum, gives 25 million addition facts. An extra zero typed by mistake gives 2.5 billion.

Three things make that worse:

- **Setup builds every question just to count them.** `count` calls `questionsFor(op, limit).length` for each enabled
  kind on every render, so every keystroke in any field rebuilds them all. From Node, `questionsFor('add', 10000)` took
  1.3 s and about 2.7 GiB of heap.
- **Start builds them again**, plus a shuffled copy, per-kind piles and a `status` object keyed by question id
  ([`game.ts`](../../src/lib/game.ts), [`questions.ts`](../../src/lib/questions.ts)).
- **The settings are saved first.** `start` in [`App.tsx`](../../src/App.tsx) calls `saveSettings` before
  `newGame`, so a crash during `newGame` leaves the bad limits in `localStorage`, and the next visit's Setup render
  builds them all again.

Against `npm run dev` in Chrome, with addition and subtraction both at 10,000: Setup showed "50020002 questions", each
render took about 5 seconds, **Start** crashed the tab, and reloading the page froze again on the first render, until
site data was cleared.

A smaller problem in the same place: a blank limit on an enabled kind is left out of `count`, but `selectedLimits`
turns it into `Number('') = 0`, so the game quietly adds "0 + 0" (or "0 × 0") and records under a key like `add0`.

## Fix

- Count with arithmetic rather than generation: `(n + 1)²` for addition, subtraction and multiplication, and
  `(n + 1) × n` for division, where `n` is `maxOperand`. Put it beside `questionsFor` in `questions.ts`, with tests.
- Validate the limits the way minutes are validated: a whole number from 0 to a maximum, with a message beside the
  field, and `canStart` false otherwise. Pick a maximum that keeps the question list cheap to build. A two-minute game
  never gets far into 10,000 facts, so a few hundred per kind would still cover every useful fact family. Clamp limits
  read back by `loadSettings` too, so settings already saved by an older version can't freeze the page.
- Treat a blank limit on an enabled kind as invalid, not as 0.

## Check

- Unit tests: the new count function matches `questionsFor(...).length` for a spread of limits for each kind, and
  `loadSettings` clamps an out-of-range saved limit.
- A component test: typing a limit above the maximum shows a message and disables **Start**, and a blank enabled limit
  does too.
- In the browser, typing `100000` into a limit field gets the message at once, with no freeze.
