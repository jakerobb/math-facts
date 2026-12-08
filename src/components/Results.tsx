import confetti from 'canvas-confetti'
import { useEffect, useState } from 'react'
import { type Attempt, type Game, summarize } from '../lib/game'
import { formatQuestion, type Limits } from '../lib/questions'
import { describeLimits, type RecordResult } from '../lib/storage'
import { formatDuration, formatRate } from './format'

export type Outcome = 'timeout' | 'complete' | 'quit'

interface Props {
  game: Game
  limits: Limits
  minutes: number
  elapsedMs: number
  outcome: Outcome
  /** Null when the game didn't count toward records. */
  record: RecordResult | null
  onPlayAgain: () => void
  onChangeSettings: () => void
}

type Filter = 'all' | 'correct' | 'incorrect' | 'skipped'

const FILTERS: { id: Filter; label: string; match: (a: Attempt) => boolean }[] = [
  { id: 'all', label: 'All', match: () => true },
  { id: 'correct', label: 'Correct', match: (a) => a.correct },
  { id: 'incorrect', label: 'Incorrect', match: (a) => a.given !== null && !a.correct },
  { id: 'skipped', label: 'Skipped', match: (a) => a.given === null },
]

function celebrate() {
  const base = { disableForReducedMotion: true, zIndex: 50 }
  const end = Date.now() + 2500
  const colors = ['#4f46e5', '#10b981', '#f59e0b', '#ec4899', '#0ea5e9']
  void confetti({ ...base, particleCount: 160, spread: 100, origin: { y: 0.6 }, colors })
  const frame = () => {
    void confetti({ ...base, particleCount: 4, angle: 60, spread: 60, origin: { x: 0, y: 0.7 }, colors })
    void confetti({ ...base, particleCount: 4, angle: 120, spread: 60, origin: { x: 1, y: 0.7 }, colors })
    // Rain from the top, too.
    void confetti({ ...base, particleCount: 3, startVelocity: 0, gravity: 0.8, ticks: 300, origin: { x: Math.random(), y: -0.1 }, colors })
    if (Date.now() < end) requestAnimationFrame(frame)
  }
  frame()
}

export function Results({ game, limits, minutes, elapsedMs, outcome, record: result, onPlayAgain, onChangeSettings }: Props) {
  const summary = summarize(game.attempts, elapsedMs)
  const [filter, setFilter] = useState<Filter>('all')


  useEffect(() => {
    if (outcome === 'complete') celebrate()
    return () => {
      confetti.reset()
    }
  }, [outcome])

  const shown = game.attempts.filter(FILTERS.find((f) => f.id === filter)!.match)

  const headline =
    outcome === 'complete'
      ? { title: 'You got them all!', sub: `Every fact right with ${formatDuration(minutes * 60_000 - elapsedMs)} to spare.` }
      : outcome === 'timeout'
        ? { title: "Time's up!", sub: `Here's how you did in ${formatDuration(elapsedMs)}.` }
        : { title: 'Game over', sub: `You played for ${formatDuration(elapsedMs)}.` }

  return (
    <div className="flex flex-col gap-6">
      <header className="text-center">
        <h1 className="text-4xl font-extrabold tracking-tight text-indigo-700 sm:text-5xl dark:text-indigo-300">
          {headline.title}
        </h1>
        <p className="mt-2 text-slate-600 dark:text-slate-400">{headline.sub}</p>
      </header>

      {result?.isRecord && (
        <div className="rounded-3xl bg-gradient-to-r from-amber-300 to-yellow-200 p-5 text-center text-amber-950 shadow-lg shadow-amber-300/40">
          <p className="text-2xl font-extrabold">🏆 New record!</p>
          <p className="mt-1">
            {formatRate(summary.correctPerMinute)} correct a minute
            {result.previous ? `, up from ${formatRate(result.previous.correctPerMinute)}` : ''}.
          </p>
        </div>
      )}

      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Stat label="Answered" value={summary.answered} />
        <Stat label="Correct" value={summary.correct} tone="good" />
        <Stat label="Incorrect" value={summary.incorrect} tone="bad" />
        <Stat label="Skipped" value={summary.skipped} />
        <Stat label="Accuracy" value={summary.accuracy === null ? '—' : `${Math.round(summary.accuracy)}%`} />
        <Stat label="Correct / min" value={formatRate(summary.correctPerMinute)} />
      </dl>

      <p className="text-center text-sm text-slate-500 dark:text-slate-400">
        {describeLimits(limits)}
        {result && !result.isRecord && result.previous && (
          <> · Your best: {formatRate(result.previous.correctPerMinute)} correct a minute</>
        )}
        {outcome === 'quit' && <> · Games ended early don't count toward records</>}
      </p>

      <div className="flex gap-3">
        <button
          type="button"
          onClick={onChangeSettings}
          className="flex-1 rounded-2xl bg-white py-4 text-lg font-bold text-slate-700 shadow-sm ring-1 ring-slate-200 transition hover:bg-slate-50 dark:bg-slate-900 dark:text-slate-200 dark:ring-slate-800 dark:hover:bg-slate-800"
        >
          Change settings
        </button>
        <button
          type="button"
          onClick={onPlayAgain}
          className="flex-1 rounded-2xl bg-indigo-600 py-4 text-lg font-bold text-white shadow-lg shadow-indigo-600/30 transition hover:bg-indigo-500"
        >
          Play again
        </button>
      </div>

      <section className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
        <h2 className="mb-3 text-lg font-semibold">Your answers</h2>
        <div role="tablist" aria-label="Filter answers" className="mb-4 flex flex-wrap gap-2">
          {FILTERS.map((f) => {
            const n = game.attempts.filter(f.match).length
            return (
              <button
                key={f.id}
                type="button"
                role="tab"
                aria-selected={filter === f.id}
                onClick={() => setFilter(f.id)}
                className={`rounded-full px-4 py-1.5 text-sm font-semibold transition ${
                  filter === f.id
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                }`}
              >
                {f.label} <span className="opacity-70">{n}</span>
              </button>
            )
          })}
        </div>
        {shown.length === 0 ? (
          <p className="py-6 text-center text-slate-500 dark:text-slate-400">Nothing here.</p>
        ) : (
          <ol className="divide-y divide-slate-100 dark:divide-slate-800">
            {shown.map((a) => (
              <li key={game.attempts.indexOf(a)} className="flex items-center gap-3 py-2.5">
                <span
                  aria-label={a.correct ? 'correct' : a.given === null ? 'skipped' : 'incorrect'}
                  className={`grid size-7 shrink-0 place-items-center rounded-full text-sm font-bold ${
                    a.correct
                      ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                      : a.given === null
                        ? 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                        : 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
                  }`}
                >
                  {a.correct ? '✓' : a.given === null ? '–' : '✗'}
                </span>
                <span className="flex-1 text-lg font-semibold tabular-nums">
                  {formatQuestion(a.question)} = {a.given === null ? <span className="text-slate-400">?</span> : a.given}
                </span>
                {!a.correct && (
                  <span className="text-sm text-slate-500 tabular-nums dark:text-slate-400">
                    answer: <strong className="text-slate-800 dark:text-slate-200">{a.question.answer}</strong>
                  </span>
                )}
                {a.round !== 'all' && (
                  <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                    retry
                  </span>
                )}
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  )
}

function Stat({ label, value, tone }: { label: string; value: number | string; tone?: 'good' | 'bad' }) {
  const color =
    tone === 'good'
      ? 'text-emerald-600 dark:text-emerald-400'
      : tone === 'bad'
        ? 'text-rose-600 dark:text-rose-400'
        : 'text-slate-900 dark:text-slate-100'
  return (
    <div className="rounded-2xl bg-white p-4 text-center shadow-sm ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
      <dt className="text-sm font-medium text-slate-500 dark:text-slate-400">{label}</dt>
      <dd className={`mt-1 text-3xl font-extrabold tabular-nums ${color}`}>{value}</dd>
    </div>
  )
}
