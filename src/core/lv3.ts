// Lv3（次数）の問題生成。
// 低い次数の項が打ち消し合う式で、「0 になってしまう」打ち切りの誤りを見抜く。
// result：近似した結果を選ぶ（誤答に 0 などを含む）、order：最初に残る項の次数を選ぶ。

import { pick, twoChoice, type Option, type Question, type Rng } from './bank'
import type { BasicId } from '../data/basics'

type Item = {
  id: string
  basic: BasicId
  prompt: string
  cond: string
  /** 小さい量 t に対する真の値 */
  truth: (t: number) => number
  /** 最初に残る項の次数 */
  order: number
  /** 近似した結果 */
  result: Option
  /** 誤答（0 は自動で加える） */
  wrongs: Option[]
  reason: string
}

const opt = (tex: string, f: (t: number) => number): Option => ({ tex, f })
const ZERO: Option = {
  tex: '0',
  f: () => 0,
  why: '低い次数の項だけで打ち切ると、打ち消し合って 0 になってしまう。0 にならない項まで残す。',
}

// 数値テスト用の定数（L, R, r は 1 以外にして次元の取り違えを区別する）
const R = 1.7

const ITEMS: Item[] = [
  {
    id: '1-cos',
    basic: 'B3',
    prompt: '1 - \\cos\\theta',
    cond: '|\\theta| \\ll 1',
    truth: (t) => 1 - Math.cos(t),
    order: 2,
    result: opt('\\frac{\\theta^2}{2}', (t) => (t * t) / 2),
    wrongs: [opt('\\theta^2', (t) => t * t)],
    reason: '$\\cos\\theta \\fallingdotseq 1 - \\frac{\\theta^2}{2}$。1次の項がないので、2次の項が答えになる。',
  },
  {
    id: '1-cos2',
    basic: 'B3',
    prompt: '1 - \\cos 2\\theta',
    cond: '|\\theta| \\ll 1',
    truth: (t) => 1 - Math.cos(2 * t),
    order: 2,
    result: opt('2\\theta^2', (t) => 2 * t * t),
    wrongs: [opt('\\theta^2', (t) => t * t)],
    reason: '$\\cos 2\\theta \\fallingdotseq 1 - \\frac{(2\\theta)^2}{2} = 1 - 2\\theta^2$。',
  },
  {
    id: 'cos/th2',
    basic: 'B3',
    prompt: '\\frac{1 - \\cos\\theta}{\\theta^2}',
    cond: '|\\theta| \\ll 1',
    truth: (t) => (1 - Math.cos(t)) / (t * t),
    order: 0,
    result: opt('\\frac{1}{2}', () => 0.5),
    wrongs: [opt('1', () => 1)],
    reason: '分子は $\\frac{\\theta^2}{2}$ なので、$\\theta^2$ で割ると $\\frac{1}{2}$ が残る。',
  },
  {
    id: 'sqrtpm',
    basic: 'B1',
    prompt: '\\sqrt{1+x} + \\sqrt{1-x} - 2',
    cond: '|x| \\ll 1',
    truth: (t) => Math.sqrt(1 + t) + Math.sqrt(1 - t) - 2,
    order: 2,
    result: opt('-\\frac{x^2}{4}', (t) => -(t * t) / 4),
    wrongs: [opt('-\\frac{x^2}{8}', (t) => -(t * t) / 8)],
    reason: '$\\sqrt{1 \\pm x} \\fallingdotseq 1 \\pm \\frac{x}{2} - \\frac{x^2}{8}$。1次の項は打ち消し合い、2次の項 $-\\frac{x^2}{8}$ が2つ残る。',
  },
  {
    id: 'invpm',
    basic: 'B1',
    prompt: '\\frac{1}{1+x} + \\frac{1}{1-x} - 2',
    cond: '|x| \\ll 1',
    truth: (t) => 1 / (1 + t) + 1 / (1 - t) - 2,
    order: 2,
    result: opt('2x^2', (t) => 2 * t * t),
    wrongs: [opt('x^2', (t) => t * t)],
    reason: '$\\frac{1}{1 \\pm x} \\fallingdotseq 1 \\mp x + x^2$。1次の項は打ち消し合い、$x^2$ が2つ残る。',
  },
  {
    id: 'newton',
    basic: 'B1',
    prompt: 'R - \\sqrt{R^2 - r^2}',
    cond: 'r \\ll R',
    truth: (t) => R - Math.sqrt(R * R - (t * R) ** 2),
    order: 2,
    result: opt('\\frac{r^2}{2R}', (t) => (t * R) ** 2 / (2 * R)),
    wrongs: [opt('\\frac{r^2}{R}', (t) => (t * R) ** 2 / R)],
    reason: '$\\sqrt{R^2 - r^2} \\fallingdotseq R - \\frac{r^2}{2R}$。$R$ が打ち消し合い、2次の項が残る（ニュートンリング）。',
  },
  {
    id: 'dipoleV',
    basic: 'B6',
    prompt: '\\frac{1}{r-a} - \\frac{1}{r+a}',
    cond: 'a \\ll r',
    truth: (t) => 1 / (R - t * R) - 1 / (R + t * R),
    order: 1,
    result: opt('\\frac{2a}{r^2}', (t) => (2 * t * R) / (R * R)),
    wrongs: [opt('\\frac{2a}{r}', (t) => (2 * t * R) / R)],
    reason: '$\\frac{1}{r \\mp a} \\fallingdotseq \\frac{1}{r}\\left(1 \\pm \\frac{a}{r}\\right)$。0次の $\\frac{1}{r}$ が打ち消し合い、1次の項が残る。',
  },
  {
    id: 'dipoleE',
    basic: 'B6',
    prompt: '\\frac{1}{(r-a)^2} - \\frac{1}{(r+a)^2}',
    cond: 'a \\ll r',
    truth: (t) => 1 / (R - t * R) ** 2 - 1 / (R + t * R) ** 2,
    order: 1,
    result: opt('\\frac{4a}{r^3}', (t) => (4 * t * R) / R ** 3),
    wrongs: [opt('\\frac{2a}{r^3}', (t) => (2 * t * R) / R ** 3)],
    reason: '$\\frac{1}{(r \\mp a)^2} \\fallingdotseq \\frac{1}{r^2}\\left(1 \\pm \\frac{2a}{r}\\right)$。0次が打ち消し合い、1次の項が残る。',
  },
  {
    id: 'exp2',
    basic: 'B5',
    prompt: 'e^{x} - 1 - x',
    cond: '|x| \\ll 1',
    truth: (t) => Math.exp(t) - 1 - t,
    order: 2,
    result: opt('\\frac{x^2}{2}', (t) => (t * t) / 2),
    wrongs: [opt('x^2', (t) => t * t)],
    reason: '$e^x = 1 + x + \\frac{x^2}{2} + \\cdots$。1次までが打ち消し合い、$\\frac{x^2}{2}$ が残る。',
  },
  {
    id: 'tan-sin',
    basic: 'B2',
    prompt: '\\tan\\theta - \\sin\\theta',
    cond: '|\\theta| \\ll 1',
    truth: (t) => Math.tan(t) - Math.sin(t),
    order: 3,
    result: opt('\\frac{\\theta^3}{2}', (t) => t ** 3 / 2),
    wrongs: [opt('\\frac{\\theta^3}{6}', (t) => t ** 3 / 6)],
    reason: '$\\tan\\theta - \\sin\\theta = \\tan\\theta(1 - \\cos\\theta) \\fallingdotseq \\theta \\cdot \\frac{\\theta^2}{2}$。1次も2次も残らず、3次の項が答えになる。',
  },
  {
    id: 'powdiff',
    basic: 'B1',
    prompt: '(1+x)^3 - (1-x)^3',
    cond: '|x| \\ll 1',
    truth: (t) => (1 + t) ** 3 - (1 - t) ** 3,
    order: 1,
    result: opt('6x', (t) => 6 * t),
    wrongs: [opt('3x', (t) => 3 * t)],
    reason: '$(1 \\pm x)^3 \\fallingdotseq 1 \\pm 3x$。0次が打ち消し合い、1次の項 $3x$ が2つ残る。',
  },
  {
    id: 'sqrt-1',
    basic: 'B1',
    prompt: '\\sqrt{1+x} - 1',
    cond: '|x| \\ll 1',
    truth: (t) => Math.sqrt(1 + t) - 1,
    order: 1,
    result: opt('\\frac{x}{2}', (t) => t / 2),
    wrongs: [opt('x', (t) => t)],
    reason: '$\\sqrt{1+x} \\fallingdotseq 1 + \\frac{x}{2}$。0次が打ち消し合い、1次の項が残る。',
  },
  {
    id: 'sin2',
    basic: 'B2',
    prompt: '\\sin^2\\theta',
    cond: '|\\theta| \\ll 1',
    truth: (t) => Math.sin(t) ** 2,
    order: 2,
    result: opt('\\theta^2', (t) => t * t),
    wrongs: [opt('2\\theta', (t) => 2 * t)],
    reason: '$\\sin\\theta \\fallingdotseq \\theta$ を2乗して $\\theta^2$。',
  },
]

const ORDER_TEXT = (k: number) => `${k}次の項`

export function genLv3(rng: Rng): Question {
  const it = pick(rng, ITEMS)
  const asOrder = it.order > 0 && rng() < 0.35
  if (asOrder) {
    // 最初に残る項の次数を選ぶ
    const k = it.order
    const other = k === 1 ? 2 : rng() < 0.5 || k === 2 ? k - 1 : k + 1
    const mk = (n: number): Option => ({ tex: '', text: ORDER_TEXT(n), f: () => n })
    return twoChoice(
      rng,
      {
        id: `L3o:${it.id}`,
        kind: 'order',
        basic: it.basic,
        ask: '近似したとき、0 にならずに最初に残るのは何次の項？',
        prompt: it.prompt,
        rel: '',
        cond: it.cond,
        order: k,
        truth: it.truth,
        reason: `${it.reason}（$${it.prompt} \\fallingdotseq ${it.result.tex}$）`,
      },
      mk(k),
      [mk(other)],
    )
  }
  const wrongs = [...it.wrongs, ZERO]
  return twoChoice(
    rng,
    {
      id: `L3r:${it.id}`,
      kind: 'approx',
      basic: it.basic,
      ask: '近似した結果として正しいのはどちら？',
      prompt: it.prompt,
      cond: it.cond,
      order: it.order,
      truth: it.truth,
      reason: it.reason,
    },
    it.result,
    wrongs,
  )
}

/** テスト用 */
export const LV3_ITEMS = ITEMS
