import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import App from './App'

// jsdom has no canvas.
vi.mock('canvas-confetti', () => ({ default: Object.assign(vi.fn(), { reset: vi.fn() }) }))

function setSettings(settings: object) {
  localStorage.setItem('math-facts:settings', JSON.stringify(settings))
}

/** Reads "a + b =" off the screen and works out the answer. */
function solve(): number {
  const text = screen.getByTestId('question').textContent!
  const [, a, op, b] = /(\d+)\s*(\S)\s*(\d+)/.exec(text)!
  const x = Number(a)
  const y = Number(b)
  return op === '+' ? x + y : op === '−' ? x - y : op === '×' ? x * y : x / y
}

describe('App', () => {
  it('celebrates getting everything right before time is up, and keeps the record', async () => {
    setSettings({ minutes: 1, enabled: { add: true, sub: false, mul: false, div: false }, limits: { add: 2 } })
    const user = userEvent.setup()
    render(<App />)
    expect(screen.getByText('4 questions')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Start' }))

    // Get one wrong and skip one; both come back.
    await user.type(screen.getByLabelText('Your answer'), `${solve() + 1}{Enter}`)
    await user.click(screen.getByRole('button', { name: 'Skip' }))
    for (let i = 0; i < 2; i++) await user.type(screen.getByLabelText('Your answer'), `${solve()}{Enter}`)
    expect(screen.getByText('Back to the ones you skipped')).toBeInTheDocument()
    await user.type(screen.getByLabelText('Your answer'), `${solve()}{Enter}`)
    expect(screen.getByText('Another try at the ones you missed')).toBeInTheDocument()
    await user.type(screen.getByLabelText('Your answer'), `${solve()}{Enter}`)

    expect(screen.getByRole('heading', { name: 'You got them all!' })).toBeInTheDocument()
    expect(screen.getByText('🏆 New record!')).toBeInTheDocument()

    // Review, filtered.
    await user.click(screen.getByRole('tab', { name: /Incorrect/ }))
    expect(screen.getAllByLabelText('incorrect')).toHaveLength(1)
    await user.click(screen.getByRole('tab', { name: /Skipped/ }))
    expect(screen.getAllByLabelText('skipped')).toHaveLength(1)
    await user.click(screen.getByRole('tab', { name: /Correct/ }))
    expect(screen.getAllByLabelText('correct')).toHaveLength(4)

    expect(JSON.parse(localStorage.getItem('math-facts:records')!)).toHaveProperty('add2')
  })

  it('shows results when time runs out', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    try {
      setSettings({ minutes: 0.5, enabled: { add: true, sub: true, mul: true, div: true }, limits: { add: 18, sub: 18, mul: 100, div: 100 } })
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
      render(<App />)
      await user.click(screen.getByRole('button', { name: 'Start' }))
      await user.type(screen.getByLabelText('Your answer'), `${solve()}{Enter}`)
      await user.type(screen.getByLabelText('Your answer'), `${solve()}{Enter}`)
      await user.click(screen.getByRole('button', { name: 'Skip' }))
      await act(() => vi.advanceTimersByTimeAsync(31_000))

      expect(screen.getByRole('heading', { name: "Time's up!" })).toBeInTheDocument()
      const stat = (label: string) => screen.getByText(label, { selector: 'dt' }).nextElementSibling?.textContent
      expect(stat('Answered')).toBe('2')
      expect(stat('Correct')).toBe('2')
      expect(stat('Skipped')).toBe('1')
      expect(stat('Accuracy')).toBe('100%')
      expect(stat('Correct / min')).toBe('4.0')
    } finally {
      vi.useRealTimers()
    }
  })

  it('needs at least one kind of fact', async () => {
    setSettings({ minutes: 1, enabled: { add: false, sub: false, mul: false, div: false } })
    render(<App />)
    expect(screen.getByText('Pick at least one kind of fact.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Start' })).toBeDisabled()
  })
})
