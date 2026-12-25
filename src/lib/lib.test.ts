import { describe, expect, it } from 'vitest'
import type { Flashcard } from '@/types'
import { addDays, addMonths, daysBetween, monthGrid, startOfWeek } from './date'
import { formatClock, formatMinutes, formatTime, softHyphens } from './format'
import { isCorrect } from './grading'
import { schedule } from './srs'

describe('grading', () => {
  const short = { type: 'short' as const, answers: ['mini-batch', 'minibatch'] }
  it('forgives case, articles and one typo in a longer word', () => {
    for (const a of ['Mini-batch', 'a mini-batch', ' minibatch ', 'mini-bach']) expect(isCorrect(short, a), a).toBe(true)
    for (const a of ['', undefined, 'batch', 'epoch']) expect(isCorrect(short, a)).toBe(false)
  })
  it('requires numbers and choices to match exactly', () => {
    expect(isCorrect({ type: 'short', answers: ['0.67'] }, '0.66')).toBe(false)
    expect(isCorrect({ type: 'truefalse', answers: ['True'] }, 'False')).toBe(false)
  })
})

describe('spaced repetition', () => {
  const card: Flashcard = { id: 'c', subject: 's', topic: 't', front: 'f', back: 'b', ease: 2.5, intervalDays: 0, reps: 0, due: '2026-03-01' }
  it('waits longer after each good answer', () => {
    const a = schedule(card, 'good', '2026-03-01')
    const b = schedule(a, 'good', a.due)
    const c = schedule(b, 'good', b.due)
    expect([a.intervalDays, b.intervalDays, c.intervalDays]).toEqual([1, 4, 10])
    expect(c.due).toBe('2026-03-16')
  })
  it('restarts a forgotten card and never drops ease below 1.3', () => {
    let c = { ...card, reps: 5, intervalDays: 40 }
    for (let i = 0; i < 10; i++) c = schedule(c, 'again', '2026-03-01')
    expect(c).toMatchObject({ reps: 0, intervalDays: 0, due: '2026-03-01', ease: 1.3 })
  })
  it('orders hard, good and easy', () => {
    const base = { ...card, reps: 3, intervalDays: 10 }
    const [h, g, e] = (['hard', 'good', 'easy'] as const).map((x) => schedule(base, x, '2026-03-01').intervalDays)
    expect(h).toBeLessThan(g)
    expect(g).toBeLessThan(e)
  })
})

describe('dates', () => {
  it('survives daylight saving and month ends', () => {
    expect(addDays('2026-03-07', 2)).toBe('2026-03-09')
    expect(daysBetween('2026-03-01', '2026-04-01')).toBe(31)
    expect(addMonths('2026-01-31', 1).slice(0, 7)).toBe('2026-02')
  })
  it('starts weeks where the setting says', () => {
    expect(startOfWeek('2026-12-25', 1)).toBe('2026-12-21')
    expect(startOfWeek('2026-12-25', 0)).toBe('2026-12-20')
    expect(monthGrid('2026-12-25').length % 7).toBe(0)
  })
  it('marks break points in long terms only', () => {
    expect(softHyphens('Backpropagation basics')).toBe('Back\u00ADpropagation basics')
    expect(softHyphens('Regularization: L1')).toBe('Regular\u00ADization: L1')
    expect(softHyphens('Hash tables')).toBe('Hash tables')
  })
  it('formats durations and times', () => {
    expect([formatMinutes(105), formatClock(65), formatTime('17:05')]).toEqual(['1 hr 45 min', '1:05', '5:05 PM'])
  })
})
