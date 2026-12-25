import { PartyPopper } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/Button'
import { FlipCard } from '@/components/ui/FlipCard'
import { Markdown } from '@/components/ui/Markdown'
import { Modal } from '@/components/ui/Modal'
import { ProgressBar } from '@/components/ui/Progress'
import { EmptyState } from '@/components/ui/States'
import { useReviewCard } from '@/hooks/queries'
import { plural } from '@/lib/format'
import { schedule } from '@/lib/srs'
import type { Flashcard, ReviewGrade } from '@/types'

const GRADES: { grade: ReviewGrade; label: string; cls: string }[] = [
  { grade: 'again', label: 'Again', cls: 'bg-error-soft text-error-ink hover:bg-[#f5d9d9]' },
  { grade: 'hard', label: 'Hard', cls: 'bg-gold-soft text-gold-ink hover:bg-[#f3e2bd]' },
  { grade: 'good', label: 'Good', cls: 'bg-mint text-teal-ink hover:bg-[#cbeee4]' },
  { grade: 'easy', label: 'Easy', cls: 'bg-sky text-[#2a5568] hover:bg-[#d3e6ed]' },
]
const wait = (d: number) => (d === 0 ? 'this session' : d === 1 ? '1 day' : d < 30 ? `${d} days` : plural(Math.round(d / 30), 'month'))

export function ReviewModal({ open, onClose, due }: { open: boolean; onClose: () => void; due: Flashcard[] }) {
  const review = useReviewCard()
  const [queue, setQueue] = useState<Flashcard[]>([])
  const [total, setTotal] = useState(0)
  const [flipped, setFlipped] = useState(false)
  useEffect(() => {
    if (!open) return
    setQueue(due)
    setTotal(due.length)
    setFlipped(false)
    // The queue is fixed when the session opens, so grading does not reshuffle it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])
  const card = queue[0]
  const grade = (g: ReviewGrade) => {
    review.mutate({ id: card.id, grade: g })
    setFlipped(false)
    // Cards marked "again" come back at the end of this session.
    setQueue((q) => (g === 'again' ? [...q.slice(1), schedule(card, g)] : q.slice(1)))
  }
  return (
    <Modal open={open} onClose={onClose} title="Flashcard review" description={card ? 'Answer from memory first, then turn the card.' : undefined}>
      {card ? (
        <>
          <div className="mb-4 flex items-center gap-3">
            <ProgressBar value={((total - queue.length) / total) * 100} label="Cards finished" className="flex-1" />
            <span className="text-[0.8125rem] font-medium text-slate-ink tabular-nums">{queue.length} left</span>
          </div>
          <FlipCard
            key={card.id + queue.length}
            flipped={flipped}
            onFlip={() => setFlipped((f) => !f)}
            className="h-64"
            front={
              <>
                <span className="text-[0.8125rem] text-slate-ink">{card.topic}</span>
                <span className="m-auto text-center text-xl leading-snug font-semibold">{card.front}</span>
                <span className="text-center text-[0.8125rem] text-slate-ink">Select to see the answer</span>
              </>
            }
            back={
              <>
                <span className="text-[0.8125rem] text-slate-ink">{card.topic}</span>
                <Markdown className="m-auto text-center text-[1.0625rem] [&_p]:m-0">{card.back}</Markdown>
              </>
            }
          />
          <div className="mt-5 min-h-16">
            {flipped ? (
              <div role="group" aria-label="How well did you remember it?" className="grid grid-cols-4 gap-2">
                {GRADES.map(({ grade: g, label, cls }) => (
                  <button key={g} type="button" onClick={() => grade(g)} className={`rounded-lg px-1 py-2.5 text-sm font-semibold transition-colors ${cls}`}>
                    {label}
                    <span className="block text-xs font-medium">{wait(schedule(card, g).intervalDays)}</span>
                  </button>
                ))}
              </div>
            ) : (
              <Button className="w-full" size="lg" onClick={() => setFlipped(true)}>
                Show answer
              </Button>
            )}
          </div>
        </>
      ) : (
        <EmptyState icon={PartyPopper} title={total ? 'Review finished' : 'Nothing is due today'} body={total ? `You went through ${plural(total, 'card')}. Each one will return just before you would forget it.` : 'Cards come back here when it is time to see them again.'} action={<Button onClick={onClose}>Done</Button>} className="py-8" />
      )}
    </Modal>
  )
}
