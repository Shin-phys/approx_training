import { describe, expect, it } from 'vitest'
import { GENERATORS, nextQuestion, seeded } from './bank'
import { BASICS, type BasicId } from '../data/basics'
import { frac, linTex, termAbs } from './frac'

const IDS: BasicId[] = ['B1', 'B2', 'B3', 'B4']

describe('frac の表示', () => {
  it('係数つきの項', () => {
    expect(linTex('1', frac(-2), 'h', 'R')).toBe('1 - \\frac{2h}{R}')
    expect(linTex('1', frac(3, 2), 'x')).toBe('1 + \\frac{3x}{2}')
    expect(linTex('1', frac(1), 'x')).toBe('1 + x')
    expect(termAbs(frac(9, 2), '\\theta^2')).toBe('\\frac{9\\theta^2}{2}')
  })
})

describe('Lv1 の問題', () => {
  for (const id of IDS) {
    it(`${id}: 正解の選択肢が誤答よりずっと真の値に近い`, () => {
      const rng = seeded(id.charCodeAt(1) * 977)
      for (let i = 0; i < 3000; i++) {
        const q = GENERATORS[id](rng)
        const right = q.options[q.answer]
        const wrong = q.options[1 - q.answer]
        expect(right.tex).not.toBe(wrong.tex)
        for (const t of [1e-3, -1e-3]) {
          const truth = q.truth(t)
          const eRight = Math.abs(truth - right.f(t))
          const eWrong = Math.abs(truth - wrong.f(t))
          if (!(eRight < 0.05 * eWrong)) {
            throw new Error(`${q.id} ${q.prompt} ≒ ${right.tex}（誤答 ${wrong.tex}） t=${t}: ${eRight} vs ${eWrong}`)
          }
        }
      }
    })
  }

  it('直近の問題をなるべく避ける', () => {
    const rng = seeded(42)
    const recent: string[] = []
    let repeats = 0
    for (let i = 0; i < 300; i++) {
      const q = nextQuestion(IDS, rng, recent)
      if (recent.includes(q.id)) repeats++
      recent.push(q.id)
      if (recent.length > 6) recent.shift()
    }
    expect(repeats).toBeLessThan(5)
  })
})

describe('解説データ', () => {
  it('グラフの近似式は x=0 の近くで真の値に一致する', () => {
    for (const b of BASICS) {
      for (const v of b.plot?.variants ?? []) {
        const x = 1e-3
        expect(Math.abs(v.truth(x) - v.approx(x))).toBeLessThan(1e-4)
      }
    }
  })
  it('場面は5段階（式・括り出し・展開・次数・結果）', () => {
    for (const b of BASICS) {
      for (const s of b.scenes) {
        expect(s.steps.map((x) => x.label)).toEqual(['式', '括り出し', '展開', '次数', '結果'])
      }
    }
  })
})
