// Lv1（展開）の B5〜B7 の問題生成

import { distinctCoefs, linOpt, pick, twoChoice, type Option, type Question, type Rng, type SmallVar } from './bank'
import { div, eq, frac, fracTex, linTex, mul, neg, val, type Frac } from './frac'

// ---------- B5: e^x ≒ 1+x、log(1+x) ≒ x ----------

const VARS5: SmallVar[] = [
  { num: 'x', den: '', cond: '|x| \\ll 1' },
  { num: 't', den: '\\tau', cond: 't \\ll \\tau' },
  { num: '\\delta', den: '', cond: '|\\delta| \\ll 1' },
]

export function genB5(rng: Rng): Question {
  const v = pick(rng, VARS5)
  const a = pick(rng, [frac(1), frac(-1), frac(2), frac(-2), frac(1, 2), frac(-1, 2)])
  const av = val(a)
  const X = linTex('', a, v.num, v.den)
  const isOne = eq(a, frac(1))
  const bare = (c: Frac): Option => ({ tex: linTex('', c, v.num, v.den), f: (t) => val(c) * t })
  if (rng() < 0.6) {
    const correct = linOpt(a, v)
    const wrongs: Option[] = [
      linOpt(neg(a), v),
      bare(a), // 1 を忘れる
      ...(isOne || eq(a, frac(-1)) ? [] : [linOpt(frac(Math.sign(a.p)), v)]), // 係数を忘れる
    ]
    return twoChoice(
      rng,
      {
        id: `B5:exp:${a.p}/${a.q}:${v.num}`,
        basic: 'B5',
        prompt: `e^{${X}}`,
        cond: v.cond,
        truth: (t) => Math.exp(av * t),
        reason: `$e^X \\fallingdotseq 1 + X$ で、$X = ${X}$。`,
      },
      correct,
      wrongs,
    )
  }
  const inner = linTex('1', a, v.num, v.den)
  const correct = bare(a)
  const wrongs: Option[] = [linOpt(a, v), bare(neg(a))]
  return twoChoice(
    rng,
    {
      id: `B5:log:${a.p}/${a.q}:${v.num}`,
      basic: 'B5',
      prompt: `\\log\\left(${inner}\\right)`,
      cond: v.cond,
      truth: (t) => Math.log(1 + av * t),
      reason: `$\\log(1+X) \\fallingdotseq X$ で、$X = ${X}$。$e^X \\fallingdotseq 1+X$ と取り違えないように。`,
    },
    correct,
    wrongs,
  )
}

// ---------- B6: 差の近似 ----------

export function genB6(rng: Rng): Question {
  const L = 1.7 // 数値テスト用。1 にすると L と L² の取り違えを区別できない
  const kind = pick(rng, ['pair', 'pair', 'half', 'single'] as const)

  if (kind === 'single') {
    const minus = rng() < 0.4
    const sg = minus ? '-' : '+'
    const s = minus ? -1 : 1
    const y = pick(rng, ['y', 'r', 'x'])
    const mk = (tex: string, f: (yy: number) => number): Option => ({ tex, f: (t) => f(t * L) })
    const correct = mk(`L ${sg} \\frac{${y}^2}{2L}`, (yy) => L + (s * yy * yy) / (2 * L))
    const wrongs = [
      mk(`L ${sg} \\frac{${y}^2}{L}`, (yy) => L + (s * yy * yy) / L),
      mk(`L ${sg} \\frac{${y}}{2}`, (yy) => L + (s * yy) / 2),
      mk(`L ${sg} \\frac{${y}^2}{2L^2}`, (yy) => L + (s * yy * yy) / (2 * L * L)),
    ]
    return twoChoice(
      rng,
      {
        id: `B6:single:${sg}:${y}`,
        basic: 'B6',
        prompt: `\\sqrt{L^2 ${sg} ${y}^2}`,
        cond: `|${y}| \\ll L`,
        truth: (t) => Math.sqrt(L * L + s * (t * L) ** 2),
        reason: `$\\sqrt{L^2 ${sg} ${y}^2} = L\\left(1 ${sg} \\frac{${y}^2}{L^2}\\right)^{\\frac{1}{2}} \\fallingdotseq L\\left(1 ${sg} \\frac{${y}^2}{2L^2}\\right)$。$L$ をかけ戻して $${correct.tex}$。`,
      },
      correct,
      wrongs,
    )
  }

  // 2つの距離の差
  const half = kind === 'half'
  const a = half ? '\\frac{d}{2}' : 'a'
  const flip = rng() < 0.3 // 引く順番が逆
  const s = flip ? -1 : 1
  const neg_ = flip ? '-' : ''
  const plus = `\\sqrt{L^2+\\left(x+${a}\\right)^2}`
  const minus = `\\sqrt{L^2+\\left(x-${a}\\right)^2}`
  const xv = (t: number) => t * L
  const av = (t: number) => 0.4 * t * L // a（half のときは d/2）
  const truth = (t: number) =>
    s * (Math.sqrt(L * L + (xv(t) + av(t)) ** 2) - Math.sqrt(L * L + (xv(t) - av(t)) ** 2))
  const mk = (tex: string, k: number, Lpow = 1): Option => ({
    tex: tex === '0' ? '0' : `${neg_}${tex}`,
    f: (t) => (tex === '0' ? 0 : (s * k * av(t) * xv(t)) / L ** Lpow),
  })
  // 正解は 2ax/L（d/2 のときは dx/L）。k は a·x/L にかかる係数
  const correct = half ? mk('\\frac{dx}{L}', 2) : mk('\\frac{2ax}{L}', 2)
  const wrongs = half
    ? [mk('\\frac{2dx}{L}', 4), mk('\\frac{dx}{2L}', 1), mk('\\frac{dx}{L^2}', 2, 2), mk('0', 0)]
    : [mk('\\frac{4ax}{L}', 4), mk('\\frac{ax}{L}', 1), mk('\\frac{2ax}{L^2}', 2, 2), mk('0', 0)]
  return twoChoice(
    rng,
    {
      id: `B6:${kind}:${flip ? 'r' : 'f'}`,
      basic: 'B6',
      prompt: flip ? `${minus} - ${plus}` : `${plus} - ${minus}`,
      cond: half ? '|x|, d \\ll L' : '|x|, |a| \\ll L',
      truth,
      reason: `それぞれ $\\sqrt{L^2+y^2} \\fallingdotseq L + \\frac{y^2}{2L}$。差をとると $L$ が消え、$\\frac{(x+${a})^2 - (x-${a})^2}{2L} = ${half ? '\\frac{dx}{L}' : '\\frac{2ax}{L}'}$ が残る${flip ? '（引く順番が逆なので負）' : ''}。`,
    },
    correct,
    wrongs,
  )
}

// ---------- B7: 相対変化 ----------

/** 係数 n と相対変化 ΔX/X の積の TeX */
function relTerm(n: Frac, X: string, first: boolean): string {
  const r = `\\frac{\\Delta ${X}}{${X}}`
  const sign = n.p < 0 ? '-' : first ? '' : '+'
  const abs = frac(Math.abs(n.p), n.q)
  const coef = eq(abs, frac(1)) ? '' : fracTex(abs)
  return `${sign}${first ? '' : ' '}${coef}${r}`.replace(/^ /, '')
}

/** X^n の TeX（分母に来るものは除く） */
function powTex(X: string, n: Frac): string {
  const k = `${Math.abs(n.p)}/${n.q}`
  if (k === '1/1') return X
  if (k === '1/2') return `\\sqrt{${X}}`
  if (n.q === 1) return `${X}^{${Math.abs(n.p)}}`
  return `${X}^{${fracTex(frac(Math.abs(n.p), n.q))}}`
}

type Law = { tex: string; Y: string; xs: [string, Frac][] }

/** 物理の法則（1つの量が変わる） */
const LAWS1: Law[] = [
  { tex: 'T = 2\\pi\\sqrt{\\frac{L}{g}}', Y: 'T', xs: [['L', frac(1, 2)]] },
  { tex: 'F = \\frac{kq_1q_2}{r^2}', Y: 'F', xs: [['r', frac(-2)]] },
  { tex: 'K = \\frac{1}{2}mv^2', Y: 'K', xs: [['v', frac(2)]] },
  { tex: 'T = kr^{\\frac{3}{2}}', Y: 'T', xs: [['r', frac(3, 2)]] },
  { tex: 'V = \\frac{kQ}{r}', Y: 'V', xs: [['r', frac(-1)]] },
  { tex: 'V = \\frac{4}{3}\\pi r^3', Y: 'V', xs: [['r', frac(3)]] },
]

/** 物理の法則（2つの量が変わる） */
const LAWS2: Law[] = [
  { tex: 'P = \\frac{V^2}{R}', Y: 'P', xs: [['V', frac(2)], ['R', frac(-1)]] },
  { tex: 'F = \\frac{mv^2}{r}', Y: 'F', xs: [['v', frac(2)], ['r', frac(-1)]] },
  { tex: 'K = \\frac{1}{2}mv^2', Y: 'K', xs: [['m', frac(1)], ['v', frac(2)]] },
  { tex: 'V = \\pi r^2h', Y: 'V', xs: [['r', frac(2)], ['h', frac(1)]] },
  { tex: 'v = \\sqrt{\\frac{S}{\\rho}}', Y: 'v', xs: [['S', frac(1, 2)], ['\\rho', frac(-1, 2)]] },
]

export function genB7(rng: Rng): Question {
  const two = rng() < 0.4
  if (!two) {
    // 一般形 y = kx^n か、物理の法則
    let law: Law
    if (rng() < 0.4) {
      const n = pick(rng, [frac(2), frac(3), frac(-1), frac(-2), frac(1, 2), frac(-1, 2)])
      const top = n.p > 0 ? powTex('x', n) : ''
      const bottom = n.p < 0 ? powTex('x', n) : ''
      law = { tex: bottom ? `y = \\frac{k}{${bottom}}` : `y = k${top}`, Y: 'y', xs: [['x', n]] }
    } else {
      law = pick(rng, LAWS1)
    }
    const [X, n] = law.xs[0]
    const nv = val(n)
    const opt = (c: Frac): Option => ({ tex: relTerm(c, X, true), f: (t) => val(c) * t })
    const correct = opt(n)
    const wrongs = distinctCoefs(n, [div(frac(1), n), neg(n), n.q !== 1 ? frac(n.p) : mul(n, n)]).map(opt)
    return twoChoice(
      rng,
      {
        id: `B7:1:${law.tex}`,
        basic: 'B7',
        ask: `$${X}$ がわずかに変わったとき、$\\frac{\\Delta ${law.Y}}{${law.Y}}$ として正しいのはどちら？`,
        prompt: `${law.tex}`,
        rel: '',
        cond: `|\\Delta ${X}| \\ll ${X}`,
        truth: (t) => Math.pow(1 + t, nv) - 1,
        reason: `$${law.Y}$ は $${X}$ の $${fracTex(n)}$ 乗に比例するので、$\\frac{\\Delta ${law.Y}}{${law.Y}} \\fallingdotseq ${correct.tex}$。`,
      },
      correct,
      wrongs,
    )
  }
  const law = pick(rng, LAWS2)
  const [[A, m], [B, n]] = law.xs
  const k = 0.6 // テスト用：ΔB/B = 0.6t
  const opt = (c1: Frac, c2: Frac): Option => ({
    tex: `${relTerm(c1, A, true)} ${relTerm(c2, B, false)}`,
    f: (t) => val(c1) * t + val(c2) * k * t,
  })
  const correct = opt(m, n)
  const one = (c: Frac) => frac(Math.sign(c.p))
  const cands: [Frac, Frac][] = [
    [one(m), one(n)], // 指数を忘れる
    [m, neg(n)], // 符号の取り違え
    [n, m], // 指数を入れかえる
  ]
  const wrongs = cands.filter(([a, b]) => !(eq(a, m) && eq(b, n))).map(([a, b]) => opt(a, b))
  return twoChoice(
    rng,
    {
      id: `B7:2:${law.tex}`,
      basic: 'B7',
      ask: `$${A}$ と $${B}$ がわずかに変わったとき、$\\frac{\\Delta ${law.Y}}{${law.Y}}$ として正しいのはどちら？`,
      prompt: law.tex,
      rel: '',
      cond: `|\\Delta ${A}| \\ll ${A},\\ |\\Delta ${B}| \\ll ${B}`,
      truth: (t) => Math.pow(1 + t, val(m)) * Math.pow(1 + k * t, val(n)) - 1,
      reason: `$${law.Y}$ は $${A}^{${fracTex(m)}}${B}^{${fracTex(n)}}$ に比例する。相対変化は指数をかけて足し合わせる（積の近似）。`,
    },
    correct,
    wrongs,
  )
}
