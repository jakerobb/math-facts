import { balancedShuffle, type Question } from './questions'

export type Status = 'unseen' | 'skipped' | 'wrong' | 'correct'

export type Round = 'all' | 'skipped' | 'wrong'

export interface Attempt {
  question: Question
  /** null when skipped. */
  given: number | null
  correct: boolean
  round: Round
}

export interface Game {
  /** Shuffled once at the start, operations evenly mixed; later rounds keep this order. */
  order: Question[]
  status: Record<string, Status>
  /** Questions left in the current round, next one first. */
  queue: Question[]
  round: Round
  attempts: Attempt[]
  /** Every question answered correctly before time ran out. */
  complete: boolean
}

export function newGame(questions: readonly Question[], random?: () => number): Game {
  const order = balancedShuffle(questions, random)
  return {
    order,
    status: Object.fromEntries(order.map((q) => [q.id, 'unseen' as Status])),
    queue: order,
    round: 'all',
    attempts: [],
    complete: order.length === 0,
  }
}

export function current(game: Game): Question | undefined {
  return game.queue[0]
}

/** Records an answer to the current question and moves on, right or wrong. */
export function answer(game: Game, given: number): Game {
  const q = current(game)
  if (!q || game.complete) return game
  const correct = given === q.answer
  return advance(game, { question: q, given, correct, round: game.round }, correct ? 'correct' : 'wrong')
}

/** Moves past the current question without answering it. */
export function skip(game: Game): Game {
  const q = current(game)
  if (!q || game.complete) return game
  return advance(game, { question: q, given: null, correct: false, round: game.round }, 'skipped')
}

function advance(game: Game, attempt: Attempt, newStatus: Status): Game {
  const status = { ...game.status, [attempt.question.id]: newStatus }
  const attempts = [...game.attempts, attempt]
  const queue = game.queue.slice(1)
  if (queue.length > 0) return { ...game, status, attempts, queue }

  // End of the round: go back over what was skipped, then what was missed.
  const skipped = game.order.filter((q) => status[q.id] === 'skipped')
  if (skipped.length > 0) return { ...game, status, attempts, queue: skipped, round: 'skipped' }
  const wrong = game.order.filter((q) => status[q.id] === 'wrong')
  if (wrong.length > 0) return { ...game, status, attempts, queue: wrong, round: 'wrong' }
  return { ...game, status, attempts, queue: [], complete: true }
}

export interface Summary {
  answered: number
  correct: number
  incorrect: number
  skipped: number
  /** 0–100, or null with nothing answered. */
  accuracy: number | null
  correctPerMinute: number
}

export function summarize(attempts: readonly Attempt[], elapsedMs: number): Summary {
  const answered = attempts.filter((a) => a.given !== null).length
  const correct = attempts.filter((a) => a.correct).length
  const skipped = attempts.length - answered
  const minutes = elapsedMs / 60_000
  return {
    answered,
    correct,
    incorrect: answered - correct,
    skipped,
    accuracy: answered === 0 ? null : (correct / answered) * 100,
    correctPerMinute: minutes > 0 ? correct / minutes : 0,
  }
}
