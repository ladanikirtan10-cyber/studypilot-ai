import { motion } from 'framer-motion'
import { BookMarked, FlaskConical, Lightbulb, type LucideIcon, MessageSquareText, RotateCw, Star, ThumbsDown, ThumbsUp } from 'lucide-react'
import { memo } from 'react'
import { Button, IconButton } from '@/components/ui/Button'
import { CopyButton } from '@/components/ui/CopyButton'
import { LogoMark } from '@/components/ui/Logo'
import { Markdown } from '@/components/ui/Markdown'
import { cn } from '@/lib/cn'
import type { AnswerKind, ChatMessage as Message } from '@/types'
import { SourceCitation } from './SourceCitation'

const KIND: Record<AnswerKind, { label: string; icon: LucideIcon; box: string; ink: string }> = {
  explanation: { label: 'Explanation', icon: MessageSquareText, box: '', ink: 'text-teal-deep' },
  example: { label: 'Example', icon: Lightbulb, box: 'rounded-lg bg-sky/55 p-4', ink: 'text-[#2a5568]' },
  takeaways: { label: 'Key takeaways', icon: Star, box: 'rounded-lg bg-gold-soft p-4', ink: 'text-gold-ink' },
  definitions: { label: 'Important definitions', icon: BookMarked, box: 'rounded-lg bg-mint-soft p-4', ink: 'text-teal-ink' },
}

export const messageText = (m: Message) =>
  m.sections.length ? m.sections.map((s) => `${KIND[s.kind].label}\n\n${s.markdown}`).join('\n\n') : m.text

export function TypingIndicator() {
  return (
    <span role="status" aria-label="The tutor is writing" className="inline-flex items-center gap-1.5 py-2">
      {[0, 1, 2].map((i) => (
        <span key={i} className="size-2 animate-blink rounded-full bg-teal" style={{ animationDelay: `${i * 0.18}s` }} />
      ))}
    </span>
  )
}

interface Props {
  message: Message
  streaming?: boolean
  isLast?: boolean
  onRegenerate?: () => void
  onFeedback?: (v: Message['feedback']) => void
  onFollowUp?: (q: string) => void
}

export const ChatMessage = memo(function ChatMessage({ message: m, streaming, isLast, onRegenerate, onFeedback, onFollowUp }: Props) {
  if (m.role === 'user')
    return (
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="ml-auto max-w-[88%] rounded-xl rounded-br-xs bg-mint px-4 py-2.5 whitespace-pre-wrap sm:max-w-[75%]">
        <span className="sr-only">You: </span>
        {m.text}
      </motion.div>
    )
  const waiting = streaming && !m.text && !m.sections.length
  return (
    <motion.article initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} aria-label="Tutor reply" className="flex gap-3">
      <LogoMark className="mt-1 size-8 max-sm:hidden" />
      <div className="min-w-0 flex-1">
        <div className="rounded-xl rounded-tl-xs border bg-white p-4 shadow-rest sm:p-6">
          {waiting && <TypingIndicator />}
          {m.text && <Markdown>{m.text}</Markdown>}
          <div className="grid gap-4">
            {m.sections.map((s, i) => {
              const k = KIND[s.kind]
              return (
                <section key={i} className={k.box}>
                  <h3 className={cn('mb-2 flex items-center gap-2 text-sm font-semibold', k.ink)}>
                    <k.icon className="size-4" aria-hidden />
                    {k.label}
                  </h3>
                  <Markdown>{s.markdown}</Markdown>
                </section>
              )
            })}
            <SourceCitation citations={m.citations} />
          </div>
          {m.stopped && <p className="mt-3 text-sm text-slate-ink">You stopped this reply.</p>}
        </div>
        {!streaming && (
          <div className="mt-1.5 flex flex-wrap items-center gap-0.5">
            <CopyButton text={messageText(m)} label="Copy response" />
            {isLast && onRegenerate && <IconButton size="sm" icon={RotateCw} label="Regenerate response" onClick={onRegenerate} />}
            <IconButton size="sm" icon={ThumbsUp} label="Helpful" aria-pressed={m.feedback === 'up'} active={m.feedback === 'up'} onClick={() => onFeedback?.(m.feedback === 'up' ? null : 'up')} />
            <IconButton size="sm" icon={ThumbsDown} label="Not helpful" aria-pressed={m.feedback === 'down'} active={m.feedback === 'down'} onClick={() => onFeedback?.(m.feedback === 'down' ? null : 'down')} />
            {m.engine === 'demo' && (
              <span className="ml-1.5 inline-flex items-center gap-1.5 text-xs text-slate-ink">
                <FlaskConical className="size-3.5" aria-hidden /> Demo engine, not a language model
              </span>
            )}
          </div>
        )}
        {isLast && !streaming && m.followUps.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Suggested follow-ups">
            {m.followUps.map((f) => (
              <Button key={f} size="sm" variant="secondary" className="h-auto min-h-9 py-1.5 text-left whitespace-normal" onClick={() => onFollowUp?.(f)}>
                {f}
              </Button>
            ))}
          </div>
        )}
      </div>
    </motion.article>
  )
})
