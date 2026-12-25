import { motion } from 'framer-motion'
import { ArrowLeft, ArrowRight, Send, Timer, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Button, IconButton } from '@/components/ui/Button'
import { ConfirmDialog } from '@/components/ui/Modal'
import { ProgressBar } from '@/components/ui/Progress'
import { cn } from '@/lib/cn'
import { formatClock, plural } from '@/lib/format'
import type { Quiz } from '@/types'
import { QuizQuestion } from './QuizQuestion'

interface Saved {
  answers: Record<string, string>
  index: number
  times: number[]
}
const keyFor = (id: string) => `studypilot.quiz.${id}`
const load = (quiz: Quiz): Saved => {
  try {
    const s = JSON.parse(sessionStorage.getItem(keyFor(quiz.id)) ?? '')
    if (s.times.length === quiz.questions.length) return s
  } catch {
    /* start fresh */
  }
  return { answers: {}, index: 0, times: quiz.questions.map(() => 0) }
}

export function QuizRunner({ quiz, limit, onSubmit, onExit, submitting }: { quiz: Quiz; limit: number; onSubmit: (answers: Record<string, string>, seconds: number) => void; onExit: () => void; submitting: boolean }) {
  const [{ answers, index, times }, setS] = useState(() => load(quiz))
  const [ask, setAsk] = useState<'submit' | 'exit' | null>(null)
  const total = quiz.questions.length
  const q = quiz.questions[index]
  const last = index === total - 1
  const answered = quiz.questions.filter((x) => answers[x.id]?.trim()).length
  const spent = times.reduce((a, b) => a + b, 0)
  const left = limit ? Math.max(0, limit - times[index]) : null
  const expired = left === 0
  const go = (i: number) => setS((s) => ({ ...s, index: i }))
  const submit = () => {
    sessionStorage.removeItem(keyFor(quiz.id))
    onSubmit(answers, spent)
  }

  useEffect(() => sessionStorage.setItem(keyFor(quiz.id), JSON.stringify({ answers, index, times })), [quiz.id, answers, index, times])
  const paused = !!ask || submitting
  useEffect(() => {
    if (paused) return
    const t = setInterval(() => !document.hidden && setS((s) => ({ ...s, times: s.times.map((x, i) => (i === s.index ? (limit ? Math.min(limit, x + 1) : x + 1) : x)) })), 1000)
    return () => clearInterval(t)
  }, [paused, limit])
  // Running out of time moves on once. Going back to an expired question only shows it.
  const moved = useRef(new Set<string>())
  useEffect(() => {
    if (!expired || moved.current.has(q.id)) return
    moved.current.add(q.id)
    if (!last) go(index + 1)
    else setAsk('submit')
  }, [expired, q.id, last, index])

  const box = useRef<HTMLDivElement>(null)
  const first = useRef(true)
  useEffect(() => {
    if (first.current) first.current = false
    else box.current?.focus({ preventScroll: true })
  }, [index])

  return (
    <div className="mx-auto max-w-3xl">
      <div className="flex items-center gap-3">
        <IconButton icon={X} label="Leave quiz" onClick={() => setAsk('exit')} />
        <div className="min-w-0 flex-1">
          <h1 className="truncate font-semibold">{quiz.title}</h1>
          <p className="text-[0.8125rem] text-slate-ink">
            Question {index + 1} of {total}
          </p>
        </div>
        <span className={cn('flex items-center gap-1.5 rounded-full border bg-white px-3 py-1.5 font-semibold tabular-nums', left !== null && left <= 10 && 'border-warning bg-warning-soft text-warning-ink')} title={limit ? 'Time left on this question' : 'Time on this question'}>
          <Timer className="size-4" aria-hidden />
          <span className="sr-only">{limit ? 'Time left on this question' : 'Time on this question'}</span>
          {formatClock(left ?? times[index])}
        </span>
      </div>
      <ProgressBar value={((index + 1) / total) * 100} label="Position in quiz" className="mt-4" />
      {/* No exit animation: an outgoing question could still take a fast click. */}
        <motion.div key={q.id} ref={box} tabIndex={-1} initial={{ opacity: 0, x: 18 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.18 }} className="mt-5 rounded-2xl border bg-white p-5 shadow-lift outline-none sm:p-8">
          <p className="mb-3 text-[0.8125rem] font-medium text-slate-ink">
            {q.topic}, <span className="capitalize">{q.difficulty}</span>
          </p>
          <QuizQuestion question={q} value={answers[q.id] ?? ''} onChange={(v) => !expired && setS((s) => ({ ...s, answers: { ...s.answers, [q.id]: v } }))} />
          {expired && <p className="mt-4 text-sm font-medium text-warning-ink">Time is up on this question, so its answer is locked.</p>}
        </motion.div>
      <div className="mt-5 flex items-center justify-between gap-3">
        <Button variant="secondary" icon={ArrowLeft} disabled={!index} onClick={() => go(index - 1)}>
          Previous
        </Button>
        {last ? (
          <Button icon={Send} loading={submitting} onClick={() => (answered < total ? setAsk('submit') : submit())}>
            Submit quiz
          </Button>
        ) : (
          <Button iconRight={ArrowRight} onClick={() => go(index + 1)}>
            Next
          </Button>
        )}
      </div>
      <nav aria-label="Questions" className="mt-7 flex flex-wrap justify-center gap-2">
        {quiz.questions.map((x, i) => {
          const done = !!answers[x.id]?.trim()
          return (
            <button key={x.id} type="button" onClick={() => go(i)} aria-current={i === index ? 'step' : undefined} aria-label={`Question ${i + 1}${done ? ', answered' : ''}`} className={cn('size-8 rounded-md border text-[0.8125rem] font-semibold tabular-nums transition-colors', done ? 'border-transparent bg-mint text-teal-ink' : 'border-line-strong bg-white text-slate-ink hover:border-teal', i === index && 'ring-2 ring-teal-deep')}>
              {i + 1}
            </button>
          )
        })}
      </nav>
      <ConfirmDialog open={ask === 'submit'} onClose={() => setAsk(null)} title={answered < total ? 'Submit with unanswered questions?' : 'Submit this quiz?'} body={answered < total ? `${plural(total - answered, 'question')} without an answer will be marked incorrect.` : 'You can review every answer afterwards.'} confirmLabel="Submit quiz" loading={submitting} onConfirm={submit} />
      <ConfirmDialog
        open={ask === 'exit'}
        onClose={() => setAsk(null)}
        title="Leave this quiz?"
        body="Your answers so far will be discarded and nothing will be scored."
        confirmLabel="Leave quiz"
        danger
        onConfirm={() => {
          sessionStorage.removeItem(keyFor(quiz.id))
          onExit()
        }}
      />
    </div>
  )
}
