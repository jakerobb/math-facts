import { type FormEvent, useState } from 'react'
import { LABEL, maxOperand, OPERATIONS, type Operation, questionsFor, SYMBOL } from '../lib/questions'
import { describeLimits, getRecord, selectedLimits, type Settings } from '../lib/storage'
import { formatRate } from './format'

interface Props {
  initial: Settings
  onStart: (settings: Settings) => void
}

/** The biggest fact a limit allows, e.g. "up to 9 + 9 = 18". */
function scopeHint(op: Operation, limit: number): string {
  const n = maxOperand(op, limit)
  if (op === 'div' && n < 1) return 'needs a limit of at least 1'
  if (n < 0) return 'enter a limit of 0 or more'
  switch (op) {
    case 'add':
      return `up to ${n} + ${n} = ${n + n}`
    case 'sub':
      return `up to ${n + n} − ${n} = ${n}`
    case 'mul':
      return `up to ${n} × ${n} = ${n * n}`
    case 'div':
      return `up to ${n * n} ÷ ${n} = ${n}`
  }
}

export function Setup({ initial, onStart }: Props) {
  const [minutes, setMinutes] = useState(String(initial.minutes))
  const [enabled, setEnabled] = useState(initial.enabled)
  const [limits, setLimits] = useState<Record<Operation, string>>(
    () => Object.fromEntries(OPERATIONS.map((op) => [op, String(initial.limits[op])])) as Record<Operation, string>,
  )

  const parsedMinutes = Number(minutes)
  const parsedLimits = Object.fromEntries(OPERATIONS.map((op) => [op, Number(limits[op])])) as Record<Operation, number>
  const settings: Settings = { minutes: parsedMinutes, enabled, limits: parsedLimits }

  const count = OPERATIONS.reduce(
    (sum, op) => sum + (enabled[op] && limits[op] !== '' ? questionsFor(op, parsedLimits[op]).length : 0),
    0,
  )
  const minutesValid = minutes !== '' && Number.isFinite(parsedMinutes) && parsedMinutes > 0 && parsedMinutes <= 60
  const anyEnabled = OPERATIONS.some((op) => enabled[op])
  const canStart = minutesValid && anyEnabled && count > 0
  const record = canStart ? getRecord(selectedLimits(settings)) : undefined

  function submit(e: FormEvent) {
    e.preventDefault()
    if (canStart) onStart(settings)
  }

  return (
    <form onSubmit={submit} className="flex flex-1 flex-col gap-6">
      <header className="text-center">
        <h1 className="text-4xl font-extrabold tracking-tight text-indigo-700 sm:text-5xl dark:text-indigo-300">
          Math Facts
        </h1>
        <p className="mt-2 text-slate-600 dark:text-slate-400">Pick your facts, set the timer, and go!</p>
      </header>

      <section className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
        <label className="flex items-center justify-between gap-4 text-lg font-semibold">
          <span>Minutes</span>
          <input
            type="number"
            inputMode="decimal"
            min={0.5}
            max={60}
            step={0.5}
            value={minutes}
            onChange={(e) => setMinutes(e.target.value)}
            className="w-24 rounded-xl border border-slate-300 bg-white px-3 py-2 text-center text-xl dark:border-slate-700 dark:bg-slate-950"
          />
        </label>
        {!minutesValid && <p className="mt-2 text-sm text-rose-600">Choose between 0.5 and 60 minutes.</p>}
      </section>

      <section className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
        <h2 className="mb-1 text-lg font-semibold">Facts</h2>
        <p className="mb-4 text-sm text-slate-500 dark:text-slate-400">
          The limit is the biggest number in the fact: 18 means up to 9 + 9, 100 means up to 10 × 10.
        </p>
        <ul className="flex flex-col gap-3">
          {OPERATIONS.map((op) => (
            <li
              key={op}
              className={`flex flex-wrap items-center gap-3 rounded-2xl border p-3 transition ${
                enabled[op]
                  ? 'border-indigo-300 bg-indigo-50 dark:border-indigo-700 dark:bg-indigo-950/50'
                  : 'border-slate-200 dark:border-slate-800'
              }`}
            >
              <label className="flex flex-1 cursor-pointer items-center gap-3 text-lg font-medium">
                <input
                  type="checkbox"
                  checked={enabled[op]}
                  onChange={(e) => setEnabled({ ...enabled, [op]: e.target.checked })}
                  className="size-6 accent-indigo-600"
                />
                <span className="grid size-9 place-items-center rounded-xl bg-indigo-600 text-xl font-bold text-white">
                  {SYMBOL[op]}
                </span>
                {LABEL[op]}
              </label>
              <label className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
                Limit
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={10000}
                  aria-label={`${LABEL[op]} limit`}
                  value={limits[op]}
                  disabled={!enabled[op]}
                  onChange={(e) => setLimits({ ...limits, [op]: e.target.value })}
                  className="w-20 rounded-xl border border-slate-300 bg-white px-2 py-1.5 text-center text-lg text-slate-900 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </label>
              {enabled[op] && limits[op] !== '' && (
                <p className="w-full pl-9 text-sm text-slate-500 dark:text-slate-400">{scopeHint(op, parsedLimits[op])}</p>
              )}
            </li>
          ))}
        </ul>
      </section>

      <div className="text-center text-sm text-slate-600 dark:text-slate-400">
        {!anyEnabled ? (
          'Pick at least one kind of fact.'
        ) : count === 0 ? (
          'Those limits leave no questions. Try bigger limits.'
        ) : (
          <>
            {count} questions
            {record && (
              <>
                {' · '}Best for {describeLimits(selectedLimits(settings))}:{' '}
                <strong>{formatRate(record.correctPerMinute)}</strong> correct a minute
              </>
            )}
          </>
        )}
      </div>

      <button
        type="submit"
        disabled={!canStart}
        className="sticky bottom-4 mt-auto rounded-3xl bg-indigo-600 py-5 text-3xl font-extrabold text-white shadow-lg shadow-indigo-600/30 transition hover:bg-indigo-500 active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-slate-400 disabled:shadow-none"
      >
        Start
      </button>
    </form>
  )
}
