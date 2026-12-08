import type { Limits } from '../lib/questions'
import { describeLimits, getRecord } from '../lib/storage'
import { formatRate } from './format'

/** The best correct-per-minute for these facts and limits, or that there's none yet. */
export function BestScore({ limits }: { limits: Limits }) {
  const record = getRecord(limits)
  return (
    <div
      data-testid="best-score"
      className="rounded-2xl bg-white/70 px-4 py-3 text-center shadow-sm ring-1 ring-amber-200 dark:bg-slate-900/70 dark:ring-amber-900/60"
    >
      {record ? (
        <p className="text-lg">
          🏆 Best: <strong className="tabular-nums">{formatRate(record.correctPerMinute)}</strong> correct a minute
        </p>
      ) : (
        <p className="text-lg text-slate-600 dark:text-slate-400">🏆 No best score yet. Set one!</p>
      )}
      <p className="text-xs text-slate-500 dark:text-slate-400">{describeLimits(limits)}</p>
    </div>
  )
}
