import { describe, expect, it } from 'vitest'
import { getRecord, recordKey, submitResult, type GameRecord } from './storage'

function result(correctPerMinute: number, correct = 10): GameRecord {
  return { answered: correct, correct, incorrect: 0, skipped: 0, accuracy: 100, correctPerMinute, minutes: 1, date: '' }
}

describe('records', () => {
  it('keys records by operations and limits', () => {
    expect(recordKey({ add: 18, sub: 18 })).toBe('add18,sub18')
    expect(recordKey({ div: 100, add: 100 })).toBe('add100,div100')
  })

  it('keeps only the best correct-per-minute', () => {
    const limits = { add: 18 }
    expect(submitResult(limits, result(10))).toEqual({ isRecord: true, previous: undefined })
    expect(submitResult(limits, result(8)).isRecord).toBe(false)
    const r = submitResult(limits, result(12))
    expect(r.isRecord).toBe(true)
    expect(r.previous?.correctPerMinute).toBe(10)
    expect(getRecord(limits)?.correctPerMinute).toBe(12)
    expect(getRecord({ add: 20 })).toBeUndefined()
  })

  it("doesn't count a game with nothing right", () => {
    expect(submitResult({ mul: 100 }, result(0, 0)).isRecord).toBe(false)
  })
})
