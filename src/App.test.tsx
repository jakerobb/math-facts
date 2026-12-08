import { act, render, screen, within } from '@testing-library/react'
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

  it('plays with the on-screen keypad on touch devices', async () => {
    const matchMedia = vi.fn((query: string) => ({
      matches: query === '(pointer: coarse)',
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }))
    vi.stubGlobal('matchMedia', matchMedia)
    try {
      setSettings({ minutes: 1, enabled: { add: true, sub: false, mul: false, div: false }, limits: { add: 2 } })
      const user = userEvent.setup()
      render(<App />)
      await user.click(screen.getByRole('button', { name: 'Start' }))

      // No text field, so no system keyboard.
      expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
      const keypad = screen.getByRole('group', { name: 'Keypad' })
      const key = (name: string) => within(keypad).getByRole('button', { name })

      expect(key('Enter')).toBeDisabled()
      await user.click(key('9'))
      await user.click(key('Delete'))
      expect(screen.getByLabelText('Your answer')).not.toHaveTextContent('9')

      // Two answers by tapping, two with a hardware keyboard.
      for (let i = 0; i < 2; i++) {
        await user.click(key(String(solve())))
        await user.click(key('Enter'))
      }
      for (let i = 0; i < 2; i++) await user.keyboard(`${solve()}{Enter}`)

      expect(screen.getByRole('heading', { name: 'You got them all!' })).toBeInTheDocument()
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it('shows the best score for the chosen facts on the setup and results screens', async () => {
    setSettings({ minutes: 1, enabled: { add: true, sub: false, mul: false, div: false }, limits: { add: 18 } })
    localStorage.setItem(
      'math-facts:records',
      JSON.stringify({ add18: { correct: 12, correctPerMinute: 12, answered: 12, incorrect: 0, skipped: 0, accuracy: 100, minutes: 1, date: '' } }),
    )
    const user = userEvent.setup()
    render(<App />)
    expect(screen.getByTestId('best-score')).toHaveTextContent('Best: 12.0 correct a minute')

    // It follows the settings.
    await user.click(screen.getByRole('checkbox', { name: /Subtraction/ }))
    expect(screen.getByTestId('best-score')).toHaveTextContent('No best score yet')
    await user.click(screen.getByRole('checkbox', { name: /Subtraction/ }))

    // Not during a game.
    await user.click(screen.getByRole('button', { name: 'Start' }))
    expect(screen.queryByTestId('best-score')).not.toBeInTheDocument()

    // Still there after ending early, which doesn't count.
    await user.click(screen.getByRole('button', { name: 'End game' }))
    expect(screen.getByRole('heading', { name: 'Game over' })).toBeInTheDocument()
    expect(screen.getByTestId('best-score')).toHaveTextContent('Best: 12.0 correct a minute')
  })

  it('needs at least one kind of fact', async () => {
    setSettings({ minutes: 1, enabled: { add: false, sub: false, mul: false, div: false } })
    render(<App />)
    expect(screen.getByText('Pick at least one kind of fact.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Start' })).toBeDisabled()
  })
})
