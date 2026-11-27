import { useState } from 'react'
import { Tex } from './Tex'
import { APPROX_COLOR, TRUTH_COLOR } from './Plot'

const deg = (rad: number) => (rad * 180) / Math.PI

/** 単位円で、弧 θ・sinθ・tanθ の長さを比べる（B2） */
export function UnitCircle() {
  const [th, setTh] = useState(0.6)
  const R = 190
  const ox = 30
  const oy = 220
  const P = { x: ox + R * Math.cos(th), y: oy - R * Math.sin(th) }
  const T = { x: ox + R, y: oy - R * Math.tan(th) }
  const arc = `M${ox + R},${oy} A${R},${R} 0 0 0 ${P.x.toFixed(1)},${P.y.toFixed(1)}`
  const tanColor = '#009e73'
  return (
    <figure className="rounded-xl bg-white p-3 border border-slate-200">
      <svg viewBox="0 0 260 240" className="mx-auto w-full max-w-xs" role="img" aria-label="単位円での弧、sin、tan の比較">
        <path d={`M${ox + R},${oy} A${R},${R} 0 0 0 ${ox},${oy - R}`} fill="none" stroke="#e2e8f0" strokeWidth={1.5} />
        <line x1={ox} y1={oy} x2={ox + R + 20} y2={oy} stroke="#94a3b8" />
        <line x1={ox} y1={oy} x2={T.x} y2={T.y} stroke="#94a3b8" />
        {/* tanθ */}
        <line x1={ox + R} y1={oy} x2={T.x} y2={T.y} stroke={tanColor} strokeWidth={4} />
        {/* 弧 θ */}
        <path d={arc} fill="none" stroke={APPROX_COLOR} strokeWidth={4} />
        {/* sinθ */}
        <line x1={P.x} y1={P.y} x2={P.x} y2={oy} stroke={TRUTH_COLOR} strokeWidth={4} />
        <circle cx={ox} cy={oy} r={3} fill="#0f172a" />
        <text x={ox + 26} y={oy - 6} fontSize={13} fill="#0f172a">θ</text>
        <text x={ox + 4} y={oy + 16} fontSize={11} fill="#64748b">O（半径 1）</text>
      </svg>
      <div className="mt-2 grid grid-cols-3 gap-1 text-center text-sm">
        <div style={{ color: TRUTH_COLOR }} className="font-bold">
          <Tex tex="\sin\theta" />
          <div className="font-mono tabular-nums">{Math.sin(th).toFixed(3)}</div>
        </div>
        <div style={{ color: APPROX_COLOR }} className="font-bold">
          弧 <Tex tex="\theta" />
          <div className="font-mono tabular-nums">{th.toFixed(3)}</div>
        </div>
        <div style={{ color: tanColor }} className="font-bold">
          <Tex tex="\tan\theta" />
          <div className="font-mono tabular-nums">{Math.tan(th).toFixed(3)}</div>
        </div>
      </div>
      <label className="mt-2 flex items-center gap-2 text-sm text-slate-700">
        <span className="shrink-0">
          <Tex tex="\theta" /> = {th.toFixed(2)}（{deg(th).toFixed(0)}°）
        </span>
        <input type="range" min={0.05} max={0.8} step={0.01} value={th} onChange={(e) => setTh(Number(e.target.value))} className="w-full" />
      </label>
    </figure>
  )
}

/** (1+a)(1+b) を長方形の面積で示す（B4） */
export function AreaDiagram({ a, b }: { a: number; b: number }) {
  const U = 160
  const ox = 30
  const oy = 230
  const wA = a * U
  const hB = b * U
  const ab = '#d55e00'
  const strip = '#0072b2'
  return (
    <svg viewBox="0 0 260 250" className="mx-auto w-full max-w-xs" role="img" aria-label="(1+a)(1+b) の面積の図">
      <rect x={ox} y={oy - U} width={U} height={U} fill="#e2e8f0" stroke="#64748b" />
      <rect x={ox + U} y={oy - U} width={wA} height={U} fill={strip} opacity={0.35} stroke="#64748b" />
      <rect x={ox} y={oy - U - hB} width={U} height={hB} fill={strip} opacity={0.35} stroke="#64748b" />
      <rect x={ox + U} y={oy - U - hB} width={wA} height={hB} fill={ab} opacity={0.85} stroke="#64748b" />
      <text x={ox + U / 2} y={oy - U / 2 + 5} fontSize={18} textAnchor="middle" fill="#334155">1</text>
      {wA > 14 && (
        <text x={ox + U + wA / 2} y={oy - U / 2 + 5} fontSize={15} textAnchor="middle" fill="#0f172a">a</text>
      )}
      {hB > 14 && (
        <text x={ox + U / 2} y={oy - U - hB / 2 + 5} fontSize={15} textAnchor="middle" fill="#0f172a">b</text>
      )}
      {wA > 18 && hB > 14 && (
        <text x={ox + U + wA / 2} y={oy - U - hB / 2 + 5} fontSize={12} textAnchor="middle" fill="#fff" fontWeight="bold">ab</text>
      )}
      <text x={ox + (U + wA) / 2} y={oy + 16} fontSize={12} textAnchor="middle" fill="#64748b">1 + a</text>
      <text x={ox - 6} y={oy - (U + hB) / 2} fontSize={12} textAnchor="end" fill="#64748b">1 + b</text>
    </svg>
  )
}
