import {
  ArrowRight,
  Atom,
  BookOpen,
  Brain,
  FileText,
  Layers,
  LineChart,
  MessageCircle,
  NotebookPen,
  Share2,
  Sparkles,
  type LucideIcon,
} from 'lucide-react'
import type { ReactNode } from 'react'
import type { NetworkLink, NetworkNode } from '@/components/three/BrainVisualization'
import { BrainVisualization } from '@/components/three/scenes'
import { ButtonLink } from '@/components/ui/Button'
import { useMediaQuery } from '@/hooks/useMedia'
import { cn } from '@/lib/cn'
import { DemoButton } from './DemoButton'
import { FloatingInfoCard } from './FloatingInfoCard'

// Positions are percentages of the illustration frame, shared by the HTML cards
// and the WebGL lines so the two layers always meet.
const NODES: NetworkNode[] = [
  { at: [28.5, 43], size: 0.15, tone: 'teal' },
  { at: [32.5, 86], size: 0.3, tone: 'gold' },
  { at: [30.5, 27], size: 0.09, tone: 'gold' },
  { at: [68.8, 24], size: 0.12, tone: 'mint' },
  { at: [71.5, 45], size: 0.12, tone: 'gold' },
  { at: [78, 57], size: 0.25, tone: 'gold' },
  { at: [69, 83], size: 0.14, tone: 'teal' },
]
const LINKS: NetworkLink[] = [
  { from: [16, 21], to: [28.5, 43], tone: 'teal' },
  { from: [28.5, 43], to: [32.5, 86], tone: 'teal' },
  { from: [28.5, 43], to: [42, 47], tone: 'teal' },
  { from: [12, 57], to: [28.5, 43], tone: 'gold' },
  { from: [14, 85], to: [32.5, 86], tone: 'gold' },
  { from: [32.5, 86], to: [46, 62], tone: 'teal' },
  { from: [30.5, 27], to: [42, 40], tone: 'gold' },
  { from: [16, 20], to: [30.5, 27], tone: 'gold' },
  { from: [84, 16], to: [68.8, 24], tone: 'teal' },
  { from: [68.8, 24], to: [58, 40], tone: 'gold' },
  { from: [68.8, 24], to: [71.5, 45], tone: 'teal' },
  { from: [71.5, 45], to: [58, 50], tone: 'gold' },
  { from: [71.5, 45], to: [78, 57], tone: 'gold' },
  { from: [78, 57], to: [91, 51], tone: 'teal' },
  { from: [78, 57], to: [69, 83], tone: 'teal' },
  { from: [69, 83], to: [56, 62], tone: 'gold' },
  { from: [69, 83], to: [86, 86], tone: 'gold' },
]

const CHIPS: { icon: LucideIcon; at: string; delay: number; tone: string }[] = [
  { icon: BookOpen, at: 'left-[33.5%] top-[7%]', delay: 1, tone: 'text-teal-deep' },
  { icon: Atom, at: 'left-[63%] top-[4%]', delay: 3, tone: 'text-[#b98236]' },
  { icon: LineChart, at: 'left-[82%] top-[34%]', delay: 5, tone: 'text-teal-deep' },
  { icon: Brain, at: 'left-[58%] top-[90%]', delay: 2, tone: 'text-[#b98236]' },
]

function Lines({ widths }: { widths: number[] }) {
  return (
    <span className="grid gap-1.5" aria-hidden>
      {widths.map((w, i) => (
        <span key={i} className="flex items-center gap-2">
          <span className="size-1.5 shrink-0 rounded-full bg-teal" />
          <span className="h-1.5 rounded-full bg-[#d8e3df]" style={{ width: `${w}%` }} />
        </span>
      ))}
    </span>
  )
}

const small = 'block text-xs leading-snug text-slate-ink'

const CARDS: {
  title: string
  icon: LucideIcon
  href: string
  place: string
  tilt: [number, number, number]
  delay: number
  stacked?: boolean
  body: ReactNode
}[] = [
  {
    title: 'AI Tutor',
    icon: MessageCircle,
    href: '#study-tools',
    place: 'lg:left-[1.5%] lg:top-[4%] lg:w-[238px]',
    tilt: [4, 14, -4],
    delay: 0,
    body: (
      <span className="grid gap-1.5">
        <span className="block rounded-md rounded-br-xs bg-mint px-2.5 py-1.5 text-xs leading-snug">Break down backpropagation for me</span>
        <span className="block rounded-md rounded-bl-xs border bg-white px-2.5 py-1.5 text-xs leading-snug">
          Picture a complaint passed back through a kitchen, one cook at a time.
        </span>
        <span className={cn(small, 'mt-0.5')}>Ask questions, get intelligent explanations.</span>
      </span>
    ),
  },
  {
    title: 'AI-Generated Notes',
    icon: NotebookPen,
    href: '#flashcards',
    place: 'lg:left-0 lg:top-[45%] lg:w-[196px]',
    tilt: [0, 16, 2],
    delay: 2.4,
    body: (
      <span className="grid gap-2">
        <span className="block rounded-sm bg-gold-soft px-2 py-1.5 font-read text-xs leading-snug">
          <b className="font-semibold">Loss:</b> how wrong the model is, as one number.
        </span>
        <span className={small}>Automatic summaries and important definitions.</span>
      </span>
    ),
  },
  {
    title: 'Learning Progress',
    icon: LineChart,
    href: '#analytics',
    place: 'lg:left-[2.5%] lg:top-[76%] lg:w-[226px]',
    tilt: [-4, 14, -5],
    delay: 4.1,
    body: (
      <span className="grid gap-2">
        <span className="flex items-baseline justify-between text-xs">
          <span className="font-semibold">Topic mastery</span>
          <span className="font-semibold text-teal-deep">92%</span>
        </span>
        <span className="block h-2 overflow-hidden rounded-full bg-line">
          <span className="block h-full w-[92%] rounded-full bg-gradient-to-r from-teal-deep to-teal" />
        </span>
        <span className={small}>Study performance, topic by topic.</span>
      </span>
    ),
  },
  {
    title: 'Smart Flashcards',
    icon: Layers,
    href: '#flashcards',
    place: 'lg:right-[2.5%] lg:top-[3%] lg:w-[222px]',
    tilt: [4, -14, 4],
    delay: 1.3,
    stacked: true,
    body: (
      <span className="grid gap-2">
        <span className="block rounded-md border bg-white px-2.5 py-2 font-read text-[0.8125rem] leading-snug">What does an activation function add to a network?</span>
        <span className={small}>Active recall with spaced repetition.</span>
      </span>
    ),
  },
  {
    title: 'Knowledge Graph',
    icon: Share2,
    href: '#knowledge-graph',
    place: 'lg:right-0 lg:top-[43%] lg:w-[190px]',
    tilt: [0, -16, -2],
    delay: 3.2,
    body: (
      <span className="grid gap-2">
        <svg viewBox="0 0 160 52" className="w-full" aria-hidden>
          <g stroke="#7fcabf" strokeWidth="1.4">
            <path d="M22 34 62 14M62 14l42 24M104 38l38-24M22 34l82 4M62 14l80 0" />
          </g>
          {[[22, 34, 6], [62, 14, 8], [104, 38, 7], [142, 14, 6]].map(([x, y, r], i) => (
            <circle key={i} cx={x} cy={y} r={r} fill={i % 2 ? '#e8c98b' : '#32b6a5'} stroke="#fff" strokeWidth="2" />
          ))}
        </svg>
        <span className={small}>Connected concepts and visual learning paths.</span>
      </span>
    ),
  },
  {
    title: 'Smart Summary',
    icon: FileText,
    href: '#study-tools',
    place: 'lg:right-[2.5%] lg:top-[76%] lg:w-[222px]',
    tilt: [-4, -14, 4],
    delay: 5,
    body: (
      <span className="grid gap-2.5">
        <Lines widths={[82, 66, 74]} />
        <span className={small}>Key concepts and important takeaways.</span>
      </span>
    ),
  },
]

export function Hero() {
  const wide = useMediaQuery('(min-width: 1024px)')
  return (
    <section className="relative overflow-hidden pt-28 pb-14 sm:pt-32 lg:pb-20">
      <div
        aria-hidden
        className="absolute inset-0 -z-10 bg-[radial-gradient(60%_50%_at_0%_78%,#dff4ee_0%,transparent_70%),radial-gradient(46%_48%_at_100%_18%,#fbeedd_0%,transparent_72%),radial-gradient(40%_40%_at_78%_92%,#e5f1f5_0%,transparent_75%)]"
      />
      <div className="mx-auto max-w-[1120px] px-5 text-center">
        <p className="inline-flex items-center gap-2 rounded-full border border-[#cfe6d9] bg-gradient-to-r from-mint to-[#fbeed6] px-3.5 py-1.5 text-[0.8125rem] font-medium text-[#5d5426]">
          <Sparkles className="size-3.5 text-teal-deep" aria-hidden />
          Introducing StudyPilot AI
        </p>
        <h1 className="mt-4 text-[clamp(2.05rem,5.1vw,3.65rem)] leading-[1.08] font-bold tracking-[-0.035em]">
          Your Personal 3D AI Study Copilot.
          <span className="headline-ink block pb-1.5">Master Any Subject. Learn Smarter.</span>
        </h1>
        <p className="mx-auto mt-3 max-w-[41rem] text-[clamp(1rem,1.4vw,1.125rem)] leading-relaxed text-slate-ink">
          Transform your lectures, research papers and textbooks into interactive knowledge maps, smart notes, flashcards and personalized AI tutoring.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <ButtonLink to="/signup" size="lg" iconRight={ArrowRight}>
            Start Learning Free
          </ButtonLink>
          <DemoButton size="lg" variant="secondary">
            Explore Live Demo
          </DemoButton>
        </div>
      </div>

      <div className="relative mx-auto mt-2 max-w-[1240px] px-5 lg:-mt-1 lg:h-[600px] lg:px-0">
        <BrainVisualization
          className="h-[300px] sm:h-[400px] lg:absolute lg:inset-0 lg:h-full"
          nodes={wide ? NODES : []}
          links={wide ? LINKS : []}
          lite={!wide}
          scale={wide ? 1.8 : 1.62}
        />
        {CHIPS.map(({ icon: Icon, at, delay, tone }) => (
          <span
            key={at}
            aria-hidden
            className={cn('glass absolute hidden size-10 animate-drift place-items-center rounded-md shadow-float lg:grid', at, tone)}
            style={{ animationDelay: `${-delay}s` }}
          >
            <Icon className="size-5" />
          </span>
        ))}
        <div className="grid gap-3 min-[480px]:grid-cols-2 md:grid-cols-3 lg:block">
          {CARDS.map(({ body, place, ...c }) => (
            <FloatingInfoCard key={c.title} {...c} className={cn('lg:absolute', place)}>
              {body}
            </FloatingInfoCard>
          ))}
        </div>
      </div>
    </section>
  )
}
