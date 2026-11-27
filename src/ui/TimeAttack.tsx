import { useCallback, useEffect, useRef, useState } from 'react'
import type { Question } from '../core/bank'
import { nextQuestion, type Level } from '../core/levels'
import type { BasicId } from '../data/basics'
import { formatTime } from '../core/storage'
import { OptionView, Rich, Tex } from './Tex'
import { Kbd, LEVEL_NAME, QuitButton, TopBar, blurActive, useKeys } from './common'

/** この数だけ正解したらゴール */
export const GOAL = 10
/** 誤答のあと操作できない時間（その間に正しい答えと理由を表示） */
export const LOCK_MS = 1500
const OK_MS = 280
/** 直近この数の問題は、できるだけくり返さない */
const RECENT = 6

export type AttackResult = { timeMs: number; wrongs: Question[] }

type Props = {
  level: Level
  basics: BasicId[]
  onFinish: (r: AttackResult) => void
  onQuit: () => void
}

export function TimeAttack({ level, basics, onFinish, onQuit }: Props) {
  const [q, setQ] = useState<Question>(() => nextQuestion(level, basics))
  const [correct, setCorrect] = useState(0)
  const [phase, setPhase] = useState<'play' | 'ok' | 'ng'>('play')
  const [picked, setPicked] = useState<0 | 1 | null>(null)
  const [elapsed, setElapsed] = useState(0)
  const start = useRef(performance.now())
  const wrongs = useRef<Question[]>([])
  const timer = useRef<number | undefined>(undefined)
  const done = useRef(false)
  const recent = useRef<string[]>([q.id])

  const advance = useCallback(() => {
    const nq = nextQuestion(level, basics, Math.random, recent.current)
    recent.current = [...recent.current, nq.id].slice(-RECENT)
    setQ(nq)
    setPicked(null)
    setPhase('play')
  }, [level, basics])

  useEffect(() => {
    const id = window.setInterval(() => {
      if (!done.current) setElapsed(performance.now() - start.current)
    }, 100)
    return () => {
      window.clearInterval(id)
      window.clearTimeout(timer.current)
    }
  }, [])

  const answer = useCallback(
    (choice: 0 | 1) => {
      if (phase !== 'play' || done.current) return
      blurActive()
      setPicked(choice)
      if (choice === q.answer) {
        const n = correct + 1
        setCorrect(n)
        setPhase('ok')
        if (n >= GOAL) {
          done.current = true
          const timeMs = performance.now() - start.current
          setElapsed(timeMs)
          timer.current = window.setTimeout(() => onFinish({ timeMs, wrongs: wrongs.current }), 350)
          return
        }
        timer.current = window.setTimeout(advance, OK_MS)
      } else {
        wrongs.current = [...wrongs.current, q]
        setPhase('ng')
        timer.current = window.setTimeout(advance, LOCK_MS)
      }
    },
    [phase, q, correct, advance, onFinish],
  )

  // キーボード：S か ← で左、F か → で右（S・F は左手だけで答えられる配置）、Esc でやめる
  useKeys((key) => {
    if (key === 'ArrowLeft' || key === 's') {
      answer(0)
      return true
    }
    if (key === 'ArrowRight' || key === 'f') {
      answer(1)
      return true
    }
    if (key === 'Escape') {
      onQuit()
      return true
    }
  })

  const locked = phase !== 'play'
  const btnClass = (i: 0 | 1) => {
    const base = 'min-h-28 rounded-2xl border-2 px-2 py-2 text-slate-900 shadow-sm active:translate-y-px formula overflow-x-auto'
    if (phase === 'ng' && i === q.answer) return `${base} border-acc bg-acc/15`
    if (phase === 'ng' && i === picked) return `${base} border-vel bg-vel/10 opacity-60`
    if (phase === 'ok' && i === picked) return `${base} border-acc bg-acc/15`
    return `${base} border-slate-300 bg-white ${locked ? 'opacity-60' : ''}`
  }

  return (
    <div className="h-dvh flex flex-col">
      <TopBar
        left={<QuitButton onClick={onQuit} />}
        center={
          <span>
            Lv{level} {LEVEL_NAME[level]}
          </span>
        }
        right={<span className="font-mono text-lg tabular-nums text-slate-800">{formatTime(elapsed)}</span>}
      />
      <div className="flex justify-center gap-1.5 py-2 bg-white" aria-label={`正解 ${correct} / ${GOAL}`}>
        {Array.from({ length: GOAL }, (_, i) => (
          <span key={i} className={`h-2.5 w-5 rounded-full ${i < correct ? 'bg-acc' : 'bg-slate-200'}`} />
        ))}
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-4">
        <div className="mx-auto max-w-xl flex flex-col items-center gap-3 text-center">
          <p className="prose-math text-base font-bold leading-relaxed text-slate-700">
            <Rich text={q.ask} />
          </p>
          <div className="w-full overflow-x-auto rounded-2xl bg-white px-3 py-6 shadow-sm border border-slate-200">
            <Tex className="formula" tex={q.rel ? `${q.prompt} ${q.rel} \\ ?` : q.prompt} />
          </div>
          <p className="text-sm text-slate-500">
            （<Tex tex={q.cond} />）
          </p>
        </div>
      </div>

      <div className="relative bg-white border-t border-slate-200 px-3 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        {phase === 'ng' && (
          <div className="pop absolute inset-x-3 bottom-full mb-2 rounded-xl bg-vel px-3 py-2.5 text-white shadow-lg" role="alert">
            <p className="font-bold formula-sm">
              正しくは <OptionView o={q.options[q.answer]} />
            </p>
            {picked !== null && q.options[picked].why && (
              <p className="mt-1 leading-relaxed prose-math">
                <Rich text={q.options[picked].why!} />
              </p>
            )}
            <p className="mt-1 leading-relaxed prose-math">
              <Rich text={q.reason} />
            </p>
          </div>
        )}
        {phase === 'ok' && (
          <div className="pop absolute left-1/2 bottom-full mb-2 -translate-x-1/2 rounded-full bg-acc px-5 py-1.5 text-lg font-bold text-white shadow-lg">
            ○ 正解
          </div>
        )}
        <div className="mx-auto grid max-w-xl grid-cols-2 gap-3">
          {([0, 1] as const).map((i) => (
            <button key={i} onClick={() => answer(i)} disabled={locked} className={btnClass(i)}>
              <OptionView o={q.options[i]} />
              <span className="block">
                <Kbd>{i === 0 ? 'S / ←' : 'F / →'}</Kbd>
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
