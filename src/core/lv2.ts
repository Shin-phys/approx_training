// Lv2（括り出し）の問題生成。
// 正解は、大きい量で括って「1 + 小さい量」の形にしたもの（もとの式と値が等しい）。
// 誤答は3種類から均等に選ぶ。
//   inner：かっこ（ルート）の中の誤り（次数・符号・割り忘れ）
//   outer：外に出した量の誤り（ルートや累乗をつけ忘れる、出し忘れる など）
//   small：小さい量で括った形（値は等しいが、かっこの中に大きい量が残り近似に使えない）

import { pick, twoChoice, type Option, type Question, type Rng } from './bank'
import type { BasicId } from '../data/basics'

/** 大きい量と小さい量の文字の組 */
const PAIRS: [string, string][] = [
  ['L', 'd'],
  ['R', 'h'],
  ['R', 'r'],
  ['L', 'x'],
  ['r', 'a'],
]

/** 数値テスト用：大きい量 = 2、小さい量 = 2t（小さい量/大きい量 = t）。1 にすると外側の次数の誤りを区別できない */
const BIG = 2

const ASK = '近似に使える形に括り出したのはどちら？'

type Cat = NonNullable<Option['cat']>
const mk = (cat: Cat, tex: string, f: Option['f'], why: string): Option => ({ tex, f, cat, why })
const smallWhy = (B: string, s: string) =>
  `小さい量 $${s}$ で括ると、かっこの中に大きい量 $\\frac{${B}}{${s}}$ が残り、近似が使えない。`

type Spec = {
  id: string
  basic: BasicId
  prompt: string
  cond: string
  truth: (t: number) => number
  correct: string
  wrongs: Option[]
  reason: string
}

/** 誤答の種類を均等に選んでから、その種類の中で1つ選ぶ */
function build(rng: Rng, sp: Spec): Question {
  const cats = (['inner', 'outer', 'small'] as Cat[]).filter((c) => sp.wrongs.some((w) => w.cat === c))
  const cat = pick(rng, cats)
  const wrong = pick(rng, sp.wrongs.filter((w) => w.cat === cat))
  return twoChoice(
    rng,
    {
      id: sp.id,
      kind: 'factor',
      basic: sp.basic,
      ask: ASK,
      rel: '=',
      prompt: sp.prompt,
      cond: sp.cond,
      truth: sp.truth,
      reason: sp.reason,
    },
    { tex: sp.correct, f: sp.truth },
    [wrong],
  )
}

export function genLv2(rng: Rng): Question {
  const [B, s] = pick(rng, PAIRS)
  const fr = `\\frac{${s}}{${B}}`
  const fr2 = `\\frac{${s}^2}{${B}^2}`
  const inv = `\\frac{${B}}{${s}}`
  const S = (t: number) => BIG * t
  const kind = pick(rng, ['sqrtPlus', 'sqrtMinus', 'inv', 'inv', 'pow', 'doppler', 'young'] as const)
  const cond = `${s} \\ll ${B}`

  switch (kind) {
    case 'sqrtPlus':
    case 'sqrtMinus': {
      const plus = kind === 'sqrtPlus'
      const sg = plus ? '+' : '-'
      const k = plus ? 1 : -1
      const truth = (t: number) => Math.sqrt(BIG * BIG + k * S(t) ** 2)
      const wrongs: Option[] = [
        mk('inner', `${B}\\sqrt{1 ${sg} ${fr}}`, (t) => BIG * Math.sqrt(1 + (k * S(t)) / BIG),
          `ルートの中を $${B}^2$ で割るので、中は $${fr2}$（2乗のまま）。`),
        mk('outer', `${B}^2\\sqrt{1 ${sg} ${fr2}}`, (t) => BIG ** 2 * Math.sqrt(1 + (k * S(t) ** 2) / BIG ** 2),
          `$\\sqrt{${B}^2} = ${B}$。ルートの外に出すと $${B}^2$ は $${B}$ になる。`),
        mk('outer', `${B}\\left(1 ${sg} ${fr2}\\right)`, (t) => BIG * (1 + (k * S(t) ** 2) / BIG ** 2),
          `ルートが消えている。外に出るのは $${B}$ だけで、中のルートは残る。`),
        plus
          ? mk('small', `${s}\\sqrt{1 + \\frac{${B}^2}{${s}^2}}`, (t) => S(t) * Math.sqrt(1 + BIG ** 2 / S(t) ** 2), smallWhy(B, s))
          : mk('small', `${s}\\sqrt{\\frac{${B}^2}{${s}^2} - 1}`, (t) => S(t) * Math.sqrt(BIG ** 2 / S(t) ** 2 - 1), smallWhy(B, s)),
        ...(plus
          ? []
          : [mk('inner', `${B}\\sqrt{1 + ${fr2}}`, (t) => BIG * Math.sqrt(1 + S(t) ** 2 / BIG ** 2), 'ルートの中の符号が変わっている。')]),
      ]
      return build(rng, {
        id: `L2:${kind}:${B}${s}`,
        basic: 'B1',
        prompt: `\\sqrt{${B}^2 ${sg} ${s}^2}`,
        cond,
        truth,
        correct: `${B}\\sqrt{1 ${sg} ${fr2}}`,
        wrongs,
        reason: `ルートの中を $${B}^2$ で括ると、外に $\\sqrt{${B}^2} = ${B}$ が出て、中は $1 ${sg} ${fr2}$。このあと $n = \\frac{1}{2}$ の累乗の近似が使える。`,
      })
    }
    case 'inv': {
      const n = pick(rng, [1, 2, 3])
      const pw = n === 1 ? B : `${B}^{${n}}`
      const den = n === 1 ? `${B} + ${s}` : `(${B} + ${s})^{${n}}`
      const truth = (t: number) => 1 / (BIG + S(t)) ** n
      const tail = `\\left(1 + ${fr}\\right)^{-${n}}`
      const wrongs: Option[] = [
        mk('inner', `\\frac{1}{${pw}}\\left(1 + ${fr}\\right)${n === 1 ? '' : `^{${n}}`}`, (t) => (1 / BIG ** n) * (1 + S(t) / BIG) ** n,
          `かっこは分母にあるので、分子に上げると指数は $-${n}$ になる。`),
        mk('outer', `${pw}${tail}`, (t) => BIG ** n * (1 + S(t) / BIG) ** -n,
          `$${B}$ は分母から出るので、外に出るのは $\\frac{1}{${pw}}$。`),
        n === 1
          ? mk('outer', tail, (t) => (1 + S(t) / BIG) ** -1, `外に出した $\\frac{1}{${B}}$ を忘れている。`)
          : mk('outer', `\\frac{1}{${B}}${tail}`, (t) => (1 / BIG) * (1 + S(t) / BIG) ** -n,
              `かっこが ${n} 乗なので、外に出る $${B}$ も ${n} 乗して $\\frac{1}{${pw}}$。`),
        mk('small', `\\frac{1}{${n === 1 ? s : `${s}^{${n}}`}}\\left(1 + ${inv}\\right)^{-${n}}`, (t) => (1 / S(t) ** n) * (1 + BIG / S(t)) ** -n,
          smallWhy(B, s)),
      ]
      return build(rng, {
        id: `L2:inv:${n}:${B}${s}`,
        basic: 'B1',
        prompt: `\\frac{1}{${den}}`,
        cond,
        truth,
        correct: `\\frac{1}{${pw}}${tail}`,
        wrongs,
        reason: `$${B} + ${s} = ${B}\\left(1 + ${fr}\\right)$ なので、$\\frac{1}{${den}} = \\frac{1}{${pw}}${tail}$。`,
      })
    }
    case 'pow': {
      const half = rng() < 0.5
      if (half) {
        const truth = (t: number) => Math.sqrt(BIG + S(t))
        return build(rng, {
          id: `L2:pow:h:${B}${s}`,
          basic: 'B1',
          prompt: `\\sqrt{${B} + ${s}}`,
          cond,
          truth,
          correct: `\\sqrt{${B}}\\left(1 + ${fr}\\right)^{\\frac{1}{2}}`,
          wrongs: [
            mk('outer', `${B}\\left(1 + ${fr}\\right)^{\\frac{1}{2}}`, (t) => BIG * Math.sqrt(1 + S(t) / BIG),
              `ルートの中の $${B}$ を外に出すと $\\sqrt{${B}}$ になる。`),
            mk('inner', `\\sqrt{${B}}\\left(1 + ${s}\\right)^{\\frac{1}{2}}`, (t) => Math.sqrt(BIG) * Math.sqrt(1 + S(t)),
              `かっこの中も $${B}$ で割って $${fr}$ にする。`),
            mk('small', `\\sqrt{${s}}\\left(1 + ${inv}\\right)^{\\frac{1}{2}}`, (t) => Math.sqrt(S(t)) * Math.sqrt(1 + BIG / S(t)), smallWhy(B, s)),
          ],
          reason: `$${B} + ${s} = ${B}\\left(1 + ${fr}\\right)$ として、$${B}$ にも $\\frac{1}{2}$ 乗をつけて外に出す。`,
        })
      }
      const truth = (t: number) => (BIG + S(t)) ** 3
      return build(rng, {
        id: `L2:pow:3:${B}${s}`,
        basic: 'B1',
        prompt: `(${B} + ${s})^3`,
        cond,
        truth,
        correct: `${B}^3\\left(1 + ${fr}\\right)^{3}`,
        wrongs: [
          mk('outer', `${B}\\left(1 + ${fr}\\right)^{3}`, (t) => BIG * (1 + S(t) / BIG) ** 3,
            `かっこが3乗なので、外に出る $${B}$ も3乗して $${B}^3$。`),
          mk('inner', `${B}^3\\left(1 + \\frac{${s}}{${B}^3}\\right)^{3}`, (t) => BIG ** 3 * (1 + S(t) / BIG ** 3) ** 3,
            `かっこの中は $${B}$ で割るだけで $${fr}$。`),
          mk('small', `${s}^3\\left(1 + ${inv}\\right)^{3}`, (t) => S(t) ** 3 * (1 + BIG / S(t)) ** 3, smallWhy(B, s)),
        ],
        reason: `$${B} + ${s} = ${B}\\left(1 + ${fr}\\right)$ として、$${B}$ も3乗して外に出す。`,
      })
    }
    case 'doppler': {
      // (V+u)/(V-v)：u, v ≪ V
      const U = (t: number) => BIG * t
      const W = (t: number) => 0.6 * BIG * t
      const truth = (t: number) => (BIG + U(t)) / (BIG - W(t))
      const body = '\\left(1 + \\frac{u}{V}\\right)\\left(1 - \\frac{v}{V}\\right)^{-1}'
      const nothing = '分子と分母の両方を $V$ で割ったので、外には何も残らない。'
      return build(rng, {
        id: 'L2:doppler',
        basic: 'B4',
        prompt: '\\frac{V + u}{V - v}',
        cond: 'u, v \\ll V',
        truth,
        correct: body,
        wrongs: [
          mk('inner', '\\left(1 + \\frac{u}{V}\\right)\\left(1 + \\frac{v}{V}\\right)^{-1}', (t) => (1 + U(t) / BIG) / (1 + W(t) / BIG),
            '分母のかっこの符号が変わっている。'),
          mk('inner', '\\left(1 + \\frac{u}{V}\\right)\\left(1 - \\frac{v}{V}\\right)', (t) => (1 + U(t) / BIG) * (1 - W(t) / BIG),
            '分母を分子に上げるときは $-1$ 乗にする。'),
          mk('outer', `\\frac{1}{V}${body}`, (t) => (1 / BIG) * truth(t), nothing),
          mk('outer', `V${body}`, (t) => BIG * truth(t), nothing),
        ],
        reason: '分子・分母をそれぞれ $V$ で割る（外には何も残らない）。分母は $\\left(1 - \\frac{v}{V}\\right)^{-1}$ として分子にかける。',
      })
    }
    case 'young': {
      const X = (t: number) => BIG * t
      const A = (t: number) => 0.4 * BIG * t
      const y = (t: number) => X(t) + A(t)
      const truth = (t: number) => Math.sqrt(BIG * BIG + y(t) ** 2)
      return build(rng, {
        id: 'L2:young',
        basic: 'B6',
        prompt: '\\sqrt{L^2 + (x+a)^2}',
        cond: '|x|, |a| \\ll L',
        truth,
        correct: 'L\\sqrt{1 + \\frac{(x+a)^2}{L^2}}',
        wrongs: [
          mk('inner', 'L\\sqrt{1 + \\frac{x+a}{L}}', (t) => BIG * Math.sqrt(1 + y(t) / BIG),
            'ルートの中を $L^2$ で割るので、中は $\\frac{(x+a)^2}{L^2}$（2乗のまま）。'),
          mk('outer', 'L^2\\sqrt{1 + \\frac{(x+a)^2}{L^2}}', (t) => BIG ** 2 * Math.sqrt(1 + y(t) ** 2 / BIG ** 2),
            '$\\sqrt{L^2} = L$。ルートの外に出すと $L^2$ は $L$ になる。'),
          mk('small', '(x+a)\\sqrt{1 + \\frac{L^2}{(x+a)^2}}', (t) => y(t) * Math.sqrt(1 + BIG ** 2 / y(t) ** 2), smallWhy('L', 'x+a')),
        ],
        reason: 'ルートの中を $L^2$ で括る。外に $\\sqrt{L^2} = L$ が出て、中は $1 + \\frac{(x+a)^2}{L^2}$。',
      })
    }
  }
}
