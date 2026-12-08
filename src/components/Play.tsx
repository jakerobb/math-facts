import { type FormEvent, useEffect, useEffectEvent, useRef, useState } from 'react'
import { answer, current, type Game, skip } from '../lib/game'
import { SYMBOL } from '../lib/questions'
import type { Outcome } from './Results'
import { formatClock } from './format'
import { useCoarsePointer } from './useCoarsePointer'

interface Props {
  initialGame: Game
  minutes: number
  startedAt: number
  onFinish: (game: Game, elapsedMs: number, outcome: Outcome) => void
}

const ROUND_NOTE = {
  all: null,
  skipped: 'Back to the ones you skipped',
  wrong: 'Another try at the ones you missed',
} as const

/** Longest answer that can be typed; the biggest fact a limit of 10,000 allows is 5 digits. */
const MAX_DIGITS = 6

export function Play({ initialGame, minutes, startedAt, onFinish }: Props) {
  const durationMs = minutes * 60_000
  const [game, setGame] = useState(initialGame)
  const [value, setValue] = useState('')
  const [now, setNow] = useState(startedAt)
  const gameRef = useRef(game)
  const done = useRef(false)
  const input = useRef<HTMLInputElement>(null)
  // On a phone or tablet the system keyboard covers the Enter button (and the
  // iPhone's number pad has no Return key), so the game brings its own keypad.
  const keypad = useCoarsePointer()

  // The timer. The game in progress is read from a ref so the interval
  // doesn't restart on every answer.
  useEffect(() => {
    const id = window.setInterval(() => {
      const t = Date.now()
      setNow(t)
      if (t - startedAt >= durationMs && !done.current) {
        done.current = true
        onFinish(gameRef.current, durationMs, 'timeout')
      }
    }, 200)
    return () => window.clearInterval(id)
  }, [startedAt, durationMs, onFinish])

  function update(next: Game) {
    gameRef.current = next
    setGame(next)
    setValue('')
    input.current?.focus()
    if (next.complete && !done.current) {
      done.current = true
      onFinish(next, Math.min(Date.now() - startedAt, durationMs), 'complete')
    }
  }

  function submitValue() {
    const trimmed = value.trim()
    if (trimmed === '' || !Number.isFinite(Number(trimmed))) return
    update(answer(game, Number(trimmed)))
  }

  function submit(e: FormEvent) {
    e.preventDefault()
    submitValue()
  }

  function press(key: string) {
    if (key === 'Backspace') setValue((v) => v.slice(0, -1))
    else if (key === 'Enter') submitValue()
    else if (/^[0-9]$/.test(key)) setValue((v) => (v.length < MAX_DIGITS ? v + key : v))
  }

  // With the keypad there's no text field, so a hardware keyboard (an iPad's,
  // say) types through this instead.
  const onKeyDown = useEffectEvent((e: KeyboardEvent) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return
    if (/^[0-9]$/.test(e.key) || e.key === 'Backspace' || e.key === 'Enter') {
      e.preventDefault()
      press(e.key)
    }
  })
  useEffect(() => {
    if (!keypad) return
    const listener = (e: KeyboardEvent) => onKeyDown(e)
    window.addEventListener('keydown', listener)
    return () => window.removeEventListener('keydown', listener)
  }, [keypad])

  function quit() {
    if (done.current) return
    done.current = true
    onFinish(game, Math.min(Date.now() - startedAt, durationMs), 'quit')
  }

  const q = current(game)
  const remaining = durationMs - (now - startedAt)
  const note = ROUND_NOTE[game.round]
  const answeredCorrectly = Object.values(game.status).filter((s) => s === 'correct').length
  const total = game.order.length

  return (
    <div className={`flex flex-1 flex-col ${keypad ? 'gap-3 short:-mb-4 short:gap-2' : 'gap-6'}`}>
      {/* Stays at the top of the screen if the page scrolls. */}
      <div className="sticky top-0 z-10 -mx-4 -mt-6 flex flex-col gap-2 bg-indigo-50/90 px-4 pt-3 pb-2 short:gap-1 short:pt-2 backdrop-blur sm:-mt-10 sm:pt-4 dark:bg-slate-950/90">
        <div className="flex items-center justify-between gap-4">
          <div
            role="timer"
            aria-label="Time left"
            className={`rounded-2xl px-4 py-1.5 font-mono text-3xl font-bold tabular-nums ${
              remaining <= 10_000
                ? 'animate-pulse bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
                : 'bg-white text-slate-800 shadow-sm dark:bg-slate-900 dark:text-slate-100'
            }`}
          >
            {formatClock(remaining)}
          </div>
          <button
            type="button"
            onClick={quit}
            className="rounded-xl px-3 py-2 text-sm font-medium text-slate-500 hover:bg-white/60 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-900 dark:hover:text-slate-100"
          >
            End game
          </button>
        </div>
        <div className="h-2.5 overflow-hidden rounded-full bg-white/70 dark:bg-slate-800" aria-hidden>
          <div
            className="h-full rounded-full bg-emerald-500 transition-all"
            style={{ width: `${total ? (answeredCorrectly / total) * 100 : 0}%` }}
          />
        </div>
        <p className="text-center text-sm text-slate-500 dark:text-slate-400">
          {answeredCorrectly} of {total} facts right
        </p>
      </div>

      {q && (
        <form
          onSubmit={submit}
          className={`flex flex-col items-center rounded-3xl bg-white shadow-sm ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800 ${
            keypad ? 'gap-4 p-4 short:gap-2 short:p-3' : 'flex-1 justify-center gap-8 p-6'
          }`}
        >
          {note && (
            <p className="rounded-full bg-amber-100 px-4 py-1 text-sm font-medium text-amber-800 dark:bg-amber-950 dark:text-amber-300">
              {note}
            </p>
          )}
          <p
            key={game.attempts.length}
            data-testid="question"
            className="animate-[pop_180ms_ease-out] text-center text-6xl font-extrabold tabular-nums short:text-5xl sm:text-8xl"
          >
            {q.left} <span className="text-indigo-600 dark:text-indigo-400">{SYMBOL[q.op]}</span> {q.right}
            <span className="text-slate-400"> =</span>
          </p>

          {keypad ? (
            <>
              <output
                aria-label="Your answer"
                aria-live="polite"
                className="flex h-16 w-48 items-center justify-center rounded-2xl border-2 border-indigo-600 bg-indigo-50 text-5xl short:h-13 short:text-4xl font-bold tabular-nums dark:bg-slate-950"
              >
                {value || <span className="h-10 w-0.5 animate-pulse bg-indigo-500" />}
              </output>
              <Keypad onPress={press} canSubmit={value !== ''} />
              <button
                type="button"
                onClick={() => update(skip(game))}
                className="w-full max-w-xs rounded-2xl bg-slate-200 py-3 text-lg short:py-2 font-bold text-slate-700 active:scale-[0.98] dark:bg-slate-800 dark:text-slate-200"
              >
                Skip
              </button>
            </>
          ) : (
            <>
              <input
                ref={input}
                autoFocus
                type="text"
                inputMode="numeric"
                pattern="-?[0-9]*"
                autoComplete="off"
                aria-label="Your answer"
                value={value}
                onChange={(e) => setValue(e.target.value.replace(/[^0-9-]/g, ''))}
                className="w-48 rounded-2xl border-2 border-indigo-300 bg-indigo-50 px-4 py-3 text-center text-5xl font-bold tabular-nums outline-none focus:border-indigo-600 dark:border-indigo-700 dark:bg-slate-950"
              />
              <div className="flex w-full max-w-sm gap-3">
                <button
                  type="button"
                  onClick={() => update(skip(game))}
                  className="flex-1 rounded-2xl bg-slate-200 py-4 text-xl font-bold text-slate-700 transition hover:bg-slate-300 active:scale-[0.98] dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                >
                  Skip
                </button>
                <button
                  type="submit"
                  disabled={value.trim() === ''}
                  className="flex-[2] rounded-2xl bg-indigo-600 py-4 text-xl font-bold text-white transition hover:bg-indigo-500 active:scale-[0.98] disabled:opacity-50"
                >
                  Enter
                </button>
              </div>
            </>
          )}
        </form>
      )}
    </div>
  )
}

const KEY = 'h-14 short:h-11 rounded-2xl font-bold tabular-nums select-none active:scale-95 transition touch-manipulation'

function Keypad({ onPress, canSubmit }: { onPress: (key: string) => void; canSubmit: boolean }) {
  const digit = (d: string) => (
    <button
      key={d}
      type="button"
      onClick={() => onPress(d)}
      className={`${KEY} bg-slate-100 text-3xl text-slate-900 active:bg-slate-200 dark:bg-slate-800 dark:text-slate-100 dark:active:bg-slate-700`}
    >
      {d}
    </button>
  )
  return (
    <div role="group" aria-label="Keypad" className="grid w-full max-w-xs grid-cols-3 gap-2 short:gap-1.5">
      {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map(digit)}
      <button
        type="button"
        aria-label="Delete"
        onClick={() => onPress('Backspace')}
        className={`${KEY} bg-slate-100 text-3xl text-slate-600 active:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:active:bg-slate-700`}
      >
        ⌫
      </button>
      {digit('0')}
      <button
        type="button"
        onClick={() => onPress('Enter')}
        disabled={!canSubmit}
        className={`${KEY} bg-indigo-600 text-xl text-white active:bg-indigo-500 disabled:opacity-50`}
      >
        Enter
      </button>
    </div>
  )
}
