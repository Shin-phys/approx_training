import { useState } from 'react'
import { BASICS, type Basic, type BasicId, type PlotSpec, type Scene, type StepLabel } from '../data/basics'
import { Rich, Tex } from './Tex'
import { APPROX_COLOR, Plot, TRUTH_COLOR, bandAround0, relErr } from './Plot'
import { AreaDiagram, UnitCircle } from './Figures'
import { GhostButton, Kbd, PrimaryButton, QuitButton, TopBar, useKeys } from './common'

const STEP_NAMES = ['しくみ', '精度', '場面'] as const
const deg = (rad: number) => (rad * 180) / Math.PI

// ---------- 一覧 ----------

export function ExplainList({ seen, onOpen, onBack }: { seen: string[]; onOpen: (id: BasicId) => void; onBack: () => void }) {
  useKeys((key) => {
    if (key === 'Escape') {
      onBack()
      return true
    }
    const i = Number(key) - 1
    if (BASICS[i]) {
      onOpen(BASICS[i].id)
      return true
    }
  })
  return (
    <div className="min-h-dvh">
      <TopBar left={<QuitButton onClick={onBack} label="もどる" />} center="解説モード" />
      <div className="mx-auto max-w-xl px-4 py-5 flex flex-col gap-3">
        <p className="text-sm leading-relaxed text-slate-600">
          基本型ごとに「しくみ → 精度 → 場面」の順に進みます。場面では「括り出し → 展開 → 次数」の3段階で近似を使います。
        </p>
        {BASICS.map((b, i) => (
          <button
            key={b.id}
            onClick={() => onOpen(b.id)}
            className="flex items-center gap-3 rounded-2xl bg-white p-4 text-left shadow-sm border border-slate-200 active:translate-y-px"
          >
            <span className="rounded bg-slate-800 px-1.5 py-0.5 text-xs font-bold text-white">{b.id}</span>
            <span className="flex-1">
              <span className="block font-bold text-slate-900">{b.name}</span>
              <span className="mt-1 block overflow-x-auto text-slate-800">
                <Tex tex={b.formula} />
              </span>
            </span>
            {seen.includes(b.id) && <span className="text-xs font-bold text-acc">✓ 読んだ</span>}
            <Kbd>{i + 1}</Kbd>
          </button>
        ))}
      </div>
    </div>
  )
}

// ---------- 基本型カード ----------

type CardProps = {
  basic: Basic
  step: number
  setStep: (s: number) => void
  onBack: () => void
  onNext: (() => void) | null
  onAttack: () => void
}

export function BasicCard({ basic, step, setStep, onBack, onNext, onAttack }: CardProps) {
  useKeys((key) => {
    if (key === 'Escape') {
      onBack()
      return true
    }
    if (key === 'ArrowRight' && step < 2) {
      setStep(step + 1)
      return true
    }
    if (key === 'ArrowLeft' && step > 0) {
      setStep(step - 1)
      return true
    }
  })

  return (
    <div className="min-h-dvh flex flex-col">
      <TopBar
        left={<QuitButton onClick={onBack} label="一覧" />}
        center={
          <span>
            {basic.id} {basic.name}
          </span>
        }
      />
      <nav className="flex bg-white border-b border-slate-200" aria-label="ステップ">
        {STEP_NAMES.map((name, i) => (
          <button
            key={name}
            onClick={() => setStep(i)}
            aria-current={step === i ? 'step' : undefined}
            className={`min-h-11 flex-1 border-b-4 text-sm font-bold ${step === i ? 'border-pos text-pos' : 'border-transparent text-slate-500'}`}
          >
            {i + 1} {name}
          </button>
        ))}
      </nav>

      <main className="flex-1 mx-auto w-full max-w-xl px-4 py-4 flex flex-col gap-4">
        <div className="rounded-2xl bg-white px-3 py-4 text-center shadow-sm border border-slate-200">
          <div className={`${basic.formula.length > 60 ? 'formula-sm' : 'formula'} overflow-x-auto`}>
            <Tex tex={basic.formula} />
          </div>
          <p className="mt-1 text-sm text-slate-500">
            （<Tex tex={basic.cond} />）
          </p>
        </div>
        {step === 0 && <StepIntro basic={basic} />}
        {step === 1 && (basic.plot ? <Accuracy plot={basic.plot} /> : <AreaAccuracy />)}
        {step === 2 && <StepScenes scenes={basic.scenes} />}
      </main>

      <footer className="sticky bottom-0 bg-white border-t border-slate-200 px-3 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <div className="mx-auto grid max-w-xl grid-cols-2 gap-3">
          {step > 0 ? (
            <GhostButton onClick={() => setStep(step - 1)}>
              ← {STEP_NAMES[step - 1]}
            </GhostButton>
          ) : (
            <GhostButton onClick={onBack}>一覧へ</GhostButton>
          )}
          {step < 2 ? (
            <PrimaryButton onClick={() => setStep(step + 1)}>
              {STEP_NAMES[step + 1]} → <Kbd light>→</Kbd>
            </PrimaryButton>
          ) : onNext ? (
            <PrimaryButton onClick={onNext}>次の基本型へ</PrimaryButton>
          ) : (
            <PrimaryButton onClick={onAttack}>タイムアタックへ</PrimaryButton>
          )}
        </div>
      </footer>
    </div>
  )
}

// ---------- 1 しくみ ----------

function StepIntro({ basic }: { basic: Basic }) {
  return (
    <>
      {basic.intro.map((p, i) => (
        <p key={i} className="prose-math leading-loose text-slate-800">
          <Rich text={p} />
        </p>
      ))}
      {basic.id === 'B2' && <UnitCircle />}
      {basic.id === 'B4' && (
        <figure className="rounded-xl bg-white p-3 border border-slate-200">
          <AreaDiagram a={0.3} b={0.2} />
        </figure>
      )}
      {basic.plot && basic.id !== 'B2' && (
        <figure className="rounded-xl bg-white p-3 border border-slate-200">
          <PlotLegend v={basic.plot.variants[0]} />
          <Plot v={basic.plot.variants[0]} range={basic.plot.range} band={false} />
        </figure>
      )}
      {basic.example && (
        <table className="w-full overflow-hidden rounded-xl bg-white text-center text-sm border border-slate-200">
          <thead className="bg-slate-100">
            <tr>
              {basic.example.head.map((h, i) => (
                <th key={i} className="px-2 py-2 font-bold" style={{ color: basic.id === 'B2' ? undefined : i === 1 ? TRUTH_COLOR : i === 2 ? APPROX_COLOR : undefined }}>
                  <Rich text={h} />
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {basic.example.rows.map((r, i) => (
              <tr key={i} className="border-t border-slate-100">
                {r.map((c, j) => (
                  <td key={j} className="px-2 py-2">
                    <Rich text={c} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  )
}

function PlotLegend({ v }: { v: PlotSpec['variants'][number] }) {
  return (
    <div className="mb-1 flex flex-wrap justify-center gap-x-4 gap-y-1 text-sm">
      <span className="flex items-center gap-1.5">
        <span className="inline-block h-1 w-6 rounded" style={{ background: TRUTH_COLOR }} />
        <Tex tex={`y = ${v.truthTex}`} />
      </span>
      <span className="flex items-center gap-1.5">
        <span className="inline-block h-1 w-6 rounded" style={{ background: APPROX_COLOR }} />
        <Tex tex={`y = ${v.approxTex}`} />
      </span>
      {v.lower && (
        <span className="flex items-center gap-1.5">
          <span className="inline-block w-6 border-t-2 border-dashed border-vel" />
          <Tex tex={`y = ${v.lower.tex}`} />
        </span>
      )}
    </div>
  )
}

// ---------- 2 精度 ----------

function pct(e: number) {
  if (!Number.isFinite(e)) return '—'
  const p = Math.abs(e) * 100
  return p < 0.01 ? '0.01% 未満' : `${p < 10 ? p.toFixed(2) : p.toFixed(1)}%`
}

function Accuracy({ plot }: { plot: PlotSpec }) {
  const [key, setKey] = useState(plot.variants[0].key)
  const v = plot.variants.find((x) => x.key === key) ?? plot.variants[0]
  const [x, setX] = useState(Math.round(plot.range[1] * 0.3 * 100) / 100)
  const t = v.truth(x)
  const a = v.approx(x)
  const e = relErr(t, a)
  const [b0, b1] = bandAround0(v.truth, v.approx, plot.range)
  const ang = (r: number) => (plot.angle ? `（${deg(r).toFixed(1)}°）` : '')

  return (
    <>
      <p className="leading-relaxed text-slate-800">
        スライダーで <Tex tex={plot.varTex} /> を動かし、近似がどこまで使えるかを確かめよう。緑の帯が、誤差が 1% 以内に収まる範囲です。
      </p>
      {plot.variants.length > 1 && (
        <div className="flex flex-wrap gap-2" role="group" aria-label="式の切りかえ">
          {plot.variants.map((w) => (
            <button
              key={w.key}
              onClick={() => setKey(w.key)}
              aria-pressed={w.key === key}
              className={`min-h-11 rounded-full border-2 px-3 text-sm font-bold ${w.key === key ? 'bg-pos text-white border-pos' : 'bg-white text-slate-700 border-slate-300'}`}
            >
              <Tex tex={w.label} />
            </button>
          ))}
        </div>
      )}
      <figure className="rounded-xl bg-white p-3 border border-slate-200">
        <PlotLegend v={v} />
        <Plot v={v} range={plot.range} x={x} />
        <label className="mt-2 flex items-center gap-3 text-sm text-slate-700">
          <span className="shrink-0 font-mono tabular-nums">
            <Tex tex={plot.varTex} /> = {x.toFixed(2)}
            {ang(x)}
          </span>
          <input
            type="range"
            min={plot.range[0]}
            max={plot.range[1]}
            step={0.01}
            value={x}
            onChange={(ev) => setX(Number(ev.target.value))}
            className="w-full"
            aria-label="小さい量の大きさ"
          />
        </label>
      </figure>
      <div className="grid grid-cols-3 gap-2 text-center">
        <div className="rounded-xl bg-white p-2 border border-slate-200">
          <p className="text-xs text-slate-500">真の値</p>
          <p className="font-mono text-lg font-bold tabular-nums" style={{ color: TRUTH_COLOR }}>
            {t.toFixed(4)}
          </p>
        </div>
        <div className="rounded-xl bg-white p-2 border border-slate-200">
          <p className="text-xs text-slate-500">近似値</p>
          <p className="font-mono text-lg font-bold tabular-nums" style={{ color: APPROX_COLOR }}>
            {a.toFixed(4)}
          </p>
        </div>
        <div className={`rounded-xl p-2 border ${Math.abs(e) <= 0.01 ? 'bg-acc/10 border-acc/40' : 'bg-vel/10 border-vel/40'}`}>
          <p className="text-xs text-slate-500">誤差</p>
          <p className="font-mono text-lg font-bold tabular-nums text-slate-900">{pct(e)}</p>
        </div>
      </div>
      {v.lower && (
        <p className="text-sm text-slate-700">
          点線（<Tex tex={`${v.truthTex} \\fallingdotseq ${v.lower.tex}`} /> で止めた場合）の誤差：
          <b className="font-mono">{pct(relErr(t, v.lower.f(x)))}</b>
        </p>
      )}
      <p className="rounded-xl bg-acc/10 px-3 py-2 text-sm leading-relaxed text-slate-800">
        誤差 1% 以内：
        <b className="font-mono">
          {b0.toFixed(2)}
          {ang(b0)} ＜ <Tex tex={plot.varTex} /> ＜ {b1.toFixed(2)}
          {ang(b1)}
        </b>
        {v.lower && (() => {
          const [l0, l1] = bandAround0(v.truth, v.lower.f, plot.range)
          return (
            <>
              <br />
              （<Tex tex={v.lower.tex} /> で止めると {l0.toFixed(2)} ＜ <Tex tex={plot.varTex} /> ＜ {l1.toFixed(2)}）
            </>
          )
        })()}
      </p>
    </>
  )
}

function AreaAccuracy() {
  const [a, setA] = useState(0.2)
  const [b, setB] = useState(0.1)
  const t = (1 + a) * (1 + b)
  const ap = 1 + a + b
  const e = relErr(t, ap)
  const slider = (label: string, v: number, set: (n: number) => void) => (
    <label className="flex items-center gap-3 text-sm text-slate-700">
      <span className="w-24 shrink-0 whitespace-nowrap font-mono tabular-nums">
        <Tex tex={label} /> = {v.toFixed(2)}
      </span>
      <input type="range" min={0} max={0.4} step={0.01} value={v} onChange={(ev) => set(Number(ev.target.value))} className="w-full" />
    </label>
  )
  return (
    <>
      <p className="leading-relaxed text-slate-800">
        <Tex tex="a" />、<Tex tex="b" /> を動かすと、落とした部分 <Tex tex="ab" />（橙）の大きさが変わります。
      </p>
      <figure className="rounded-xl bg-white p-3 border border-slate-200">
        <AreaDiagram a={a} b={b} />
        <div className="mt-2 flex flex-col gap-2">
          {slider('a', a, setA)}
          {slider('b', b, setB)}
        </div>
      </figure>
      <div className="grid grid-cols-3 gap-2 text-center">
        <div className="rounded-xl bg-white p-2 border border-slate-200">
          <p className="text-xs text-slate-500">
            <Tex tex="(1+a)(1+b)" />
          </p>
          <p className="font-mono text-lg font-bold tabular-nums" style={{ color: TRUTH_COLOR }}>
            {t.toFixed(4)}
          </p>
        </div>
        <div className="rounded-xl bg-white p-2 border border-slate-200">
          <p className="text-xs text-slate-500">
            <Tex tex="1+a+b" />
          </p>
          <p className="font-mono text-lg font-bold tabular-nums" style={{ color: APPROX_COLOR }}>
            {ap.toFixed(4)}
          </p>
        </div>
        <div className={`rounded-xl p-2 border ${Math.abs(e) <= 0.01 ? 'bg-acc/10 border-acc/40' : 'bg-vel/10 border-vel/40'}`}>
          <p className="text-xs text-slate-500">誤差</p>
          <p className="font-mono text-lg font-bold tabular-nums text-slate-900">{pct(e)}</p>
        </div>
      </div>
      <p className="text-sm leading-relaxed text-slate-700">
        差はちょうど <Tex tex="ab" /> = {(a * b).toFixed(4)}。<Tex tex="a" />、<Tex tex="b" /> がともに 0.1 なら 0.01 で、誤差は 1% 弱です。
      </p>
    </>
  )
}

// ---------- 3 場面 ----------

const LABEL_STYLE: Record<StepLabel, string> = {
  式: 'bg-slate-700',
  括り出し: 'bg-pos',
  展開: 'bg-pos',
  次数: 'bg-vel',
  結果: 'bg-acc',
}
const LABEL_TEXT: Record<StepLabel, string> = {
  式: '式',
  括り出し: '① 括り出し',
  展開: '② 展開',
  次数: '③ 次数',
  結果: '結果',
}

function StepScenes({ scenes }: { scenes: Scene[] }) {
  return (
    <>
      <p className="leading-relaxed text-slate-800">
        この基本型を使う場面です。「次へ」を押して、<b>① 括り出し → ② 展開 → ③ 次数</b> の順に進めよう。先を予想してから押すと効果的です。
      </p>
      {scenes.map((s) => (
        <SceneCard key={s.id} scene={s} />
      ))}
    </>
  )
}

function SceneCard({ scene }: { scene: Scene }) {
  const [shown, setShown] = useState(1)
  const done = shown >= scene.steps.length
  return (
    <section className="rounded-2xl bg-white p-4 shadow-sm border border-slate-200">
      <h3 className="mb-3 flex items-center gap-2 font-bold text-slate-900">
        <span className={`rounded px-1.5 py-0.5 text-xs text-white ${scene.level === '基礎' ? 'bg-slate-500' : 'bg-vel'}`}>{scene.level}</span>
        <Rich text={scene.title} />
      </h3>
      <ol className="flex flex-col gap-3">
        {scene.steps.slice(0, shown).map((st, i) => (
          <li key={i} className="pop flex gap-2">
            <span className={`h-fit shrink-0 rounded px-1.5 py-0.5 text-xs font-bold text-white ${LABEL_STYLE[st.label]}`}>
              {LABEL_TEXT[st.label]}
            </span>
            <p className="prose-math min-w-0 overflow-x-auto leading-loose text-slate-800">
              <Rich text={st.text} />
            </p>
          </li>
        ))}
      </ol>
      <div className="mt-3 text-right">
        {done ? (
          <button onClick={() => setShown(1)} className="min-h-11 px-3 text-sm text-slate-500 underline">
            最初から
          </button>
        ) : (
          <button
            onClick={() => setShown(shown + 1)}
            className="min-h-11 rounded-xl border-2 border-pos bg-white px-4 text-sm font-bold text-pos active:translate-y-px"
          >
            次へ：{LABEL_TEXT[scene.steps[shown].label]}
          </button>
        )}
      </div>
    </section>
  )
}
