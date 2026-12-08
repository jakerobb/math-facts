import { describe, expect, it } from 'vitest'
import { answer, current, type Game, newGame, skip, summarize } from './game'
import { type Question, questionsFor } from './questions'

// Two facts: 0 + 0 and 0 + 1, plus 1 + 0 and 1 + 1, in a fixed order.
const questions = questionsFor('add', 2)
const noShuffle = () => 0.999999

function right(g: Game) {
  return answer(g, current(g)!.answer)
}
function wrong(g: Game) {
  return answer(g, current(g)!.answer + 1)
}
function ids(qs: Question[]) {
  return qs.map((q) => q.id)
}

describe('game', () => {
  it('goes through every question once, right or wrong', () => {
    let g = newGame(questions, noShuffle)
    expect(g.order).toHaveLength(4)
    g = wrong(right(right(right(g))))
    expect(g.attempts).toHaveLength(4)
    expect(g.round).toBe('wrong')
  })

  it('repeats skipped questions before missed ones', () => {
    let g = newGame(questions, noShuffle)
    const [a, , c, d] = g.order
    g = wrong(skip(right(skip(g)))) // a skipped, b right, c skipped, d wrong
    expect(g.round).toBe('skipped')
    expect(ids(g.queue)).toEqual(ids([a!, c!]))

    g = right(right(g))
    expect(g.round).toBe('wrong')
    expect(ids(g.queue)).toEqual(ids([d!]))
    expect(g.complete).toBe(false)
  })

  it('keeps going back to questions skipped again', () => {
    let g = newGame(questions, noShuffle)
    g = right(right(right(skip(g))))
    g = skip(g)
    expect(g.round).toBe('skipped')
    expect(g.queue).toHaveLength(1)
  })

  it('finishes once everything has been answered right', () => {
    let g = newGame(questions, noShuffle)
    g = right(right(right(wrong(g))))
    expect(g.complete).toBe(false)
    g = right(g)
    expect(g.complete).toBe(true)
    expect(current(g)).toBeUndefined()
    // No more answers once complete.
    expect(answer(g, 0)).toBe(g)
  })
})

describe('summarize', () => {
  it('counts attempts and rates', () => {
    let g = newGame(questions, noShuffle)
    g = skip(wrong(right(right(g))))
    const s = summarize(g.attempts, 120_000)
    expect(s).toEqual({ answered: 3, correct: 2, incorrect: 1, skipped: 1, accuracy: (2 / 3) * 100, correctPerMinute: 1 })
  })

  it('has no accuracy with nothing answered', () => {
    expect(summarize([], 60_000).accuracy).toBeNull()
  })
})
