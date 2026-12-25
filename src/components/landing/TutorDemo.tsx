import { AnimatePresence, motion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { Badge } from '@/components/ui/Badge'
import { LogoMark } from '@/components/ui/Logo'
import { useReducedMotionPref } from '@/hooks/useMedia'
import { cn } from '@/lib/cn'
import { DemoButton } from './DemoButton'
import { Section } from './Section'

const SAMPLES = [
  {
    ask: 'Why does a high learning rate break training?',
    explain: 'Each step moves against the gradient by an amount set by the learning rate. If the step is too long, it jumps past the lowest point and lands higher up the other side.',
    takeaway: 'If the loss bounces or grows, lower the learning rate first.',
    cite: ['Machine Learning Lecture Notes.pdf', 7],
  },
  {
    ask: 'Explain precision and recall with an example',
    explain: 'Picture a fishing net. Recall is how much of the shoal you caught. Precision is how much of the catch is fish rather than weeds. A bigger net raises one and lowers the other.',
    takeaway: 'Choose the one that matches the mistake you can least afford.',
    cite: ['Machine Learning Lecture Notes.pdf', 15],
  },
  {
    ask: 'What does yield do in Python?',
    explain: 'It hands back one value and pauses the function right there, with its variables intact. The next request picks up from the same line.',
    takeaway: 'Use it when the data is large or never ends.',
    cite: ['Python in Practice.pdf', 6],
  },
] as const

export function TutorDemo() {
  const [i, setI] = useState(0)
  const [chars, setChars] = useState(0)
  const reduced = useReducedMotionPref()
  const s = SAMPLES[i]
  const done = reduced || chars >= s.explain.length

  useEffect(() => {
    setChars(0)
    const t = setInterval(() => setChars((c) => c + 3), 24)
    const stop = setTimeout(() => clearInterval(t), 4000)
    return () => {
      clearInterval(t)
      clearTimeout(stop)
    }
  }, [i])

  return (
    <Section id="study-tools" title="A tutor that explains, then checks you followed">
      <div className="grid gap-8 lg:grid-cols-[1fr_1.35fr] lg:gap-12">
        <div>
          <p className="text-[1.0625rem] leading-relaxed text-slate-ink">
            Every answer separates the explanation from the example, the definitions and the part worth remembering. Pick a question to see the format.
          </p>
          <div className="mt-6 grid gap-2.5" role="group" aria-label="Sample questions">
            {SAMPLES.map((q, n) => (
              <button
                key={q.ask}
                type="button"
                aria-pressed={n === i}
                onClick={() => setI(n)}
                className={cn(
                  'rounded-lg border px-4 py-3.5 text-left font-medium transition-colors',
                  n === i ? 'border-teal bg-mint-soft text-teal-ink' : 'border-line-strong bg-white hover:border-teal/60',
                )}
              >
                {q.ask}
              </button>
            ))}
          </div>
          <DemoButton className="mt-6" to="/app/tutor">
            Ask your own question
          </DemoButton>
        </div>

        <div className="flex min-h-[410px] flex-col rounded-2xl border bg-white p-5 shadow-lift sm:p-7">
          <div className="mb-5 flex items-center justify-between border-b pb-4">
            <span className="flex items-center gap-2.5 font-semibold">
              <LogoMark className="size-7" /> AI Tutor
            </span>
            <Badge tone="gold">Scripted sample</Badge>
          </div>
          <AnimatePresence mode="wait">
            <motion.div key={i} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} className="grid gap-4">
              <p className="ml-auto max-w-[85%] rounded-xl rounded-br-xs bg-mint px-4 py-2.5">{s.ask}</p>
              <div>
                <h3 className="text-sm font-semibold text-teal-deep">Explanation</h3>
                <p className="mt-1.5 text-[1.0125rem] leading-relaxed">
                  <span className="sr-only">{s.explain}</span>
                  <span aria-hidden>
                    {done ? s.explain : s.explain.slice(0, chars)}
                    {!done && <span className="ml-0.5 inline-block h-4 w-0.5 translate-y-0.5 animate-blink bg-teal-deep" />}
                  </span>
                </p>
              </div>
              <motion.div animate={{ opacity: done ? 1 : 0 }} className="grid gap-4">
                <div className="rounded-lg bg-gold-soft px-4 py-3">
                  <h3 className="text-sm font-semibold text-gold-ink">Key takeaway</h3>
                  <p className="mt-0.5">{s.takeaway}</p>
                </div>
                <p className="flex flex-wrap items-center gap-2 text-[0.8125rem] text-slate-ink">
                  <span className="rounded-full bg-mint px-2.5 py-0.5 font-semibold text-teal-ink">Page {s.cite[1]}</span>
                  {s.cite[0]}
                </p>
              </motion.div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </Section>
  )
}
