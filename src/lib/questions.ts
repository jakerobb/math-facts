export type Operation = 'add' | 'sub' | 'mul' | 'div'

export const OPERATIONS: readonly Operation[] = ['add', 'sub', 'mul', 'div']

export const SYMBOL: Record<Operation, string> = {
  add: '+',
  sub: '−',
  mul: '×',
  div: '÷',
}

export const LABEL: Record<Operation, string> = {
  add: 'Addition',
  sub: 'Subtraction',
  mul: 'Multiplication',
  div: 'Division',
}

export interface Question {
  /** Stable within a game, e.g. "add:3:4". */
  id: string
  op: Operation
  left: number
  right: number
  answer: number
}

/**
 * The largest operand a limit allows. The limit caps the biggest number in
 * the fact family: 18 for addition means up to 9 + 9 = 18 (and 18 − 9 = 9 for
 * subtraction); 100 for multiplication means up to 10 × 10 = 100 (and
 * 100 ÷ 10 = 10 for division). Non-integers round down.
 */
export function maxOperand(op: Operation, limit: number): number {
  if (!Number.isFinite(limit) || limit < 0) return -1
  switch (op) {
    case 'add':
    case 'sub':
      return Math.floor(limit / 2)
    case 'mul':
    case 'div':
      return Math.floor(Math.sqrt(limit))
  }
}

/** Every fact for one operation, operands 0..maxOperand (divisors from 1). */
export function questionsFor(op: Operation, limit: number): Question[] {
  const n = maxOperand(op, limit)
  const out: Question[] = []
  for (let a = 0; a <= n; a++) {
    for (let b = 0; b <= n; b++) {
      switch (op) {
        case 'add':
          out.push({ id: `add:${a}:${b}`, op, left: a, right: b, answer: a + b })
          break
        case 'sub':
          // (a + b) − b = a
          out.push({ id: `sub:${a + b}:${b}`, op, left: a + b, right: b, answer: a })
          break
        case 'mul':
          out.push({ id: `mul:${a}:${b}`, op, left: a, right: b, answer: a * b })
          break
        case 'div':
          // (a × b) ÷ b = a, never dividing by zero
          if (b > 0) out.push({ id: `div:${a * b}:${b}`, op, left: a * b, right: b, answer: a })
          break
      }
    }
  }
  return out
}

export type Limits = Partial<Record<Operation, number>>

/** Every fact for every selected operation, in no particular order. */
export function allQuestions(limits: Limits): Question[] {
  return OPERATIONS.flatMap((op) => (limits[op] === undefined ? [] : questionsFor(op, limits[op])))
}

/** Fisher–Yates; returns a new array. */
export function shuffle<T>(items: readonly T[], random: () => number = Math.random): T[] {
  const out = [...items]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[out[i], out[j]] = [out[j]!, out[i]!]
  }
  return out
}

/**
 * Shuffles so each operation gets an equal share of turns, however many facts
 * it has. Mixing every fact into one pile would let a big pool drown out a
 * small one: addition to 200 has 10,201 facts, multiplication to 256 only
 * 289. Each operation is shuffled on its own, then every turn draws from a
 * random operation that still has facts left.
 */
export function balancedShuffle(items: readonly Question[], random: () => number = Math.random): Question[] {
  const piles = OPERATIONS.map((op) => ({ facts: shuffle(items.filter((q) => q.op === op), random), next: 0 }))
    .filter((pile) => pile.facts.length > 0)
  const out: Question[] = []
  while (piles.length > 0) {
    const i = Math.floor(random() * piles.length)
    const pile = piles[i]!
    out.push(pile.facts[pile.next++]!)
    if (pile.next === pile.facts.length) piles.splice(i, 1)
  }
  return out
}

export function formatQuestion(q: Question): string {
  return `${q.left} ${SYMBOL[q.op]} ${q.right}`
}
