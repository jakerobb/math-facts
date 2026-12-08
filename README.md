# math-facts

A timed math facts flash card game for kids: addition, subtraction,
multiplication and division. It runs entirely in the browser; there is no
backend.

---

## Playing

1. Set the number of minutes.
2. Pick the kinds of facts, each with a **limit**: the biggest number in the
   fact family.
   - Addition and subtraction: the limit is halved (rounding down) to get the
     largest operand. A limit of 18 gives every fact from 0 + 0 to 9 + 9, and
     every subtraction from 0 − 0 to 18 − 9.
   - Multiplication and division: the operand is the square root of the limit,
     rounded down. A limit of 100 gives 0 × 0 to 10 × 10, and 0 ÷ 1 to
     100 ÷ 10. Nothing is ever divided by zero.
3. Press **Start**. Every possible question is generated and shuffled, and the
   timer starts.

Each answer moves on to the next question, right or wrong; **Skip** moves on
without answering. On reaching the end of the list with time left, the game
goes back over the skipped questions, and then the ones answered wrong, until
everything has been answered right. Getting everything right before time is up
ends the game early with confetti.

When time runs out the results show questions answered, correct, incorrect,
skipped, accuracy and correct answers per minute, followed by a review of every
answer that can be filtered to correct, incorrect or skipped ones.

### Records

The best correct-per-minute is kept in the browser's `localStorage`, separately
for each combination of fact kinds and limits (so a third grader on addition to
18 and a seventh grader on everything to 100 can share a browser). The time
limit isn't part of the key: the rate already accounts for it. A game ended
with **End game** doesn't count toward records. The last settings used are
remembered, too.

Clearing site data, a private window, or a different browser or device starts
the records over.

---

## Development

Requires Node (see `.nvmrc`).

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # unit and component tests (Vitest + Testing Library)
npm run lint
npm run build      # typecheck, then build to dist/
```

React, TypeScript, Vite and Tailwind CSS. The game logic is plain functions in
`src/lib/` (question generation, the round/retry rules, records); the screens
are in `src/components/`.

---

## Deployment

`Dockerfile` builds the site and serves it with
[nginx-unprivileged](https://hub.docker.com/r/nginxinc/nginx-unprivileged) on
port 8080 (`/healthz` answers health checks). On every merge to `main`,
`docker-publish.yml` tests, builds and pushes `jakerobb/math-facts` to Docker
Hub for `linux/amd64` and `linux/arm64`, then asks the homelab repo to run
Renovate.

```bash
docker run --rm -p 8080:8080 jakerobb/math-facts
```

The output in `dist/` is static files, so any static host works as well.
