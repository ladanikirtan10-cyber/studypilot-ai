import { AnimatePresence, motion } from 'framer-motion'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useState } from 'react'
import { StudyBook } from '@/components/three/scenes'
import { IconButton } from '@/components/ui/Button'
import { cn } from '@/lib/cn'
import { Section } from './Section'

const STEPS = [
  ['Add your material', 'Drop in a textbook chapter, lecture notes or a research paper. PDF, text and Markdown files all work.'],
  ['It gets read and indexed', 'The text is split by page and matched to concepts, so every later answer can point back to where it came from.'],
  ['Study it your way', 'Ask the tutor, read generated notes, or turn the chapter into flashcards and a quiz.'],
  ['See what to revise next', 'Results feed your mastery map, and the planner schedules what you are closest to forgetting.'],
] as const

export function HowItWorks() {
  const [step, setStep] = useState(0)
  return (
    <Section
      id="how-it-works"
      title="Open a book. Turn it into understanding."
      intro="Four steps from a file on your laptop to a plan for the week. Turn the pages to follow one chapter through."
      className="bg-gradient-to-b from-transparent via-mint-soft/80 to-transparent"
    >
      <div className="grid items-start gap-8 lg:grid-cols-[1fr_1.5fr]">
        <ol className="order-2 grid gap-1.5 lg:order-1">
          {STEPS.map(([title, body], i) => {
            const on = i === step
            return (
              <li key={title}>
                <button
                  type="button"
                  aria-expanded={on}
                  onClick={() => setStep(i)}
                  className={cn(
                    'flex w-full gap-4 rounded-xl border p-4 text-left transition-[background-color,border-color,box-shadow] duration-300',
                    on ? 'border-line bg-white shadow-lift' : 'border-transparent hover:bg-white/70',
                  )}
                >
                  <span
                    className={cn(
                      'grid size-8 shrink-0 place-items-center rounded-full text-sm font-bold transition-colors',
                      on ? 'bg-teal-deep text-white' : 'bg-mint text-teal-ink',
                    )}
                  >
                    {i + 1}
                  </span>
                  <span className="min-w-0 pt-1">
                    <span className="block font-semibold">{title}</span>
                    <AnimatePresence initial={false}>
                      {on && (
                        <motion.span
                          className="block overflow-hidden text-[0.9375rem] leading-relaxed text-slate-ink"
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.28 }}
                        >
                          <span className="block pt-1.5">{body}</span>
                        </motion.span>
                      )}
                    </AnimatePresence>
                  </span>
                </button>
              </li>
            )
          })}
        </ol>
        <div className="order-1 lg:order-2">
          <StudyBook spread={step} className="h-[320px] sm:h-[460px] lg:-mt-24 lg:h-[500px]" />
          <div className="mt-1 flex items-center justify-center gap-3">
            <IconButton icon={ChevronLeft} label="Previous page" disabled={step === 0} onClick={() => setStep((s) => s - 1)} />
            <span className="min-w-20 text-center text-sm font-medium text-slate-ink" aria-live="polite">
              Step {step + 1} of {STEPS.length}
            </span>
            <IconButton icon={ChevronRight} label="Next page" disabled={step === STEPS.length - 1} onClick={() => setStep((s) => s + 1)} />
          </div>
        </div>
      </div>
    </Section>
  )
}
