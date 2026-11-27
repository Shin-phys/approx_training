// 記録の保存（端末内のみ）。localStorage が使えなくてもアプリは動く。

export type Attempt = {
  /** 日時（ISO形式） */
  at: string
  level: number
  /** 出題した基本型 */
  basics: string[]
  /** タイム（ミリ秒） */
  timeMs: number
  wrong: number
  /** 間違えた問題のID */
  wrongIds: string[]
}

const KEY = 'approx_training.attempts.v1'
const SEEN_KEY = 'approx_training.seen.v1'
const MAX = 200

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // 保存できなくても続行する
  }
}

export function loadAttempts(): Attempt[] {
  const data = read<unknown>(KEY, [])
  return Array.isArray(data) ? (data as Attempt[]) : []
}

export function saveAttempt(a: Attempt): Attempt[] {
  const all = [...loadAttempts(), a].slice(-MAX)
  write(KEY, all)
  return all
}

export function clearAttempts(): void {
  try {
    localStorage.removeItem(KEY)
  } catch {
    // 何もしない
  }
}

/** そのレベルの自己ベスト（ミリ秒）。記録がなければ null */
export function bestTime(attempts: Attempt[], level: number): number | null {
  const ts = attempts.filter((a) => a.level === level && a.timeMs > 0).map((a) => a.timeMs)
  return ts.length ? Math.min(...ts) : null
}

export const formatTime = (ms: number) => (ms / 1000).toFixed(1)

/** 最後まで読んだ解説カード */
export function loadSeen(): string[] {
  const data = read<unknown>(SEEN_KEY, [])
  return Array.isArray(data) ? (data as string[]) : []
}

export function markSeen(id: string): string[] {
  const all = loadSeen()
  if (all.includes(id)) return all
  const next = [...all, id]
  write(SEEN_KEY, next)
  return next
}
