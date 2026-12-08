import { LABEL, type Limits, OPERATIONS, type Operation } from './questions'
import type { Summary } from './game'

// Browser storage can be missing or throw (private windows, blocked site
// data), so every read and write here fails soft.

const SETTINGS_KEY = 'math-facts:settings'
const RECORDS_KEY = 'math-facts:records'

export interface Settings {
  minutes: number
  enabled: Record<Operation, boolean>
  limits: Record<Operation, number>
}

export const DEFAULT_SETTINGS: Settings = {
  minutes: 2,
  enabled: { add: true, sub: true, mul: false, div: false },
  limits: { add: 18, sub: 18, mul: 100, div: 100 },
}

function read<T>(key: string): T | undefined {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : undefined
  } catch {
    return undefined
  }
}

function write(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Not saved; the game still works.
  }
}

export function loadSettings(): Settings {
  const saved = read<Partial<Settings>>(SETTINGS_KEY)
  return {
    minutes: typeof saved?.minutes === 'number' ? saved.minutes : DEFAULT_SETTINGS.minutes,
    enabled: { ...DEFAULT_SETTINGS.enabled, ...saved?.enabled },
    limits: { ...DEFAULT_SETTINGS.limits, ...saved?.limits },
  }
}

export function saveSettings(settings: Settings): void {
  write(SETTINGS_KEY, settings)
}

/** The operations and limits a game was played with. */
export function selectedLimits(settings: Settings): Limits {
  const limits: Limits = {}
  for (const op of OPERATIONS) if (settings.enabled[op]) limits[op] = settings.limits[op]
  return limits
}

/**
 * Records are kept per combination of operations and limits: 12 correct a
 * minute on facts to 18 says nothing about facts to 100, and it keeps a
 * younger and an older sibling on the same browser from competing.
 */
export function recordKey(limits: Limits): string {
  return OPERATIONS.filter((op) => limits[op] !== undefined)
    .map((op) => `${op}${limits[op]}`)
    .join(',')
}

export function describeLimits(limits: Limits): string {
  return OPERATIONS.filter((op) => limits[op] !== undefined)
    .map((op) => `${LABEL[op]} to ${limits[op]}`)
    .join(', ')
}

export interface GameRecord extends Summary {
  minutes: number
  /** ISO timestamp. */
  date: string
}

export function loadRecords(): Record<string, GameRecord> {
  return read<Record<string, GameRecord>>(RECORDS_KEY) ?? {}
}

export function getRecord(limits: Limits): GameRecord | undefined {
  return loadRecords()[recordKey(limits)]
}

export interface RecordResult {
  isRecord: boolean
  /** The best before this game, if there was one. */
  previous?: GameRecord
}

/** Saves the result if it beats the best correct-per-minute for these limits. */
export function submitResult(limits: Limits, result: GameRecord): RecordResult {
  const records = loadRecords()
  const key = recordKey(limits)
  const previous = records[key]
  const isRecord = result.correct > 0 && (!previous || result.correctPerMinute > previous.correctPerMinute)
  if (isRecord) write(RECORDS_KEY, { ...records, [key]: result })
  return { isRecord, previous }
}
