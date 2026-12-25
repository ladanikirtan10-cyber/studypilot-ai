import { Check, X } from 'lucide-react'
import { Markdown } from '@/components/ui/Markdown'
import { cn } from '@/lib/cn'
import type { QuizQuestion as Question } from '@/types'

interface Props {
  question: Question
  value: string
  onChange?: (v: string) => void
  /** Shows the right answer beside the student's. */
  review?: boolean
  correct?: boolean
}

export function QuizQuestion({ question: q, value, onChange, review, correct }: Props) {
  return (
    <fieldset disabled={review} className="min-w-0">
      <legend className="w-full">
        <Markdown className={cn('font-semibold [&_p]:m-0', review ? 'text-base' : 'text-[1.25rem] leading-snug')}>{q.prompt.replace(/_{3,}/g, '\\_\\_\\_\\_\\_\\_')}</Markdown>
      </legend>
      {q.options ? (
        <div role="radiogroup" aria-label="Answers" className="mt-5 grid gap-2.5">
          {q.options.map((o, i) => {
            const on = value === o
            const right = review && q.answers.includes(o)
            const wrong = review && on && !right
            return (
              <button
                key={o}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => onChange?.(o)}
                className={cn(
                  'flex items-center gap-3.5 rounded-lg border p-3.5 text-left transition-[background-color,border-color] duration-200',
                  right ? 'border-success bg-success-soft' : wrong ? 'border-error bg-error-soft' : on ? 'border-teal-deep bg-mint-soft' : 'border-line-strong bg-white',
                  !review && !on && 'hover:border-teal hover:bg-mint-soft/60',
                )}
              >
                <span className={cn('grid size-7 shrink-0 place-items-center rounded-full border text-[0.8125rem] font-bold', right ? 'border-success-ink bg-success-ink text-white' : wrong ? 'border-error-ink bg-error-ink text-white' : on ? 'border-teal-deep bg-teal-deep text-white' : 'border-line-strong text-slate-ink')}>
                  {right ? <Check className="size-4" aria-hidden /> : wrong ? <X className="size-4" aria-hidden /> : 'ABCDEF'[i]}
                </span>
                <Markdown className="[&_p]:m-0">{o}</Markdown>
                {right && <span className="sr-only">Correct answer</span>}
                {wrong && <span className="sr-only">Your answer, incorrect</span>}
              </button>
            )
          })}
        </div>
      ) : review ? (
        <dl className="mt-4 grid gap-1.5 text-sm">
          <div className={cn('flex gap-2 rounded-lg px-3.5 py-2.5', correct ? 'bg-success-soft' : 'bg-error-soft')}>
            <dt className="text-slate-ink">You wrote</dt>
            <dd className="font-semibold">{value || 'No answer'}</dd>
          </div>
          {!correct && (
            <div className="flex gap-2 rounded-lg bg-success-soft px-3.5 py-2.5">
              <dt className="text-slate-ink">Answer</dt>
              <dd className="font-semibold">{q.answers[0]}</dd>
            </div>
          )}
        </dl>
      ) : (
        <label className="mt-5 block">
          <span className="block text-[0.8125rem] font-semibold">Your answer</span>
          <input value={value} autoComplete="off" onChange={(e) => onChange?.(e.target.value)} className="mt-1.5 h-12 w-full max-w-md rounded-md border border-line-strong bg-white px-3.5 text-lg focus:border-teal-deep" />
        </label>
      )}
    </fieldset>
  )
}
