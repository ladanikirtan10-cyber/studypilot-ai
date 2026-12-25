import { Bot, CalendarDays, FileSearch, LineChart, ListChecks, type LucideIcon, NotebookPen } from 'lucide-react'
import { ProgressBar } from '@/components/ui/Progress'
import { Section } from './Section'

const LIST: { icon: LucideIcon; title: string; body: string }[] = [
  { icon: NotebookPen, title: 'Smart notes', body: 'Summaries, definitions and formulas pulled out of any chapter, ready to edit and export.' },
  { icon: ListChecks, title: 'Quizzes that explain', body: 'Four question types, a timer if you want one, and a reason behind every answer.' },
  { icon: CalendarDays, title: 'A planner that adapts', body: 'Sessions are placed around your exam dates and shift toward the topics you find hardest.' },
  { icon: Bot, title: 'A study agent', body: 'Describe the exam. It searches your documents, finds weak spots, writes a quiz and drafts a plan.' },
]

export function Features() {
  return (
    <Section
      id="features"
      title="Everything you study, in one connected place"
      intro="Upload a chapter once. The tutor, notes, quizzes and planner all work from the same source, so nothing has to be copied from tool to tool."
    >
      <div className="grid gap-5 lg:grid-cols-12">
        <article className="relative overflow-hidden rounded-2xl border bg-gradient-to-br from-mint-soft to-white p-6 shadow-rest sm:p-8 lg:col-span-7">
          <FileSearch className="size-6 text-teal-deep" aria-hidden />
          <h3 className="mt-4 text-xl font-semibold tracking-[-0.01em]">Answers that show their source</h3>
          <p className="mt-2 max-w-md text-slate-ink">
            Retrieval finds the relevant passages first, then the answer is built on them. Every citation opens the exact page.
          </p>
          <div className="mt-7 grid gap-3 rounded-xl border bg-white p-4 shadow-rest sm:ml-auto sm:w-[88%]">
            <p className="font-read text-[0.95rem] leading-relaxed">
              Without non-linear activations, a stack of layers is equivalent to a{' '}
              <mark className="rounded-xs bg-[#fbecc6] px-0.5">single linear transformation</mark>.
            </p>
            <p className="flex flex-wrap items-center gap-2 text-[0.8125rem] text-slate-ink">
              <span className="rounded-full bg-mint px-2.5 py-0.5 font-semibold text-teal-ink">Page 3</span>
              Deep Learning Foundations.pdf
            </p>
          </div>
        </article>

        <article className="rounded-2xl border bg-gradient-to-br from-gold-soft to-white p-6 shadow-rest sm:p-8 lg:col-span-5">
          <LineChart className="size-6 text-gold-ink" aria-hidden />
          <h3 className="mt-4 text-xl font-semibold tracking-[-0.01em]">See what needs work</h3>
          <p className="mt-2 text-slate-ink">Mastery updates after each quiz and points at the gaps, not just the score.</p>
          <ul className="mt-7 grid gap-4">
            {([['Python', 86], ['Machine Learning', 74], ['Deep Learning', 46]] as const).map(([k, v]) => (
              <li key={k}>
                <div className="mb-1.5 flex justify-between text-sm">
                  <span className="font-medium">{k}</span>
                  <span className="font-semibold tabular-nums">{v}%</span>
                </div>
                <ProgressBar value={v} label={`${k} mastery`} tone={v < 50 ? 'gold' : 'teal'} />
              </li>
            ))}
          </ul>
        </article>
      </div>

      <ul className="mt-12 grid gap-x-8 gap-y-9 sm:grid-cols-2 lg:grid-cols-4">
        {LIST.map(({ icon: Icon, title, body }) => (
          <li key={title}>
            <Icon className="size-5.5 text-teal-deep" aria-hidden />
            <h3 className="mt-3 font-semibold">{title}</h3>
            <p className="mt-1.5 text-[0.9375rem] leading-relaxed text-slate-ink">{body}</p>
          </li>
        ))}
      </ul>
    </Section>
  )
}
