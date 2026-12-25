import { addDays, today, type ISODate } from '@/lib/date'
import type { Flashcard, ReviewGrade } from '@/types'

const QUALITY: Record<ReviewGrade, number> = { again: 1, hard: 3, good: 4, easy: 5 }

/** SM-2 scheduling: remembered cards wait longer, forgotten ones restart. */
export function schedule(card: Flashcard, grade: ReviewGrade, on: ISODate = today()): Flashcard {
  const q = QUALITY[grade]
  const ease = Math.max(1.3, card.ease + 0.1 - (5 - q) * (0.08 + (5 - q) * 0.02))
  if (q < 3) return { ...card, ease, reps: 0, intervalDays: 0, due: on }
  const reps = card.reps + 1
  let interval = reps === 1 ? 1 : reps === 2 ? 4 : Math.round(Math.max(1, card.intervalDays) * ease)
  if (grade === 'hard') interval = Math.max(1, Math.round(interval * 0.7))
  if (grade === 'easy') interval = Math.round(interval * 1.4) + 1
  return { ...card, ease, reps, intervalDays: interval, due: addDays(on, interval) }
}
