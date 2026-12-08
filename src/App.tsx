import { useCallback, useEffect, useState } from 'react'
import { Play } from './components/Play'
import { Results, type Outcome } from './components/Results'
import { Setup } from './components/Setup'
import { type Game, newGame, summarize } from './lib/game'
import { allQuestions, type Limits } from './lib/questions'
import { loadSettings, type RecordResult, saveSettings, selectedLimits, type Settings, submitResult } from './lib/storage'

type Screen =
  | { name: 'setup' }
  | { name: 'play'; limits: Limits; minutes: number; game: Game; startedAt: number }
  | {
      name: 'results'
      limits: Limits
      minutes: number
      game: Game
      elapsedMs: number
      outcome: Outcome
      record: RecordResult | null
    }

export default function App() {
  const [settings, setSettings] = useState<Settings>(loadSettings)
  const [screen, setScreen] = useState<Screen>({ name: 'setup' })

  // Each screen starts at the top, not wherever the last one was scrolled to.
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [screen.name])

  const start = useCallback((s: Settings) => {
    saveSettings(s)
    setSettings(s)
    const limits = selectedLimits(s)
    setScreen({ name: 'play', limits, minutes: s.minutes, game: newGame(allQuestions(limits)), startedAt: Date.now() })
  }, [])

  const finish = useCallback(
    (game: Game, elapsedMs: number, outcome: Outcome) => {
      if (screen.name !== 'play') return
      const { limits, minutes } = screen
      // A game ended early with the End button doesn't count toward records:
      // a few quick answers in ten seconds would make an unbeatable rate.
      const record =
        outcome === 'quit'
          ? null
          : submitResult(limits, { ...summarize(game.attempts, elapsedMs), minutes, date: new Date().toISOString() })
      setScreen({ name: 'results', limits, minutes, game, elapsedMs, outcome, record })
    },
    [screen],
  )

  return (
    <div className="min-h-dvh bg-gradient-to-b from-indigo-50 to-sky-100 text-slate-900 dark:from-slate-950 dark:to-indigo-950 dark:text-slate-100">
      <main className="mx-auto flex min-h-dvh max-w-2xl flex-col px-4 py-6 sm:py-10">
        {screen.name === 'setup' && <Setup initial={settings} onStart={start} />}
        {screen.name === 'play' && (
          <Play
            key={screen.startedAt}
            initialGame={screen.game}
            minutes={screen.minutes}
            startedAt={screen.startedAt}
            onFinish={finish}
          />
        )}
        {screen.name === 'results' && (
          <Results
            game={screen.game}
            limits={screen.limits}
            minutes={screen.minutes}
            elapsedMs={screen.elapsedMs}
            outcome={screen.outcome}
            record={screen.record}
            onPlayAgain={() => start(settings)}
            onChangeSettings={() => setScreen({ name: 'setup' })}
          />
        )}
      </main>
    </div>
  )
}
