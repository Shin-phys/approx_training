import { describe, expect, it } from 'vitest'
import { seeded, type Question } from './bank'
import { GENERATORS, nextQuestion } from './levels'
import { genLv2 } from './lv2'
import { genLv3, LV3_ITEMS } from './lv3'
import { BASICS, type BasicId } from '../data/basics'
import { frac, linTex, termAbs } from './frac'

const IDS = BASICS.map((b) => b.id) as BasicId[]
const label = (q: Question, i: number) => q.options[i].text ?? q.options[i].tex

/** 正解の選択肢が誤答よりずっと真の値に近いこと */
function checkApprox(q: Question) {
  const right = q.options[q.answer]
  const wrong = q.options[1 - q.answer]
  for (const t of [1e-3, -1e-3]) {
    const truth = q.truth(t)
    const eRight = Math.abs(truth - right.f(t))
    const eWrong = Math.abs(truth - wrong.f(t))
    if (!(eRight < 0.05 * eWrong)) {
      throw new Error(`${q.id} ${q.prompt} ≒ ${right.tex}（誤答 ${wrong.tex}） t=${t}: ${eRight} vs ${eWrong}`)
    }
  }
}

/** 最初に残る項の次数（数値で見積もる） */
function leadingOrder(f: (t: number) => number): number {
  const t = 1e-3
  return Math.round(Math.log2(Math.abs(f(2 * t) / f(t))))
}

describe('frac の表示', () => {
  it('係数つきの項', () => {
    expect(linTex('1', frac(-2), 'h', 'R')).toBe('1 - \\frac{2h}{R}')
    expect(linTex('1', frac(3, 2), 'x')).toBe('1 + \\frac{3x}{2}')
    expect(linTex('1', frac(1), 'x')).toBe('1 + x')
    expect(termAbs(frac(9, 2), '\\theta^2')).toBe('\\frac{9\\theta^2}{2}')
  })
})

describe('Lv1 展開', () => {
  for (const id of IDS) {
    it(`${id}: 正解の選択肢が誤答よりずっと真の値に近い`, () => {
      const rng = seeded(id.charCodeAt(1) * 977)
      for (let i = 0; i < 3000; i++) {
        const q = GENERATORS[id](rng)
        expect(label(q, 0)).not.toBe(label(q, 1))
        checkApprox(q)
      }
    })
  }

  it('直近の問題をなるべく避ける', () => {
    const rng = seeded(42)
    const recent: string[] = []
    let repeats = 0
    for (let i = 0; i < 300; i++) {
      const q = nextQuestion(1, IDS, rng, recent)
      if (recent.includes(q.id)) repeats++
      recent.push(q.id)
      if (recent.length > 6) recent.shift()
    }
    expect(repeats).toBeLessThan(5)
  })
})

describe('Lv2 括り出し', () => {
  it('正解はもとの式と値が等しく、誤答は値が変わるか小さい量で括った形', () => {
    const rng = seeded(2024)
    const count = { inner: 0, outer: 0, small: 0 }
    for (let i = 0; i < 3000; i++) {
      const q = genLv2(rng)
      expect(q.kind).toBe('factor')
      const right = q.options[q.answer]
      const wrong = q.options[1 - q.answer]
      expect(right.tex).not.toBe(wrong.tex)
      for (const t of [1e-3, 0.05, 0.2]) {
        const truth = q.truth(t)
        expect(Math.abs(right.f(t) - truth) / Math.abs(truth)).toBeLessThan(1e-9)
        const sameValue = Math.abs(wrong.f(t) - truth) / Math.abs(truth) < 1e-9
        if (wrong.cat === 'small') {
          if (!sameValue) throw new Error(`小さい量で括った誤答の値が違う: ${q.id} ${wrong.tex}`)
        } else if (t === 0.2 && sameValue) {
          throw new Error(`誤答なのに値が等しい: ${q.id} ${wrong.tex}`)
        }
      }
      expect(wrong.why).toBeTruthy()
      expect(wrong.cat).toBeTruthy()
      count[wrong.cat!]++
    }
    // 内側・外側・小さい量の3種類が、どれも十分に出題される
    expect(count.inner).toBeGreaterThan(800)
    expect(count.outer).toBeGreaterThan(800)
    expect(count.small).toBeGreaterThan(600)
  })
})

describe('Lv3 次数', () => {
  it('収録した式の最初に残る項の次数が正しい', () => {
    for (const it of LV3_ITEMS) {
      if (it.order === 0) continue
      expect(leadingOrder(it.truth), it.id).toBe(it.order)
    }
  })
  it('結果を選ぶ問題は正解がずっと近く、次数を選ぶ問題は正しい次数が正解', () => {
    const rng = seeded(7)
    let orders = 0
    for (let i = 0; i < 3000; i++) {
      const q = genLv3(rng)
      expect(label(q, 0)).not.toBe(label(q, 1))
      if (q.kind === 'order') {
        orders++
        expect(q.options[q.answer].text).toBe(`${q.order}次の項`)
        expect(leadingOrder(q.truth)).toBe(q.order)
      } else {
        checkApprox(q)
      }
    }
    expect(orders).toBeGreaterThan(300)
  })
})

describe('解説データ', () => {
  it('グラフの近似式は 0 の近くで真の値に一致する', () => {
    for (const b of BASICS) {
      for (const v of b.plot?.variants ?? []) {
        const x = 1e-3
        expect(Math.abs(v.truth(x) - v.approx(x)), `${b.id} ${v.key}`).toBeLessThan(1e-4)
      }
    }
  })
  it('場面は5段階（式・括り出し・展開・次数・結果）', () => {
    for (const b of BASICS) {
      expect(b.scenes.length).toBeGreaterThan(0)
      for (const s of b.scenes) {
        expect(s.steps.map((x) => x.label)).toEqual(['式', '括り出し', '展開', '次数', '結果'])
      }
    }
  })
})
