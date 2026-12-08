export function formatRate(perMinute: number): string {
  return perMinute.toFixed(1)
}

export function formatClock(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000))
  const m = Math.floor(total / 60)
  const s = total % 60
  return `${m}:${String(s).padStart(2, '0')}`
}

export function formatDuration(ms: number): string {
  const total = Math.round(ms / 1000)
  const m = Math.floor(total / 60)
  const s = total % 60
  if (m === 0) return `${s} second${s === 1 ? '' : 's'}`
  if (s === 0) return `${m} minute${m === 1 ? '' : 's'}`
  return `${m}:${String(s).padStart(2, '0')}`
}
