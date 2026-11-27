// レベルごとの出題

import { genB1, genB2, genB3, genB4, pick, type Question, type Rng } from './bank'
import { genB5, genB6, genB7 } from './lv1b'
import { genLv2 } from './lv2'
import { genLv3 } from './lv3'
import type { BasicId } from '../data/basics'

export type Level = 1 | 2 | 3

/** Lv1：基本型ごとの問題 */
export const GENERATORS: Record<BasicId, (rng: Rng) => Question> = {
  B1: genB1,
  B2: genB2,
  B3: genB3,
  B4: genB4,
  B5: genB5,
  B6: genB6,
  B7: genB7,
}

function generate(level: Level, basics: BasicId[], rng: Rng): Question {
  if (level === 2) return genLv2(rng)
  if (level === 3) return genLv3(rng)
  return GENERATORS[pick(rng, basics)](rng)
}

/** 次の問題。直近の問題（recent）と同じものはなるべく避ける。basics は Lv1 だけで使う */
export function nextQuestion(level: Level, basics: BasicId[], rng: Rng = Math.random, recent: string[] = []): Question {
  let q = generate(level, basics, rng)
  for (let i = 0; i < 30 && recent.includes(q.id); i++) q = generate(level, basics, rng)
  return q
}
