// タイムアタックの問題の型と共通の道具、Lv1（展開）の B1〜B4 の問題生成。
// 正しい選択肢と、典型的な誤りから作った誤答選択肢の2択。
// 各選択肢は数値の関数も持ち、テストで正誤を数値で確かめる。

import { add, div, eq, frac, fracTex, isZero, linTex, mul, neg, sub, termAbs, val, type Frac } from './frac'
import type { BasicId } from '../data/basics'

export type Rng = () => number

export type Option = {
  /** 選択肢の TeX */
  tex: string
  /** 数式ではなく文章で示す選択肢（Lv3 の「1次」など）。あれば tex より優先 */
  text?: string
  /** 小さい量 t（x, θ, h/R など）の値に対する、この選択肢の値 */
  f: (t: number) => number
  /** 誤答のとき、なぜ誤りかの一言（$...$ で数式） */
  why?: string
  /**
   * Lv2 の誤答の種類。inner：かっこ（ルート）の中の誤り、outer：外に出した量の誤り、
   * small：小さい量で括った形（式の値は等しいが近似に使えない）
   */
  cat?: 'inner' | 'outer' | 'small'
}

/** 問題の種類。approx：近似した結果、factor：括り出し（Lv2）、order：残る項の次数（Lv3） */
export type Kind = 'approx' | 'factor' | 'order'

export type Question = {
  /** 同じ問題のくり返しを避けるための ID */
  id: string
  kind: Kind
  /** 解説カードへのリンク先 */
  basic: BasicId
  /** 問いかけの文（$...$ で数式） */
  ask: string
  /** 問いの式と選択肢をつなぐ記号（≒ か =）。空なら式だけ示す */
  rel: string
  /** order のとき、最初に残る項の次数 */
  order?: number
  /** 近似する式の TeX（≒ の左側） */
  prompt: string
  /** 小さい量の説明（例: |x| ≪ 1）。TeX */
  cond: string
  /** 左右の選択肢。options[answer] が正解 */
  options: [Option, Option]
  answer: 0 | 1
  /** 真の値（小さい量 t の関数） */
  truth: (t: number) => number
  /** 解説（$...$ で数式をはさむ） */
  reason: string
}

// ---------- 道具 ----------

export const pick = <T,>(rng: Rng, xs: readonly T[]): T => xs[Math.floor(rng() * xs.length)]

/** 小さい量の文字。分母があるものは「分子/分母」で小さい量になる */
export type SmallVar = { num: string; den: string; cond: string }
export const VARS: SmallVar[] = [
  { num: 'x', den: '', cond: '|x| \\ll 1' },
  { num: 'h', den: 'R', cond: 'h \\ll R' },
  { num: 'v', den: 'V', cond: 'v \\ll V' },
  { num: 'd', den: 'L', cond: 'd \\ll L' },
  { num: '\\delta', den: '', cond: '|\\delta| \\ll 1' },
]

/** 1 + c×(小さい量) の選択肢 */
export function linOpt(c: Frac, v: SmallVar): Option {
  const k = val(c)
  return { tex: linTex('1', c, v.num, v.den), f: (t) => 1 + k * t }
}

type Base = Omit<Question, 'options' | 'answer' | 'kind' | 'ask' | 'rel'> & Partial<Pick<Question, 'kind' | 'ask' | 'rel'>>

/** 正解と誤答から2択を組み立てる。左右はランダム */
export function twoChoice(rng: Rng, base: Base, correct: Option, wrongs: Option[]): Question {
  const key = (o: Option) => o.text ?? o.tex
  const cands = wrongs.filter((w) => key(w) !== key(correct))
  if (cands.length === 0) throw new Error(`誤答がない: ${base.id}`)
  const wrong = pick(rng, cands)
  const full = { kind: 'approx' as Kind, ask: '近似式として正しいのはどちら？', rel: '\\fallingdotseq', ...base }
  return rng() < 0.5 ? { ...full, options: [correct, wrong], answer: 0 } : { ...full, options: [wrong, correct], answer: 1 }
}

/** 同じ係数の誤答を除く */
export function distinctCoefs(correct: Frac, cs: (Frac | null)[]): Frac[] {
  const out: Frac[] = []
  for (const c of cs) {
    if (!c || eq(c, correct) || isZero(c)) continue
    if (out.some((o) => eq(o, c))) continue
    out.push(c)
  }
  return out
}

// ---------- B1: (1+x)^n ≒ 1 + nx ----------

const EXPONENTS: Frac[] = [
  frac(2), frac(3), frac(-1), frac(-2), frac(-3),
  frac(1, 2), frac(-1, 2), frac(1, 3), frac(3, 2), frac(-3, 2),
]

/** (内側)^n を、教科書でよく見る形で書く */
function powTex(inner: string, n: Frac): string {
  const k = `${n.p}/${n.q}`
  switch (k) {
    case '-1/1':
      return `\\frac{1}{${inner}}`
    case '-2/1':
    case '-3/1':
      return `\\frac{1}{\\left(${inner}\\right)^{${-n.p}}}`
    case '1/2':
      return `\\sqrt{${inner}}`
    case '-1/2':
      return `\\frac{1}{\\sqrt{${inner}}}`
    case '1/3':
      return `\\sqrt[3]{${inner}}`
    default:
      return `\\left(${inner}\\right)^{${fracTex(n)}}`
  }
}

export function genB1(rng: Rng): Question {
  const n = pick(rng, EXPONENTS)
  const a = frac(pick(rng, [1, 1, -1, -1, 2, -2]))
  const v = pick(rng, VARS)
  const inner = linTex('1', a, v.num, v.den)
  const c = mul(n, a)
  const nv = val(n)
  const av = val(a)
  const wrongs = distinctCoefs(c, [
    neg(c), // 符号の取り違え
    a, // n のかけ忘れ
    Math.abs(a.p) !== 1 ? n : null, // 小さい量の係数のかけ忘れ
    n.q !== 1 ? div(a, n) : null, // n で割ってしまう（√ で 2 をかける など）
    n.p < 0 ? mul(frac(Math.abs(n.p), n.q), a) : null, // 負の指数の符号を落とす
  ]).map((w) => linOpt(w, v))
  const correct = linOpt(c, v)
  return twoChoice(
    rng,
    {
      id: `B1:${n.p}/${n.q}:${a.p}:${v.num}`,
      basic: 'B1',
      prompt: powTex(inner, n),
      cond: v.cond,
      truth: (t) => Math.pow(1 + av * t, nv),
      reason:
        `$(1+X)^n \\fallingdotseq 1+nX$ で、$n = ${fracTex(n)}$、小さい量 $X = ${linTex('', a, v.num, v.den)}$。` +
        `$nX$ を計算して $${correct.tex}$。`,
    },
    correct,
    wrongs,
  )
}

// ---------- B2: sinθ ≒ θ, tanθ ≒ θ ----------

const ANGLE_COEF: Frac[] = [frac(1), frac(2), frac(3), frac(1, 2), frac(1, 3)]

/** 角 aθ の TeX（\sin のあとに置く） */
export const angleTex = (a: Frac) => termAbs(a, '\\theta')

function thetaOpt(c: Frac): Option {
  const k = val(c)
  return { tex: linTex('', c, '\\theta'), f: (t) => k * t }
}

export function genB2(rng: Rng): Question {
  const fn = pick(rng, ['sin', 'tan'] as const)
  const a = pick(rng, ANGLE_COEF)
  const av = val(a)
  const F = fn === 'sin' ? Math.sin : Math.tan
  const ang = angleTex(a)
  const isOne = eq(a, frac(1))
  if (rng() < 0.3) {
    // sin(aθ)/θ ≒ a
    const correct: Option = { tex: fracTex(a), f: () => av }
    const wrongs: Option[] = [
      { tex: '0', f: () => 0 },
      ...(isOne ? [] : [{ tex: '1', f: () => 1 }]),
    ]
    return twoChoice(
      rng,
      {
        id: `B2r:${fn}:${a.p}/${a.q}`,
        basic: 'B2',
        prompt: `\\frac{\\${fn} ${ang}}{\\theta}`,
        cond: '|\\theta| \\ll 1',
        truth: (t) => F(av * t) / t,
        reason: `$\\${fn} ${ang} \\fallingdotseq ${ang}$ なので、$\\frac{${ang}}{\\theta} = ${fracTex(a)}$。$\\theta$ が約分されて残らないことに注意。`,
      },
      correct,
      wrongs,
    )
  }
  const correct = thetaOpt(a)
  const a2half = mul(mul(a, a), frac(1, 2))
  const wrongs: Option[] = [
    // cos と取り違える
    { tex: linTex('1', neg(a2half), '\\theta^2'), f: (t) => 1 - val(a2half) * t * t },
    ...(isOne ? [] : [thetaOpt(frac(1)), thetaOpt(div(frac(1), a))]),
  ]
  return twoChoice(
    rng,
    {
      id: `B2:${fn}:${a.p}/${a.q}`,
      basic: 'B2',
      prompt: `\\${fn} ${ang}`,
      cond: '|\\theta| \\ll 1',
      truth: (t) => F(av * t),
      reason: `角 $${ang}$ が小さいので、$\\${fn} ${ang} \\fallingdotseq ${ang}$（角はラジアン）。`,
    },
    correct,
    wrongs,
  )
}

// ---------- B3: cosθ ≒ 1 − θ²/2 ----------

export function genB3(rng: Rng): Question {
  const a = pick(rng, [frac(1), frac(2), frac(3), frac(1, 2)])
  const av = val(a)
  const ang = angleTex(a)
  const isOne = eq(a, frac(1))
  const c = mul(mul(a, a), frac(1, 2)) // a²/2
  const sq = (k: Frac): Option => ({ tex: linTex('', k, '\\theta^2'), f: (t) => val(k) * t * t })
  const oneMinus = (k: Frac): Option => ({ tex: linTex('1', neg(k), '\\theta^2'), f: (t) => 1 - val(k) * t * t })
  const half = frac(1, 2)
  const wrongCoefs = distinctCoefs(c, [
    isOne ? null : mul(a, half), // a の2乗を忘れる
    mul(a, a), // 1/2 を忘れる
  ])
  const argSq = isOne ? '\\theta^2' : `\\left(${ang}\\right)^2`
  if (rng() < 0.5) {
    const correct = oneMinus(c)
    const wrongs = [...wrongCoefs.map(oneMinus), { tex: linTex('1', c, '\\theta^2'), f: (t: number) => 1 + val(c) * t * t }]
    return twoChoice(
      rng,
      {
        id: `B3:cos:${a.p}/${a.q}`,
        basic: 'B3',
        prompt: `\\cos ${ang}`,
        cond: '|\\theta| \\ll 1',
        truth: (t) => Math.cos(av * t),
        reason: `$\\cos\\theta \\fallingdotseq 1 - \\frac{\\theta^2}{2}$ の角を $${ang}$ にして、$1 - \\frac{${argSq}}{2} = ${correct.tex}$。`,
      },
      correct,
      wrongs,
    )
  }
  const correct = sq(c)
  const wrongs: Option[] = [...wrongCoefs.map(sq), { tex: ang, f: (t) => av * t }]
  return twoChoice(
    rng,
    {
      id: `B3:1-cos:${a.p}/${a.q}`,
      basic: 'B3',
      prompt: `1 - \\cos ${ang}`,
      cond: '|\\theta| \\ll 1',
      truth: (t) => 1 - Math.cos(av * t),
      reason: `$\\cos ${ang} \\fallingdotseq 1 - \\frac{${argSq}}{2}$ なので、$1 - \\cos ${ang} \\fallingdotseq ${correct.tex}$。1次の項はないので、2次の項が答えになる。`,
    },
    correct,
    wrongs,
  )
}

// ---------- B4: (1+a)(1+b) ≒ 1 + a + b ----------

const SMALL_INT = [1, -1, 2, -2, 3, -3]

export function genB4(rng: Rng): Question {
  const kind = pick(rng, ['prod', 'ratio', 'prod2', 'ratio2'] as const)

  if (kind === 'prod2' || kind === 'ratio2') {
    // 異なる2つの小さい量 x, y
    const s1 = pick(rng, [1, -1])
    const s2 = pick(rng, [1, -1])
    const sg = (s: number) => (s < 0 ? '-' : '+')
    const k = 0.6 // テスト用：y = 0.6t
    const lin = (c1: number, c2: number): Option => ({
      tex: `1 ${sg(c1)} x ${sg(c2)} y`,
      f: (t) => 1 + c1 * t + c2 * k * t,
    })
    const left = `1 ${sg(s1)} x`
    const right = `1 ${sg(s2)} y`
    if (kind === 'prod2') {
      const correct = lin(s1, s2)
      const wrongs: Option[] = [
        lin(s1, -s2),
        { tex: `1 ${sg(s1 * s2)} xy`, f: (t) => 1 + s1 * s2 * t * k * t },
      ]
      return twoChoice(
        rng,
        {
          id: `B4:prod2:${s1}:${s2}`,
          basic: 'B4',
          prompt: `(${left})(${right})`,
          cond: '|x|, |y| \\ll 1',
          truth: (t) => (1 + s1 * t) * (1 + s2 * k * t),
          reason: `展開すると $${correct.tex} ${sg(s1 * s2)} xy$。$xy$ は小さい量どうしの積なので落とす。`,
        },
        correct,
        wrongs,
      )
    }
    const correct = lin(s1, -s2)
    const wrongs: Option[] = [lin(s1, s2), { tex: left, f: (t) => 1 + s1 * t }]
    return twoChoice(
      rng,
      {
        id: `B4:ratio2:${s1}:${s2}`,
        basic: 'B4',
        prompt: `\\frac{${left}}{${right}}`,
        cond: '|x|, |y| \\ll 1',
        truth: (t) => (1 + s1 * t) / (1 + s2 * k * t),
        reason: `$\\frac{1}{${right}} \\fallingdotseq 1 ${sg(-s2)} y$ をかけて、積 $xy$ を落とすと $${correct.tex}$。`,
      },
      correct,
      wrongs,
    )
  }

  // 同じ小さい量の (1+ax)(1+bx)、(1+ax)/(1+bx)
  const v = pick(rng, VARS)
  let a = frac(pick(rng, SMALL_INT))
  let b = frac(pick(rng, SMALL_INT))
  for (let i = 0; i < 20 && (eq(a, b) || isZero(kind === 'prod' ? add(a, b) : sub(a, b))); i++) {
    a = frac(pick(rng, SMALL_INT))
    b = frac(pick(rng, SMALL_INT))
  }
  if (eq(a, b)) b = neg(b) // 念のため
  const ia = linTex('1', a, v.num, v.den)
  const ib = linTex('1', b, v.num, v.den)
  const av = val(a)
  const bv = val(b)
  if (kind === 'prod') {
    const c = add(a, b)
    const correct = linOpt(c, v)
    const wrongs = distinctCoefs(c, [mul(a, b), sub(a, b), neg(c)]).map((w) => linOpt(w, v))
    return twoChoice(
      rng,
      {
        id: `B4:prod:${a.p}:${b.p}:${v.num}`,
        basic: 'B4',
        prompt: `\\left(${ia}\\right)\\left(${ib}\\right)`,
        cond: v.cond,
        truth: (t) => (1 + av * t) * (1 + bv * t),
        reason: `小さい量どうしの積（2次）を落とすと、1次の項を足すだけ：$${fracTex(a)} + (${fracTex(b)}) = ${fracTex(c)}$。`,
      },
      correct,
      wrongs,
    )
  }
  const c = sub(a, b)
  const correct = linOpt(c, v)
  const wrongs = distinctCoefs(c, [add(a, b), div(a, b), neg(c)]).map((w) => linOpt(w, v))
  return twoChoice(
    rng,
    {
      id: `B4:ratio:${a.p}:${b.p}:${v.num}`,
      basic: 'B4',
      prompt: `\\frac{${ia}}{${ib}}`,
      cond: v.cond,
      truth: (t) => (1 + av * t) / (1 + bv * t),
      reason: `分母は $(1+X)^{-1} \\fallingdotseq 1-X$ で分子にかける。1次の係数は引き算：$${fracTex(a)} - (${fracTex(b)}) = ${fracTex(c)}$。`,
    },
    correct,
    wrongs,
  )
}

/** テスト用の乱数（再現できる） */
export function seeded(seed: number): Rng {
  let s = seed >>> 0
  return () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = s
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
