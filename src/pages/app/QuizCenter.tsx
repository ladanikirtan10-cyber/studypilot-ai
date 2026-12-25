import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ListChecks } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router'
import { QuizResult } from '@/components/quiz/QuizResult'
import { QuizRunner } from '@/components/quiz/QuizRunner'
import { QuizSetup } from '@/components/quiz/QuizSetup'
import { DashboardCard } from '@/components/ui/Card'
import { EmptyState, ErrorState, LoadingSkeleton, PageSkeleton } from '@/components/ui/States'
import { useToast } from '@/context/ToastContext'
import { keys, useAttempts } from '@/hooks/queries'
import { cn } from '@/lib/cn'
import { relativeDay, toISO } from '@/lib/date'
import { formatClock } from '@/lib/format'
import { quizService } from '@/services/quizService'
import type { Quiz, QuizAttempt } from '@/types'

export default function QuizCenter() {
  const [params, setParams] = useSearchParams()
  const qc = useQueryClient()
  const toast = useToast()
  const id = params.get('quiz')
  const [done, setDone] = useState<{ quiz: Quiz; attempt: QuizAttempt; answers: Record<string, string> } | null>(null)
  const quiz = useQuery({ queryKey: ['quiz', id], queryFn: () => quizService.get(id!), enabled: !!id, staleTime: Infinity, retry: false })
  const { data: attempts } = useAttempts()
  useEffect(() => {
    if (id !== done?.quiz.id) setDone(null)
  }, [id, done])

  const open = (q: Quiz, limit: number) => {
    qc.setQueryData(['quiz', q.id], q)
    setDone(null)
    setParams({ quiz: q.id, ...(limit ? { limit: String(limit) } : {}) })
    window.scrollTo(0, 0)
  }
  const submit = useMutation({
    mutationFn: async ({ quiz: q, answers, seconds }: { quiz: Quiz; answers: Record<string, string>; seconds: number }) => ({ quiz: q, answers, attempt: await quizService.submit({ quizId: q.id, answers, seconds }) }),
    onSuccess: (r) => {
      setDone(r)
      for (const k of [keys.attempts, keys.report, keys.notifications]) void qc.invalidateQueries({ queryKey: k })
    },
    onError: (e) => toast.error(e.message),
  })
  const retry = useMutation({ mutationFn: (q: Quiz) => quizService.generate(q.config), onSuccess: (q) => open(q, Number(params.get('limit') ?? 0)), onError: (e) => toast.error(e.message) })

  if (id) {
    if (done) return <QuizResult {...done} retrying={retry.isPending} onRetry={() => retry.mutate(done.quiz)} onNew={() => setParams({})} />
    if (quiz.error) return <ErrorState error={quiz.error} onRetry={() => setParams({})} />
    if (!quiz.data) return <PageSkeleton />
    return <QuizRunner key={id} quiz={quiz.data} limit={Number(params.get('limit') ?? 0)} submitting={submit.isPending} onExit={() => setParams({})} onSubmit={(answers, seconds) => submit.mutate({ quiz: quiz.data, answers, seconds })} />
  }
  return (
    <div className="grid items-start gap-6 xl:grid-cols-[1.9fr_1fr]">
      <QuizSetup initial={{ subject: params.get('subject') ?? undefined, topic: params.get('topic') ?? undefined, documentId: params.get('doc') ?? undefined }} onReady={open} />
      <DashboardCard title="Recent results" description="Newest first">
        {!attempts ? (
          <LoadingSkeleton className="h-64" />
        ) : attempts.length ? (
          <ul className="grid">
            {attempts.slice(0, 7).map((a) => {
              const p = Math.round((a.correct / a.total) * 100)
              return (
                <li key={a.id} className="flex items-center gap-3.5 border-b py-3 last:border-0">
                  <span className={cn('grid size-11 shrink-0 place-items-center rounded-md text-sm font-bold tabular-nums', p >= 75 ? 'bg-success-soft text-success-ink' : p >= 50 ? 'bg-gold-soft text-gold-ink' : 'bg-error-soft text-error-ink')}>{p}%</span>
                  <span className="min-w-0">
                    <span className="block truncate font-medium">{a.title}</span>
                    <span className="block text-[0.8125rem] text-slate-ink">
                      {relativeDay(toISO(new Date(a.finishedAt)))}, {a.correct} of {a.total} in {formatClock(a.seconds)}
                    </span>
                  </span>
                </li>
              )
            })}
          </ul>
        ) : (
          <EmptyState icon={ListChecks} title="No quizzes yet" body="Your scores will be listed here after the first one." className="py-8" />
        )}
      </DashboardCard>
    </div>
  )
}
