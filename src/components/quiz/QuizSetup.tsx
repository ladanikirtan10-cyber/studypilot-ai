import { useMutation, useQuery } from '@tanstack/react-query'
import { Check, Sparkles } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Segmented, Select } from '@/components/ui/Field'
import { useToast } from '@/context/ToastContext'
import { useDocuments, useTopics } from '@/hooks/queries'
import { cn } from '@/lib/cn'
import { plural } from '@/lib/format'
import { quizService } from '@/services/quizService'
import type { Quiz, QuestionType, QuizConfig } from '@/types'

const TYPES: { value: QuestionType; label: string; hint: string }[] = [
  { value: 'mcq', label: 'Multiple choice', hint: 'Pick one of four' },
  { value: 'truefalse', label: 'True or false', hint: 'Judge a statement' },
  { value: 'short', label: 'Short answer', hint: 'Type a word or phrase' },
  { value: 'blank', label: 'Fill in the blank', hint: 'Complete a sentence' },
]

export function QuizSetup({ initial, onReady }: { initial: { subject?: string; topic?: string; documentId?: string }; onReady: (quiz: Quiz, limit: number) => void }) {
  const toast = useToast()
  const { data: subjects = [] } = useTopics()
  const { data: docs = [] } = useDocuments()
  const [source, setSource] = useState<'subject' | 'document'>(initial.documentId ? 'document' : 'subject')
  const [limit, setLimit] = useState<'0' | '30' | '60'>('0')
  const [c, setC] = useState<QuizConfig>({ subject: initial.subject ?? 'Machine Learning', topic: initial.topic ?? 'all', difficulty: 'mixed', count: 10, types: ['mcq', 'truefalse', 'short', 'blank'], documentId: initial.documentId })
  const set = (p: Partial<QuizConfig>) => setC((x) => ({ ...x, ...p }))

  // A new link into this page (search, dashboard) updates the form.
  useEffect(() => {
    setSource(initial.documentId ? 'document' : 'subject')
    setC((x) => ({ ...x, subject: initial.subject ?? x.subject, topic: initial.topic ?? 'all', documentId: initial.documentId }))
  }, [initial.subject, initial.topic, initial.documentId])

  const ready = docs.filter((d) => d.status === 'indexed')
  const doc = ready.find((d) => d.id === c.documentId) ?? ready[0]
  const config: QuizConfig = source === 'document' && doc ? { ...c, documentId: doc.id, subject: doc.subject, topic: 'all' } : { ...c, documentId: undefined }
  const { data: available } = useQuery({ queryKey: ['available', config], queryFn: () => quizService.available(config), staleTime: 0 })
  const topics = subjects.find((s) => s.subject === c.subject)?.topics ?? []
  const make = useMutation({ mutationFn: () => quizService.generate(config), onSuccess: (q) => onReady(q, Number(limit)), onError: (e) => toast.error(e.message) })
  const none = !config.types.length || available === 0
  const total = Math.min(available ?? c.count, c.count)

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        if (!none) make.mutate()
      }}
      className="rounded-2xl border bg-white p-5 shadow-rest sm:p-8"
    >
      <h1 className="text-2xl font-bold tracking-[-0.025em]">Build a quiz</h1>
      <p className="mt-1 text-slate-ink">Pick what to practice. Your results update topic mastery and the study plan.</p>
      <div className="mt-6 grid gap-5 sm:grid-cols-2">
        <Segmented className="w-full sm:col-span-2 sm:w-fit" label="Question source" value={source} onChange={setSource} options={[{ value: 'subject', label: 'By subject' }, { value: 'document', label: 'From a document' }]} />
        {source === 'subject' ? (
          <>
            <Select label="Subject" value={c.subject} onChange={(e) => set({ subject: e.target.value, topic: 'all' })} options={subjects.map((s) => ({ value: s.subject, label: s.subject }))} />
            <Select label="Topic" value={topics.includes(c.topic) ? c.topic : 'all'} onChange={(e) => set({ topic: e.target.value })} options={[{ value: 'all', label: 'All topics' }, ...topics.map((t) => ({ value: t, label: t }))]} />
          </>
        ) : (
          <Select className="sm:col-span-2" label="Document" value={doc?.id ?? ''} disabled={!doc} hint={doc ? undefined : 'Your library has no indexed documents yet.'} onChange={(e) => set({ documentId: e.target.value })} options={ready.length ? ready.map((d) => ({ value: d.id, label: d.name })) : [{ value: '', label: 'No documents' }]} />
        )}
        <div>
          <p className="mb-1.5 text-[0.8125rem] font-semibold">Difficulty</p>
          <Segmented className="w-full" label="Difficulty" value={c.difficulty} onChange={(difficulty) => set({ difficulty })} options={[{ value: 'mixed', label: 'Mixed' }, { value: 'easy', label: 'Easy' }, { value: 'medium', label: 'Medium' }, { value: 'hard', label: 'Hard' }]} />
        </div>
        <div>
          <p className="mb-1.5 text-[0.8125rem] font-semibold">Number of questions</p>
          <Segmented className="w-full" label="Number of questions" value={String(c.count)} onChange={(n) => set({ count: Number(n) })} options={['5', '10', '15', '20'].map((n) => ({ value: n, label: n }))} />
        </div>
        <fieldset className="sm:col-span-2">
          <legend className="mb-1.5 text-[0.8125rem] font-semibold">Question types</legend>
          <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-4">
            {TYPES.map((t) => {
              const on = c.types.includes(t.value)
              return (
                <button key={t.value} type="button" role="checkbox" aria-checked={on} onClick={() => set({ types: on ? c.types.filter((x) => x !== t.value) : [...c.types, t.value] })} className={cn('flex items-start gap-2.5 rounded-lg border p-3 text-left transition-colors', on ? 'border-teal bg-mint-soft' : 'hover:border-line-strong')}>
                  <span className={cn('mt-0.5 grid size-4.5 shrink-0 place-items-center rounded-xs border-2', on ? 'border-teal-deep bg-teal-deep text-white' : 'border-[#9fb0ab]')}>{on && <Check className="size-3" strokeWidth={3.5} aria-hidden />}</span>
                  <span>
                    <span className="block text-sm font-semibold">{t.label}</span>
                    <span className="block text-[0.8125rem] text-slate-ink">{t.hint}</span>
                  </span>
                </button>
              )
            })}
          </div>
        </fieldset>
        <div className="sm:col-span-2">
          <p className="mb-1.5 text-[0.8125rem] font-semibold">Time limit per question</p>
          <Segmented className="w-full sm:w-fit" label="Time limit per question" value={limit} onChange={setLimit} options={[{ value: '0', label: 'No limit' }, { value: '30', label: '30 seconds' }, { value: '60', label: '60 seconds' }]} />
        </div>
      </div>
      <div className="mt-7 flex flex-wrap items-center gap-4 border-t pt-5">
        <Button type="submit" size="lg" icon={Sparkles} loading={make.isPending} disabled={none || (source === 'document' && !doc)}>
          Generate quiz
        </Button>
        <p role="status" className={cn('text-sm', none ? 'font-medium text-error-ink' : 'text-slate-ink')}>
          {!config.types.length ? 'Choose at least one question type.' : available === 0 ? 'No questions match. Try mixed difficulty.' : available === undefined ? '' : available < c.count ? `Only ${plural(available, 'question')} match, so the quiz will have ${total}.` : `${plural(total, 'question')} from ${available} that match.`}
        </p>
      </div>
    </form>
  )
}
