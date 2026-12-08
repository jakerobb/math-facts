import { type FormEvent, useEffect, useRef, useState } from 'react'
import { answer, current, type Game, skip } from '../lib/game'
import { SYMBOL } from '../lib/questions'
import type { Outcome } from './Results'
import { formatClock } from './format'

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

export function Play({ initialGame, minutes, startedAt, onFinish }: Props) {
  const durationMs = minutes * 60_000
  const [game, setGame] = useState(initialGame)
  const [value, setValue] = useState('')
  const [now, setNow] = useState(startedAt)
  const gameRef = useRef(game)
  const done = useRef(false)
  const input = useRef<HTMLInputElement>(null)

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

  function submit(e: FormEvent) {
    e.preventDefault()
    const trimmed = value.trim()
    if (trimmed === '' || !Number.isFinite(Number(trimmed))) return
    update(answer(game, Number(trimmed)))
  }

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
    <div className="flex flex-1 flex-col gap-6">
      <div className="flex items-center justify-between gap-4">
        <div
          role="timer"
          aria-label="Time left"
          className={`rounded-2xl px-4 py-2 font-mono text-3xl font-bold tabular-nums ${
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

      <div className="h-3 overflow-hidden rounded-full bg-white/70 dark:bg-slate-800" aria-hidden>
        <div
          className="h-full rounded-full bg-emerald-500 transition-all"
          style={{ width: `${total ? (answeredCorrectly / total) * 100 : 0}%` }}
        />
      </div>
      <p className="-mt-4 text-center text-sm text-slate-500 dark:text-slate-400">
        {answeredCorrectly} of {total} facts right
      </p>

      {q && (
        <form
          onSubmit={submit}
          className="flex flex-1 flex-col items-center justify-center gap-8 rounded-3xl bg-white p-6 shadow-sm ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800"
        >
          {note && (
            <p className="rounded-full bg-amber-100 px-4 py-1 text-sm font-medium text-amber-800 dark:bg-amber-950 dark:text-amber-300">
              {note}
            </p>
          )}
          <p
            key={game.attempts.length}
            data-testid="question"
            className="animate-[pop_180ms_ease-out] text-center text-6xl font-extrabold tabular-nums sm:text-8xl"
          >
            {q.left} <span className="text-indigo-600 dark:text-indigo-400">{SYMBOL[q.op]}</span> {q.right}
            <span className="text-slate-400"> =</span>
          </p>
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
        </form>
      )}
    </div>
  )
}
