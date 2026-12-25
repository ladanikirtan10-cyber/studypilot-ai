import { AnimatePresence, motion } from 'framer-motion'
import { ArrowRight, Check, Plus } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { BrainStill } from '@/components/three/BrainStill'
import { Badge } from '@/components/ui/Badge'
import { ButtonLink } from '@/components/ui/Button'
import { Segmented } from '@/components/ui/Field'
import { Logo } from '@/components/ui/Logo'
import { cn } from '@/lib/cn'
import { DemoButton } from './DemoButton'
import { Section } from './Section'

const QUOTES = [
  ['I stopped rereading chapters I already knew. The map showed me the two ideas that were actually holding me back.', 'Sample student', 'Computer science, second year'],
  ['Clicking a citation and landing on the exact page is what made me trust the answers.', 'Sample student', 'Preparing for a competitive exam'],
  ['Fifteen minutes of cards on the train did more for me than a Sunday of highlighting.', 'Sample learner', 'Teaching themselves to code'],
] as const

export function Testimonials() {
  return (
    <Section title="How studying could feel">
      <p className="-mt-6 mb-9">
        <Badge tone="gold">Sample content: illustrative quotes, not real customers</Badge>
      </p>
      <div className="grid gap-8 md:grid-cols-3 md:gap-10">
        {QUOTES.map(([q, who, what]) => (
          <figure key={q} className="flex flex-col border-t-2 border-gold pt-5">
            <blockquote className="flex-1 font-read text-[1.15rem] leading-relaxed">{q}</blockquote>
            <figcaption className="mt-5 text-sm">
              <span className="font-semibold">{who}</span>
              <span className="block text-slate-ink">{what}</span>
            </figcaption>
          </figure>
        ))}
      </div>
    </Section>
  )
}

const PLANS = [
  { name: 'Free', month: 0, year: 0, blurb: 'For trying it on one course.', cta: 'Start Learning Free', items: ['5 documents', '30 tutor questions a month', 'Flashcards and quizzes', 'Weekly planner'] },
  { name: 'Scholar', month: 9, year: 7, blurb: 'For a full semester of courses.', cta: 'Choose Scholar', items: ['Unlimited documents', 'Unlimited tutor questions', 'Knowledge graph and analytics', 'Study agent', 'Notes export'], featured: true },
  { name: 'Study group', month: 29, year: 23, blurb: 'For up to 6 people studying together.', cta: 'Choose Study group', items: ['Everything in Scholar', 'Shared library', 'Group quizzes', 'Combined progress view'] },
]

export function Pricing() {
  const [cycle, setCycle] = useState<'month' | 'year'>('year')
  return (
    <Section id="pricing" title="Start free. Upgrade when it earns it." intro="Prices shown are sample figures for this demo build. No payment is taken." align="center">
      <div className="mb-9 flex justify-center">
        <Segmented
          label="Billing period"
          value={cycle}
          onChange={setCycle}
          options={[
            { value: 'month', label: 'Monthly' },
            { value: 'year', label: 'Yearly, about 20% less' },
          ]}
        />
      </div>
      <div className="grid items-stretch gap-5 lg:grid-cols-3">
        {PLANS.map((p) => (
          <article
            key={p.name}
            className={cn(
              'flex flex-col rounded-2xl border p-6 sm:p-8',
              p.featured ? 'border-teal/50 bg-gradient-to-b from-mint-soft to-white shadow-float' : 'bg-white shadow-rest',
            )}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold">{p.name}</h3>
              {p.featured && <Badge tone="gold">Best for most students</Badge>}
            </div>
            <p className="mt-1 text-slate-ink">{p.blurb}</p>
            <p className="mt-6 flex items-baseline gap-1.5">
              <span className="text-[2.6rem] leading-none font-bold tracking-[-0.04em] tabular-nums">${p[cycle]}</span>
              <span className="text-sm text-slate-ink">{p.month ? `a month${cycle === 'year' ? ', billed yearly' : ''}` : 'forever'}</span>
            </p>
            <ul className="mt-6 mb-8 grid gap-2.5">
              {p.items.map((t) => (
                <li key={t} className="flex gap-2.5">
                  <Check className="mt-0.75 size-4 shrink-0 text-teal-deep" aria-hidden />
                  {t}
                </li>
              ))}
            </ul>
            <ButtonLink to={`/signup?plan=${encodeURIComponent(p.name)}`} variant={p.featured ? 'primary' : 'secondary'} className="mt-auto">
              {p.cta}
            </ButtonLink>
          </article>
        ))}
      </div>
    </Section>
  )
}

const FAQS = [
  ['Which files can I upload?', 'PDF, plain text and Markdown, up to 25 MB each. Scanned PDFs need a text layer, because there is no text recognition in this version.'],
  ['Where do the answers come from?', 'The tutor searches your indexed documents first and cites the pages it used. In this demo build a built-in retrieval engine writes the replies and labels them. No language model is involved until a backend is connected.'],
  ['Is my material private?', 'In demo mode your files are read inside your browser and stay there. Nothing is uploaded. You can export or erase everything in Settings.'],
  ['How does spaced repetition work here?', 'After each card you say how well you remembered it. Easy cards come back after longer and longer gaps, and difficult ones return within a day.'],
  ['Does it work on a phone?', 'Yes. Every page adapts to small screens, and the 3D scenes switch to a lighter model.'],
] as const

export function Faq() {
  const [open, setOpen] = useState<number | null>(0)
  return (
    <Section title="Questions people ask first">
      <div className="divide-y rounded-2xl border bg-white px-5 shadow-rest sm:px-7">
        {FAQS.map(([q, a], i) => (
          <div key={q}>
            <h3>
              <button type="button" aria-expanded={open === i} aria-controls={`faq-${i}`} onClick={() => setOpen(open === i ? null : i)} className="flex w-full items-center justify-between gap-4 py-5 text-left text-[1.0625rem] font-semibold">
                {q}
                <Plus className={cn('size-5 shrink-0 text-teal-deep transition-transform duration-300', open === i && 'rotate-45')} aria-hidden />
              </button>
            </h3>
            <AnimatePresence initial={false}>
              {open === i && (
                <motion.div id={`faq-${i}`} initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.25 }} className="overflow-hidden">
                  <p className="max-w-3xl pb-5 leading-relaxed text-slate-ink">{a}</p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        ))}
      </div>
    </Section>
  )
}

export function FinalCta() {
  return (
    <section className="px-5 py-14">
      <div className="relative mx-auto max-w-[1120px] overflow-hidden rounded-2xl border bg-[linear-gradient(115deg,#ddf5ee_0%,#f3faf6_45%,#fbeeda_100%)] shadow-lift">
        <div className="grid items-center gap-4 p-7 sm:p-12 md:grid-cols-[1.25fr_1fr]">
          <div>
            <h2 className="text-[clamp(1.8rem,3.6vw,2.7rem)] leading-[1.1] font-bold tracking-[-0.03em]">Bring the chapter you are stuck on.</h2>
            <p className="mt-4 max-w-md text-[1.0625rem] leading-relaxed text-slate-ink">Upload it, ask one question and see whether the answer helps. It takes about two minutes.</p>
            <div className="mt-7 flex flex-wrap gap-3">
              <ButtonLink to="/signup" size="lg" iconRight={ArrowRight}>
                Start Learning Free
              </ButtonLink>
              <DemoButton size="lg" variant="secondary">
                Explore Live Demo
              </DemoButton>
            </div>
          </div>
          <BrainStill className="mx-auto w-full max-w-[360px] md:-my-6" />
        </div>
      </div>
    </section>
  )
}

const FOOTER: [string, [string, string][]][] = [
  ['Product', [['Features', '#features'], ['How it works', '#how-it-works'], ['Knowledge Graph', '#knowledge-graph'], ['Pricing', '#pricing']]],
  ['Study tools', [['AI Tutor', '/app/tutor'], ['Smart Notes', '/app/notes'], ['Quiz Center', '/app/quiz'], ['Study Planner', '/app/planner']]],
  ['Account', [['Sign In', '/signin'], ['Create an account', '/signup'], ['Privacy in demo mode', '/privacy']]],
]

export function Footer() {
  return (
    <footer className="mt-10 border-t bg-white/70 px-5 pt-14 pb-10">
      <div className="mx-auto grid max-w-[1120px] gap-10 md:grid-cols-[1.6fr_1fr_1fr_1fr]">
        <div>
          <Logo />
          <p className="mt-4 max-w-xs text-slate-ink">Learn smarter. Understand deeper. Perform better.</p>
        </div>
        {FOOTER.map(([title, links]) => (
          <nav key={title} aria-label={title}>
            <h2 className="text-sm font-semibold">{title}</h2>
            <ul className="mt-3.5 grid gap-2.5 text-[0.9375rem]">
              {links.map(([label, to]) => (
                <li key={label}>
                  {to.startsWith('#') ? (
                    <a href={to} className="text-slate-ink hover:text-teal-deep">
                      {label}
                    </a>
                  ) : (
                    <Link to={to} className="text-slate-ink hover:text-teal-deep">
                      {label}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <p className="mx-auto mt-12 max-w-[1120px] border-t pt-6 text-[0.8125rem] text-slate-ink">
        © {new Date().getFullYear()} StudyPilot AI. Demo build with sample data. Brain surface derived from the MNI ICBM152 atlas.
      </p>
    </footer>
  )
}
