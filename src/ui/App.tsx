import { useCallback, useEffect, useMemo, useState } from 'react'
import type { Question } from '../core/bank'
import { BASICS, BASIC_BY_ID, type BasicId } from '../data/basics'
import { clearAttempts, loadAttempts, loadSeen, markSeen, saveAttempt, type Attempt } from '../core/storage'
import { Home } from './Home'
import { ExplainList, BasicCard } from './Explain'
import { TimeAttack, type AttackResult } from './TimeAttack'
import { Result } from './Result'
import { useKeys } from './common'

type Screen =
  | { name: 'home' }
  | { name: 'list' }
  | { name: 'card'; id: BasicId; step: number }
  | { name: 'play'; key: number }
  | { name: 'result'; attempt: Attempt; before: Attempt[]; wrongs: Question[] }

const ALL: BasicId[] = BASICS.map((b) => b.id)
const isBasic = (s: string): s is BasicId => (ALL as string[]).includes(s)

/** URLパラメータ：?lv=1（すぐ開始） &b=B1,B2（出題する基本型） ?card=B1（解説カードを開く） &big=1（文字を大きく） */
function readParams() {
  const p = new URLSearchParams(window.location.search)
  const b = (p.get('b') ?? '').split(',').filter(isBasic)
  const card = p.get('card') ?? ''
  return {
    lv: p.get('lv') === '1',
    basics: b.length ? ALL.filter((x) => b.includes(x)) : ALL,
    card: isBasic(card) ? card : null,
    big: p.get('big') === '1',
  }
}

export default function App() {
  const init = useMemo(readParams, [])
  const [basics, setBasics] = useState<BasicId[]>(init.basics)
  const [attempts, setAttempts] = useState<Attempt[]>(() => loadAttempts())
  const [seen, setSeen] = useState<string[]>(() => loadSeen())
  const [screen, setScreen] = useState<Screen>(
    init.lv ? { name: 'play', key: 0 } : init.card ? { name: 'card', id: init.card, step: 0 } : { name: 'home' },
  )

  useEffect(() => {
    document.documentElement.classList.toggle('big', init.big)
  }, [init.big])

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [screen])

  const home = useCallback(() => setScreen({ name: 'home' }), [])
  const start = useCallback(() => setScreen({ name: 'play', key: Date.now() }), [])
  const openCard = useCallback((id: BasicId, step = 0) => {
    if (step === 2) setSeen(markSeen(id))
    setScreen({ name: 'card', id, step })
  }, [])

  const finish = useCallback(
    (r: AttackResult) => {
      const attempt: Attempt = {
        at: new Date().toISOString(),
        level: 1,
        basics,
        timeMs: Math.round(r.timeMs),
        wrong: r.wrongs.length,
        wrongIds: r.wrongs.map((q) => q.id),
      }
      const before = attempts
      setAttempts(saveAttempt(attempt))
      setScreen({ name: 'result', attempt, before, wrongs: r.wrongs })
    },
    [basics, attempts],
  )

  // トップ画面のキー：1 でタイムアタック、E で解説
  useKeys((key) => {
    if (screen.name !== 'home') return
    if (key === '1') {
      start()
      return true
    }
    if (key === 'e') {
      setScreen({ name: 'list' })
      return true
    }
  })

  switch (screen.name) {
    case 'play':
      return <TimeAttack key={screen.key} basics={basics} onFinish={finish} onQuit={home} />
    case 'result':
      return (
        <Result
          attempt={screen.attempt}
          before={screen.before}
          all={attempts}
          wrongs={screen.wrongs}
          onRetry={start}
          onHome={home}
          onExplain={(id) => openCard(id)}
        />
      )
    case 'list':
      return <ExplainList seen={seen} onOpen={(id) => openCard(id)} onBack={home} />
    case 'card': {
      const i = ALL.indexOf(screen.id)
      const next = ALL[i + 1]
      return (
        <BasicCard
          key={screen.id}
          basic={BASIC_BY_ID[screen.id]}
          step={screen.step}
          setStep={(s) => openCard(screen.id, s)}
          onBack={() => setScreen({ name: 'list' })}
          onNext={next ? () => openCard(next) : null}
          onAttack={start}
        />
      )
    }
    default:
      return (
        <Home
          basics={basics}
          setBasics={setBasics}
          attempts={attempts}
          seen={seen}
          onExplain={() => setScreen({ name: 'list' })}
          onStart={start}
          onClear={() => {
            clearAttempts()
            setAttempts([])
          }}
        />
      )
  }
}
