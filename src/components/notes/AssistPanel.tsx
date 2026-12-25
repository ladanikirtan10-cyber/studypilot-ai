import { BookMarked, FileText, Lightbulb, type LucideIcon, Sigma, Sparkles, WandSparkles } from 'lucide-react'
import { ButtonLink } from '@/components/ui/Button'
import { cn } from '@/lib/cn'
import type { NoteKind } from '@/types'

export const NOTE_KINDS: { kind: NoteKind; label: string; hint: string; icon: LucideIcon }[] = [
  { kind: 'summary', label: 'Summary', hint: 'The main points in a few lines', icon: Sparkles },
  { kind: 'detailed', label: 'Detailed notes', hint: 'Section by section', icon: FileText },
  { kind: 'definitions', label: 'Important definitions', hint: 'Terms and what they mean', icon: BookMarked },
  { kind: 'formulas', label: 'Formulas', hint: 'Every formula it can find', icon: Sigma },
  { kind: 'concepts', label: 'Key concepts', hint: 'Ideas and how they connect', icon: Lightbulb },
]

export function AssistPanel({ busy, disabled, onGenerate, docId, topic }: { busy: NoteKind | null; disabled: boolean; onGenerate: (k: NoteKind) => void; docId?: string; topic?: string }) {
  return (
    <section aria-label="Study assistant" className="rounded-xl border bg-white p-4 shadow-rest">
      <h2 className="flex items-center gap-2 px-1 font-semibold">
        <WandSparkles className="size-4.5 text-teal-deep" aria-hidden /> Generate
      </h2>
      <ul className="mt-3 grid gap-1 sm:grid-cols-2 xl:grid-cols-1">
        {NOTE_KINDS.map(({ kind, label, hint, icon: Icon }) => (
          <li key={kind}>
            <button type="button" disabled={disabled || !!busy} onClick={() => onGenerate(kind)} className={cn('flex w-full items-center gap-3 rounded-lg p-2.5 text-left transition-colors hover:bg-mint-soft disabled:cursor-not-allowed disabled:opacity-55', busy === kind && 'bg-mint-soft !opacity-100')}>
              <span className="grid size-9 shrink-0 place-items-center rounded-md bg-mint text-teal-ink">
                <Icon className={cn('size-4.5', busy === kind && 'animate-pulse')} aria-hidden />
              </span>
              <span>
                <span className="block text-sm font-semibold">{label}</span>
                <span className="block text-[0.8125rem] text-slate-ink">{busy === kind ? 'Reading the text' : hint}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
      <div className="mt-4 grid gap-2 border-t pt-4 sm:grid-cols-2 xl:grid-cols-1">
        <ButtonLink variant="secondary" size="sm" to={docId ? `/app/tutor?doc=${docId}${topic ? `&ask=${encodeURIComponent(`Explain ${topic.toLowerCase()}`)}` : ''}` : '/app/tutor'}>
          Ask the tutor about this
        </ButtonLink>
        <ButtonLink variant="secondary" size="sm" to={docId ? `/app/quiz?doc=${docId}` : '/app/quiz'}>
          Quiz me on this
        </ButtonLink>
      </div>
      <p className="mt-4 px-1 text-xs text-slate-ink">Demo mode builds notes by picking sentences out of your document. It does not use a language model.</p>
    </section>
  )
}
