// 分数の係数（表示を正確にするため、係数は分数で持つ）

export type Frac = { p: number; q: number }

const gcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd(b, a % b))

export function frac(p: number, q = 1): Frac {
  if (q === 0) throw new Error('分母が0')
  if (q < 0) {
    p = -p
    q = -q
  }
  const g = gcd(p, q) || 1
  return { p: p / g, q: q / g }
}

export const mul = (a: Frac, b: Frac) => frac(a.p * b.p, a.q * b.q)
export const add = (a: Frac, b: Frac) => frac(a.p * b.q + b.p * a.q, a.q * b.q)
export const sub = (a: Frac, b: Frac) => add(a, neg(b))
export const neg = (a: Frac) => frac(-a.p, a.q)
export const div = (a: Frac, b: Frac) => frac(a.p * b.q, a.q * b.p)
export const eq = (a: Frac, b: Frac) => a.p === b.p && a.q === b.q
export const val = (a: Frac) => a.p / a.q
export const isZero = (a: Frac) => a.p === 0

/** 分数そのものの TeX（例: -\frac{3}{2}） */
export function fracTex(a: Frac): string {
  const s = a.p < 0 ? '-' : ''
  const p = Math.abs(a.p)
  return a.q === 1 ? `${s}${p}` : `${s}\\frac{${p}}{${a.q}}`
}

/**
 * 係数 c と文字の積の「大きさ」部分（符号なし）の TeX。
 * num・den は文字の分子・分母（例: h と R → \frac{h}{R}）。
 * 例: c=3/2, num=x → \frac{3x}{2}、c=-2, num=h, den=R → \frac{2h}{R}
 */
export function termAbs(c: Frac, num: string, den = ''): string {
  const p = Math.abs(c.p)
  const n = `${p === 1 ? '' : p}${num}`
  const d = `${c.q === 1 ? '' : c.q}${den}`
  return d ? `\\frac{${n}}{${d}}` : n
}

/** 「先頭 ± 係数×文字」の TeX。lead が空なら先頭の + は付けない */
export function linTex(lead: string, c: Frac, num: string, den = ''): string {
  if (isZero(c)) return lead || '0'
  const body = termAbs(c, num, den)
  if (!lead) return c.p < 0 ? `-${body}` : body
  return `${lead} ${c.p < 0 ? '-' : '+'} ${body}`
}
