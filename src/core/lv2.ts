// Lv2（括り出し）の問題生成。
// 正解は、大きい量で括って「1 + 小さい量」の形にしたもの（もとの式と値が等しい）。
// 誤答は、小さい量で括って近似に使えない形（値は等しい）か、括り出しで値が変わってしまった形。

import { pick, twoChoice, type Option, type Question, type Rng } from './bank'

/** 大きい量と小さい量の文字の組 */
const PAIRS: [string, string][] = [
  ['L', 'd'],
  ['R', 'h'],
  ['R', 'r'],
  ['L', 'x'],
  ['r', 'a'],
]

/** 数値テスト用：大きい量 = 2、小さい量 = 2t（小さい量/大きい量 = t） */
const BIG = 2

const ASK = '近似に使える形に括り出したのはどちら？'
const WHY_SMALL = (B: string, s: string) =>
  `小さい量 $${s}$ で括ると、かっこの中に大きい量 $\\frac{${B}}{${s}}$ が残り、近似が使えない。`
const WHY_ALG = '括り出すときに式の値が変わってしまっている。外に出した文字の次数を確かめよう。'

const sm = (tex: string, f: Option['f'], B: string, s: string): Option => ({ tex, f, small: true, why: WHY_SMALL(B, s) })
const bad = (tex: string, f: Option['f']): Option => ({ tex, f, why: WHY_ALG })

export function genLv2(rng: Rng): Question {
  const [B, s] = pick(rng, PAIRS)
  const fr = `\\frac{${s}}{${B}}`
  const fr2 = `\\frac{${s}^2}{${B}^2}`
  const inv = `\\frac{${B}}{${s}}`
  const S = (t: number) => BIG * t
  const kind = pick(rng, ['sqrtPlus', 'sqrtMinus', 'inv', 'inv', 'pow', 'doppler', 'young'] as const)
  const base = { kind: 'factor' as const, ask: ASK, rel: '=', cond: `${s} \\ll ${B}` }

  switch (kind) {
    case 'sqrtPlus':
    case 'sqrtMinus': {
      const sg = kind === 'sqrtPlus' ? '+' : '-'
      const k = kind === 'sqrtPlus' ? 1 : -1
      const truth = (t: number) => Math.sqrt(BIG * BIG + k * S(t) ** 2)
      const correct: Option = { tex: `${B}\\sqrt{1 ${sg} ${fr2}}`, f: truth }
      const wrongs: Option[] = [
        bad(`${B}\\sqrt{1 ${sg} ${fr}}`, (t) => BIG * Math.sqrt(1 + (k * S(t)) / BIG)),
        bad(`${B}\\left(1 ${sg} ${fr2}\\right)`, (t) => BIG * (1 + (k * S(t) ** 2) / BIG ** 2)),
        ...(k > 0
          ? [sm(`${s}\\sqrt{1 + \\frac{${B}^2}{${s}^2}}`, (t) => S(t) * Math.sqrt(1 + BIG ** 2 / S(t) ** 2), B, s)]
          : [bad(`${B}\\sqrt{1 + ${fr2}}`, (t) => BIG * Math.sqrt(1 + S(t) ** 2 / BIG ** 2))]),
      ]
      return twoChoice(
        rng,
        {
          ...base,
          id: `L2:${kind}:${B}${s}`,
          basic: 'B1',
          prompt: `\\sqrt{${B}^2 ${sg} ${s}^2}`,
          truth,
          reason: `$\\sqrt{\\ }$ の中を $${B}^2$ で括ると、外に $${B}$ が出て、中は $1 ${sg} ${fr2}$。このあと $n = \\frac{1}{2}$ の累乗の近似が使える。`,
        },
        correct,
        wrongs,
      )
    }
    case 'inv': {
      const n = pick(rng, [1, 2, 3])
      const pw = n === 1 ? B : `${B}^{${n}}`
      const den = n === 1 ? `${B} + ${s}` : `(${B} + ${s})^{${n}}`
      const truth = (t: number) => 1 / (BIG + S(t)) ** n
      const correct: Option = { tex: `\\frac{1}{${pw}}\\left(1 + ${fr}\\right)^{-${n}}`, f: truth }
      const wrongs: Option[] = [
        sm(`\\frac{1}{${n === 1 ? s : `${s}^{${n}}`}}\\left(1 + ${inv}\\right)^{-${n}}`, (t) => (1 / S(t) ** n) * (1 + BIG / S(t)) ** -n, B, s),
        bad(`\\frac{1}{${pw}}\\left(1 + ${fr}\\right)${n === 1 ? '' : `^{${n}}`}`, (t) => (1 / BIG ** n) * (1 + S(t) / BIG) ** n),
        ...(n > 1 ? [bad(`\\frac{1}{${B}}\\left(1 + ${fr}\\right)^{-${n}}`, (t) => (1 / BIG) * (1 + S(t) / BIG) ** -n)] : []),
      ]
      return twoChoice(
        rng,
        {
          ...base,
          id: `L2:inv:${n}:${B}${s}`,
          basic: 'B1',
          prompt: `\\frac{1}{${den}}`,
          truth,
          reason: `$${B} + ${s} = ${B}\\left(1 + ${fr}\\right)$ なので、$\\frac{1}{${den}} = \\frac{1}{${pw}}\\left(1 + ${fr}\\right)^{-${n}}$。`,
        },
        correct,
        wrongs,
      )
    }
    case 'pow': {
      const half = rng() < 0.5
      const truth = (t: number) => (half ? Math.sqrt(BIG + S(t)) : (BIG + S(t)) ** 3)
      const correct: Option = half
        ? { tex: `\\sqrt{${B}}\\left(1 + ${fr}\\right)^{\\frac{1}{2}}`, f: truth }
        : { tex: `${B}^3\\left(1 + ${fr}\\right)^{3}`, f: truth }
      const wrongs: Option[] = half
        ? [
            bad(`${B}\\left(1 + ${fr}\\right)^{\\frac{1}{2}}`, (t) => BIG * Math.sqrt(1 + S(t) / BIG)),
            sm(`\\sqrt{${s}}\\left(1 + ${inv}\\right)^{\\frac{1}{2}}`, (t) => Math.sqrt(S(t)) * Math.sqrt(1 + BIG / S(t)), B, s),
          ]
        : [
            bad(`${B}\\left(1 + ${fr}\\right)^{3}`, (t) => BIG * (1 + S(t) / BIG) ** 3),
            sm(`${s}^3\\left(1 + ${inv}\\right)^{3}`, (t) => S(t) ** 3 * (1 + BIG / S(t)) ** 3, B, s),
          ]
      return twoChoice(
        rng,
        {
          ...base,
          id: `L2:pow:${half ? 'h' : '3'}:${B}${s}`,
          basic: 'B1',
          prompt: half ? `\\sqrt{${B} + ${s}}` : `(${B} + ${s})^3`,
          truth,
          reason: `$${B} + ${s} = ${B}\\left(1 + ${fr}\\right)$ として、$${B}$ にも${half ? ' $\\frac{1}{2}$ 乗' : ' 3乗'}をつけて外に出す。`,
        },
        correct,
        wrongs,
      )
    }
    case 'doppler': {
      // (V+u)/(V-v)：u, v ≪ V
      const U = (t: number) => BIG * t
      const W = (t: number) => 0.6 * BIG * t
      const truth = (t: number) => (BIG + U(t)) / (BIG - W(t))
      const correct: Option = { tex: '\\left(1 + \\frac{u}{V}\\right)\\left(1 - \\frac{v}{V}\\right)^{-1}', f: truth }
      const wrongs: Option[] = [
        bad('\\left(1 + \\frac{u}{V}\\right)\\left(1 + \\frac{v}{V}\\right)^{-1}', (t) => (1 + U(t) / BIG) / (1 + W(t) / BIG)),
        bad('\\left(1 + \\frac{u}{V}\\right)\\left(1 - \\frac{v}{V}\\right)', (t) => (1 + U(t) / BIG) * (1 - W(t) / BIG)),
      ]
      return twoChoice(
        rng,
        {
          ...base,
          id: 'L2:doppler',
          basic: 'B4',
          prompt: '\\frac{V + u}{V - v}',
          cond: 'u, v \\ll V',
          truth,
          reason: '分子・分母をそれぞれ $V$ で割る。分母は $\\left(1 - \\frac{v}{V}\\right)^{-1}$ として分子にかける。',
        },
        correct,
        wrongs,
      )
    }
    case 'young': {
      const X = (t: number) => BIG * t
      const A = (t: number) => 0.4 * BIG * t
      const y = (t: number) => X(t) + A(t)
      const truth = (t: number) => Math.sqrt(BIG * BIG + y(t) ** 2)
      const correct: Option = { tex: 'L\\sqrt{1 + \\frac{(x+a)^2}{L^2}}', f: truth }
      const wrongs: Option[] = [
        bad('L\\sqrt{1 + \\frac{x+a}{L}}', (t) => BIG * Math.sqrt(1 + y(t) / BIG)),
        sm('(x+a)\\sqrt{1 + \\frac{L^2}{(x+a)^2}}', (t) => y(t) * Math.sqrt(1 + BIG ** 2 / y(t) ** 2), 'L', 'x+a'),
      ]
      return twoChoice(
        rng,
        {
          ...base,
          id: 'L2:young',
          basic: 'B6',
          prompt: '\\sqrt{L^2 + (x+a)^2}',
          cond: '|x|, |a| \\ll L',
          truth,
          reason: '$\\sqrt{\\ }$ の中を $L^2$ で括る。外に $L$ が出て、中は $1 + \\frac{(x+a)^2}{L^2}$。',
        },
        correct,
        wrongs,
      )
    }
  }
}
