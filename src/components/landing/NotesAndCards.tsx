import { ArrowRight } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { FlipCard } from '@/components/ui/FlipCard'
import { conceptById } from '@/services/mock/seed/concepts'
import { Section } from './Section'

const DECK = ['neural-networks', 'hash-tables', 'bayes', 'generators', 'attention'].map((id) => conceptById.get(id)!)

export function NotesAndCards() {
  const [n, setN] = useState(0)
  const [flipped, setFlipped] = useState(false)
  const c = DECK[n]
  return (
    <Section
      id="flashcards"
      title="Read it once, remember it for the exam"
      intro="Notes give you the short version. Flashcards bring each idea back just before you would forget it."
      className="bg-gradient-to-b from-transparent via-peach-soft/70 to-transparent"
    >
      <div className="grid items-start gap-8 lg:grid-cols-[1.25fr_1fr] lg:gap-12">
        <article className="rounded-2xl border bg-white p-6 shadow-lift sm:p-9" aria-label="Sample generated notes">
          <h3 className="font-read text-2xl font-semibold tracking-[-0.01em]">Backpropagation</h3>
          <p className="mt-1 text-[0.8125rem] text-slate-ink">Sample notes from Deep Learning Foundations, chapter 2</p>
          <div className="mt-5 font-read text-[1.0125rem] leading-[1.75]">
            <p>
              Training needs to know how much each weight contributed to the error. Backpropagation works that out in{' '}
              <mark className="rounded-xs bg-[#fbecc6] px-0.5">one backward sweep</mark>, applying the chain rule from the last layer to the first.
            </p>
            <div className="my-5 rounded-lg bg-mint-soft px-5 py-4">
              <p className="font-sans text-sm font-semibold text-teal-ink">Definition</p>
              <p>
                <strong>Vanishing gradient:</strong> gradients that shrink toward zero as they travel to early layers.
              </p>
            </div>
            <ul className="grid list-disc gap-1.5 pl-5 marker:text-teal-deep">
              <li>Backpropagation computes gradients. The optimizer does the updating.</li>
              <li>Each layer reuses the gradient from the layer after it.</li>
            </ul>
          </div>
        </article>

        <div>
          <FlipCard
            className="h-[310px]"
            flipped={flipped}
            onFlip={() => setFlipped((f) => !f)}
            front={
              <>
                <span className="text-sm text-slate-ink">{c.subject}</span>
                <span className="my-auto font-read text-[1.6rem] leading-snug font-medium">What is {c.name === 'Bayesian reasoning' ? 'Bayesian reasoning' : `the idea behind ${c.name.toLowerCase()}`}?</span>
                <span className="text-sm font-semibold text-teal-deep">Turn over</span>
              </>
            }
            back={
              <>
                <span className="text-sm text-slate-ink">{c.name}</span>
                <span className="my-auto font-read text-[1.15rem] leading-relaxed">{c.definition}</span>
                <span className="text-sm font-semibold text-teal-deep">Turn back</span>
              </>
            }
          />
          <div className="mt-5 flex items-center justify-between">
            <span className="text-sm text-slate-ink">
              Card {n + 1} of {DECK.length}
            </span>
            <Button
              variant="secondary"
              iconRight={ArrowRight}
              onClick={() => {
                setFlipped(false)
                setTimeout(() => setN((x) => (x + 1) % DECK.length), flipped ? 160 : 0)
              }}
            >
              Next card
            </Button>
          </div>
        </div>
      </div>
    </Section>
  )
}
