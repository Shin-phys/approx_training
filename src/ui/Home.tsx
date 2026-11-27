import { BASICS, type BasicId } from '../data/basics'
import { bestTime, formatTime, type Attempt } from '../core/storage'
import { Kbd, LEVEL_NAME } from './common'
import { Tex } from './Tex'
import { GOAL } from './TimeAttack'

type Props = {
  basics: BasicId[]
  setBasics: (b: BasicId[]) => void
  attempts: Attempt[]
  seen: string[]
  onExplain: () => void
  onStart: () => void
  onClear: () => void
}

const LATER: { level: number; desc: string }[] = [
  { level: 2, desc: '小さい量を見つけて、(1+x) の形に括り出す' },
  { level: 3, desc: '何次の項まで残すかを判断する' },
  { level: 4, desc: '物理の場面で、近似した結果を選ぶ' },
]

export function Home({ basics, setBasics, attempts, seen, onExplain, onStart, onClear }: Props) {
  const toggle = (id: BasicId) => {
    const next = basics.includes(id) ? basics.filter((b) => b !== id) : [...basics, id]
    if (next.length) setBasics(BASICS.map((b) => b.id).filter((b) => next.includes(b)))
  }
  const best = bestTime(attempts, 1)
  const count = attempts.filter((a) => a.level === 1).length
  const seenCount = BASICS.filter((b) => seen.includes(b.id)).length

  return (
    <div className="mx-auto max-w-xl px-4 py-6 flex flex-col gap-6">
      <header className="text-center">
        <h1 className="text-3xl font-bold text-slate-900">近トレ</h1>
        <p className="mt-1 text-sm leading-relaxed text-slate-600">
          高校物理の近似式トレーニング　<Tex tex="(1+x)^n \fallingdotseq 1+nx" />
        </p>
      </header>

      <section>
        <h2 className="mb-2 text-sm font-bold text-slate-700">解説モード</h2>
        <button
          onClick={onExplain}
          className="flex w-full items-center gap-3 rounded-2xl bg-white p-4 text-left shadow-sm border border-slate-200 active:translate-y-px"
        >
          <span className="flex-1">
            <span className="block font-bold text-slate-900">基本型を学ぶ</span>
            <span className="mt-1 block text-sm leading-relaxed text-slate-600">
              しくみ → 精度（グラフで誤差を確かめる）→ 場面（括り出し・展開・次数）
            </span>
            <span className="mt-1 block text-xs text-slate-500">
              読んだカード {seenCount} / {BASICS.length}
            </span>
          </span>
          <span className="shrink-0 rounded-xl border-2 border-pos px-4 py-3 font-bold text-pos">
            ひらく <Kbd>E</Kbd>
          </span>
        </button>
      </section>

      <section>
        <h2 className="mb-2 text-sm font-bold text-slate-700">タイムアタック（{GOAL}問正解でゴール）</h2>
        <div className="rounded-2xl bg-white p-4 shadow-sm border border-slate-200">
          <div className="flex items-center gap-3">
            <div className="flex-1">
              <p className="font-bold text-slate-900">
                <span className="mr-2 rounded bg-slate-800 px-1.5 py-0.5 text-xs text-white">Lv1</span>
                {LEVEL_NAME[1]}
              </p>
              <p className="mt-1 text-sm leading-relaxed text-slate-600">基本型の展開結果として正しいほうを選ぶ</p>
              <p className="mt-1 text-xs text-slate-500">{best === null ? '記録なし' : `自己ベスト ${formatTime(best)} 秒・${count} 回`}</p>
            </div>
            <button onClick={onStart} className="min-h-14 shrink-0 rounded-xl bg-pos px-5 font-bold text-white shadow-sm active:translate-y-px">
              スタート <Kbd light>1</Kbd>
            </button>
          </div>
          <div className="mt-3 border-t border-slate-100 pt-3">
            <p className="mb-2 text-xs font-bold text-slate-500">出題する基本型</p>
            <div className="flex flex-wrap gap-2">
              {BASICS.map((b) => {
                const on = basics.includes(b.id)
                return (
                  <button
                    key={b.id}
                    onClick={() => toggle(b.id)}
                    aria-pressed={on}
                    className={`min-h-11 rounded-full border-2 px-3 text-sm font-bold ${on ? 'bg-pos text-white border-pos' : 'bg-white text-slate-600 border-slate-300'}`}
                  >
                    {on ? '✓ ' : ''}
                    {b.id} {b.name}
                  </button>
                )
              })}
            </div>
          </div>
        </div>
        <div className="mt-3 flex flex-col gap-2">
          {LATER.map(({ level, desc }) => (
            <div key={level} className="rounded-2xl bg-slate-100 px-4 py-3 text-slate-500 border border-slate-200">
              <p className="font-bold">
                <span className="mr-2 rounded bg-slate-400 px-1.5 py-0.5 text-xs text-white">Lv{level}</span>
                {LEVEL_NAME[level]}
                <span className="ml-2 text-xs font-normal">準備中</span>
              </p>
              <p className="mt-1 text-sm">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      <footer className="text-center text-xs leading-relaxed text-slate-500">
        <p>まちがえると 1.5 秒操作できなくなり、その間に正しい答えと理由が出ます。</p>
        <p className="mt-1">記録はこの端末の中だけに保存されます。</p>
        <p className="kbd-note mt-1">キーボードだけでも操作できます（E で解説、1 でスタート、S / F で回答、Esc で戻る）。</p>
        {attempts.length > 0 && (
          <button onClick={onClear} className="mt-2 min-h-11 px-3 underline">
            記録を消す
          </button>
        )}
      </footer>
    </div>
  )
}
