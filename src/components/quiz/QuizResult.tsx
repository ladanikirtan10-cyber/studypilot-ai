import { CheckCircle2, Clock, Plus, RotateCw, Target, XCircle } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Badge } from '@/components/ui/Badge'
import { Button, ButtonLink } from '@/components/ui/Button'
import { Segmented } from '@/components/ui/Field'
import { ProgressRing } from '@/components/ui/Progress'
import { ProgressCard } from '@/components/ui/ProgressCard'
import { formatClock } from '@/lib/format'
import { isCorrect } from '@/lib/grading'
import type { Quiz, QuizAttempt } from '@/types'
import { QuizQuestion } from './QuizQuestion'

const verdict = (p: number) => (p >= 85 ? 'You know this well' : p >= 65 ? 'Good progress' : p >= 40 ? 'Getting there' : 'A clear place to start')

export function QuizResult({ quiz, attempt, answers, onRetry, onNew, retrying }: { quiz: Quiz; attempt: QuizAttempt; answers: Record<string, string>; onRetry: () => void; onNew: () => void; retrying: boolean }) {
  const [show, setShow] = useState<'all' | 'wrong'>('all')
  const head = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    head.current?.focus({ preventScroll: true })
    window.scrollTo(0, 0)
  }, [])
  const pct = Math.round((attempt.correct / attempt.total) * 100)
  const marked = quiz.questions.map((q, i) => ({ q, n: i + 1, ok: isCorrect(q, answers[q.id]) }))
  const list = marked.filter((m) => show === 'all' || !m.ok)
  const weak = [...attempt.byTopic].sort((a, b) => a.correct / a.total - b.correct / b.total)[0]
  const facts = [
    { icon: Target, label: 'Accuracy', value: `${pct}%` },
    { icon: CheckCircle2, label: 'Correct', value: attempt.correct },
    { icon: XCircle, label: 'Incorrect', value: attempt.total - attempt.correct },
    { icon: Clock, label: 'Time spent', value: formatClock(attempt.seconds) },
  ]
  return (
    <div className="mx-auto grid max-w-5xl gap-6">
      <section className="rounded-2xl border bg-[linear-gradient(120deg,#ddf5ee,#fbfdfc_50%,#fbf1de)] p-6 shadow-rest sm:p-9">
        <div className="flex flex-col items-center gap-7 text-center sm:flex-row sm:text-left">
          <ProgressRing value={pct} size={148} stroke={13} label="Score">
            <span className="grid text-center">
              <span className="text-[2.1rem] leading-none font-bold tracking-[-0.03em]">
                {attempt.correct}
                <span className="text-xl text-slate-ink">/{attempt.total}</span>
              </span>
              <span className="mt-1 text-xs font-medium text-slate-ink">Total score</span>
            </span>
          </ProgressRing>
          <div className="flex-1">
            <h1 ref={head} tabIndex={-1} className="text-[1.75rem] leading-tight font-bold tracking-[-0.03em] outline-none">
              {verdict(pct)}
            </h1>
            <p className="mt-1.5 text-slate-ink">
              {quiz.title}. {pct < 100 ? `Revise ${weak.topic.toLowerCase()} next, where you got ${weak.correct} of ${weak.total}.` : 'Every answer was right. Try a harder set.'}
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-2.5 sm:justify-start">
              <Button icon={RotateCw} onClick={onRetry} loading={retrying}>
                Retry quiz
              </Button>
              <Button icon={Plus} variant="secondary" onClick={onNew}>
                New quiz
              </Button>
              {pct < 100 && (
                <ButtonLink variant="secondary" to={`/app/tutor?ask=${encodeURIComponent(`Explain ${weak.topic.toLowerCase()}`)}`}>
                  Ask about {weak.topic.toLowerCase()}
                </ButtonLink>
              )}
            </div>
          </div>
        </div>
      </section>
      <div className="grid items-start gap-6 lg:grid-cols-[1fr_1.15fr]">
        <dl className="grid grid-cols-2 gap-4">
          {facts.map(({ icon: Icon, label, value }) => (
            <div key={label} className="rounded-xl border bg-white p-4 shadow-rest sm:p-5">
              <dt className="flex items-center gap-2 text-sm text-slate-ink">
                <Icon className="size-4 text-teal-deep" aria-hidden /> {label}
              </dt>
              <dd className="mt-1.5 text-2xl font-bold tracking-[-0.02em] tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
        <ProgressCard title="Performance by topic" rows={attempt.byTopic.map((t) => ({ label: t.topic, value: Math.round((t.correct / t.total) * 100), note: `${t.correct} of ${t.total}` }))} />
      </div>
      <section aria-label="Answers and explanations">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-semibold tracking-[-0.015em]">Answers and explanations</h2>
          <Segmented label="Show" value={show} onChange={setShow} options={[{ value: 'all', label: 'All' }, { value: 'wrong', label: 'Incorrect only' }]} />
        </div>
        <ol className="grid gap-4">
          {list.map(({ q, n, ok }) => (
            <li key={q.id} className="rounded-xl border bg-white p-5 shadow-rest sm:p-6">
              <div className="mb-3 flex items-center justify-between gap-3 text-[0.8125rem] text-slate-ink">
                <span>
                  Question {n}, {q.topic}
                </span>
                <Badge tone={ok ? 'success' : 'error'} icon={ok ? CheckCircle2 : XCircle}>
                  {ok ? 'Correct' : answers[q.id]?.trim() ? 'Incorrect' : 'Not answered'}
                </Badge>
              </div>
              <QuizQuestion question={q} value={answers[q.id] ?? ''} review correct={ok} />
              <p className="mt-4 rounded-lg bg-ivory px-4 py-3 text-[0.9375rem] leading-relaxed">
                <span className="font-semibold">Why: </span>
                {q.explanation}
              </p>
            </li>
          ))}
          {!list.length && <li className="py-10 text-center text-slate-ink">Nothing to correct here.</li>}
        </ol>
      </section>
    </div>
  )
}
