import type { PlotSpec } from '../data/basics'

type Variant = PlotSpec['variants'][number]

export const TRUTH_COLOR = '#64748b'
export const APPROX_COLOR = '#0072b2'
const LOWER_COLOR = '#d55e00'
const BAND_COLOR = '#009e73'

/** 相対誤差（近似値 − 真の値）／真の値 */
export const relErr = (truth: number, approx: number) =>
  Math.abs(truth) < 1e-12 ? (Math.abs(approx) < 1e-12 ? 0 : Infinity) : (approx - truth) / truth

/** x=0 を含み、相対誤差が tol 以内に収まる範囲 */
export function bandAround0(f: (x: number) => number, g: (x: number) => number, range: [number, number], tol = 0.01): [number, number] {
  const step = (range[1] - range[0]) / 2000
  const ok = (x: number) => Math.abs(relErr(f(x), g(x))) <= tol
  let lo = 0
  while (lo - step >= range[0] && ok(lo - step)) lo -= step
  let hi = 0
  while (hi + step <= range[1] && ok(hi + step)) hi += step
  return [lo, hi]
}

type Props = {
  v: Variant
  range: [number, number]
  varTex?: string
  /** 現在の x（印をつける） */
  x?: number
  /** 誤差1%以内の範囲を塗る */
  band?: boolean
  className?: string
}

/** 真の値（灰）と近似式（青）を重ねたグラフ */
export function Plot({ v, range, x, band = true, className }: Props) {
  const W = 360
  const H = 230
  const pad = { l: 34, r: 12, t: 12, b: 26 }
  const N = 240
  const xs = Array.from({ length: N + 1 }, (_, i) => range[0] + ((range[1] - range[0]) * i) / N)
  const ys = [...xs.map(v.truth), ...xs.map(v.approx), ...(v.lower ? xs.map(v.lower.f) : [])].filter(Number.isFinite)
  let y0 = Math.min(...ys)
  let y1 = Math.max(...ys)
  const span = y1 - y0 || 1
  y0 -= span * 0.08
  y1 += span * 0.08
  const px = (t: number) => pad.l + ((W - pad.l - pad.r) * (t - range[0])) / (range[1] - range[0])
  const py = (y: number) => pad.t + ((H - pad.t - pad.b) * (y1 - y)) / (y1 - y0)
  const line = (f: (t: number) => number) => xs.map((t, i) => `${i ? 'L' : 'M'}${px(t).toFixed(1)},${py(f(t)).toFixed(1)}`).join('')
  const [b0, b1] = bandAround0(v.truth, v.approx, range)
  const axisY = y0 <= 0 && 0 <= y1 ? py(0) : H - pad.b
  const fmt = (n: number) => (Math.abs(n) < 1e-9 ? '0' : String(Math.round(n * 100) / 100))
  const yTicks = [y0 + span * 0.08, (y0 + y1) / 2, y1 - span * 0.08]

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className={className ?? 'w-full'} role="img" aria-label="真の値と近似式のグラフ">
      {band && (
        <rect x={px(b0)} y={pad.t} width={Math.max(px(b1) - px(b0), 1)} height={H - pad.t - pad.b} fill={BAND_COLOR} opacity={0.12} />
      )}
      {/* 軸 */}
      <line x1={pad.l} x2={W - pad.r} y1={axisY} y2={axisY} stroke="#cbd5e1" />
      <line x1={px(0)} x2={px(0)} y1={pad.t} y2={H - pad.b} stroke="#cbd5e1" />
      <line x1={pad.l} x2={pad.l} y1={pad.t} y2={H - pad.b} stroke="#94a3b8" />
      <line x1={pad.l} x2={W - pad.r} y1={H - pad.b} y2={H - pad.b} stroke="#94a3b8" />
      {[range[0], 0, range[1]].map((t) => (
        <text key={t} x={px(t)} y={H - 8} fontSize={11} textAnchor="middle" fill="#64748b">
          {fmt(t)}
        </text>
      ))}
      {yTicks.map((y, i) => (
        <text key={i} x={pad.l - 4} y={py(y) + 4} fontSize={11} textAnchor="end" fill="#64748b">
          {fmt(y)}
        </text>
      ))}
      {/* 曲線 */}
      {v.lower && <path d={line(v.lower.f)} fill="none" stroke={LOWER_COLOR} strokeWidth={2} strokeDasharray="5 4" />}
      <path d={line(v.truth)} fill="none" stroke={TRUTH_COLOR} strokeWidth={3} />
      <path d={line(v.approx)} fill="none" stroke={APPROX_COLOR} strokeWidth={2.5} />
      {/* 現在の x */}
      {x !== undefined && (
        <g>
          <line x1={px(x)} x2={px(x)} y1={pad.t} y2={H - pad.b} stroke="#0f172a" strokeDasharray="3 3" strokeWidth={1} />
          <circle cx={px(x)} cy={py(v.truth(x))} r={5} fill={TRUTH_COLOR} />
          <circle cx={px(x)} cy={py(v.approx(x))} r={4.5} fill={APPROX_COLOR} stroke="#fff" strokeWidth={1.5} />
        </g>
      )}
    </svg>
  )
}
