import { describe, expect, it } from 'vitest'
import { allQuestions, maxOperand, questionsFor, shuffle } from './questions'

describe('maxOperand', () => {
  it('halves addition and subtraction limits, rounding down', () => {
    expect(maxOperand('add', 18)).toBe(9)
    expect(maxOperand('sub', 18)).toBe(9)
    expect(maxOperand('add', 19)).toBe(9)
    expect(maxOperand('add', 100)).toBe(50)
  })

  it('takes the square root of multiplication and division limits, rounding down', () => {
    expect(maxOperand('mul', 100)).toBe(10)
    expect(maxOperand('div', 100)).toBe(10)
    expect(maxOperand('mul', 99)).toBe(9)
    expect(maxOperand('div', 144)).toBe(12)
  })
})

describe('questionsFor', () => {
  it('covers every addition fact to 9 + 9 = 18', () => {
    const qs = questionsFor('add', 18)
    expect(qs).toHaveLength(100)
    expect(Math.max(...qs.map((q) => q.answer))).toBe(18)
    expect(qs.every((q) => q.left + q.right === q.answer)).toBe(true)
  })

  it('makes subtraction the inverse of addition, never going negative', () => {
    const qs = questionsFor('sub', 18)
    expect(qs).toHaveLength(100)
    expect(qs.some((q) => q.left === 18 && q.right === 9 && q.answer === 9)).toBe(true)
    expect(qs.every((q) => q.answer >= 0 && q.left - q.right === q.answer)).toBe(true)
    expect(Math.max(...qs.map((q) => q.left))).toBe(18)
  })

  it('covers multiplication to 10 × 10 = 100', () => {
    const qs = questionsFor('mul', 100)
    expect(qs).toHaveLength(121)
    expect(qs.every((q) => q.left * q.right === q.answer)).toBe(true)
  })

  it('makes division whole-number and never divides by zero', () => {
    const qs = questionsFor('div', 100)
    expect(qs).toHaveLength(11 * 10)
    expect(qs.every((q) => q.right > 0 && q.left / q.right === q.answer)).toBe(true)
    expect(qs.some((q) => q.left === 100 && q.right === 10)).toBe(true)
  })

  it('gives unique ids', () => {
    const qs = allQuestions({ add: 100, sub: 100, mul: 100, div: 100 })
    expect(new Set(qs.map((q) => q.id)).size).toBe(qs.length)
  })

  it('leaves out operations without a limit', () => {
    expect(allQuestions({ add: 18 }).every((q) => q.op === 'add')).toBe(true)
  })
})

describe('shuffle', () => {
  it('keeps every item', () => {
    const items = Array.from({ length: 50 }, (_, i) => i)
    expect(shuffle(items).sort((a, b) => a - b)).toEqual(items)
  })
})
