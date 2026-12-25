import type { QuizQuestion } from '@/types'

const normalize = (s: string) =>
  s.toLowerCase().replace(/[−–]/g, '-').replace(/^(a|an|the)\s+/, '').replace(/[^a-z0-9./%()-]/g, '').trim()

function editDistance(a: string, b: string): number {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    const next = [i]
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
    row = next
  }
  return row[b.length]
}

/** Typed answers tolerate one slip in longer words. Numbers must match exactly. */
export function isCorrect(q: Pick<QuizQuestion, 'type' | 'answers'>, given: string | undefined): boolean {
  if (!given?.trim()) return false
  if (q.type === 'mcq' || q.type === 'truefalse') return q.answers.includes(given)
  const g = normalize(given)
  return q.answers.some((a) => {
    const n = normalize(a)
    if (g === n) return true
    return !/\d/.test(n) && n.length >= 5 && editDistance(g, n) <= 1
  })
}
