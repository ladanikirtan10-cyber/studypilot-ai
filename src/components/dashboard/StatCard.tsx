import { ArrowDownRight, ArrowUpRight, type LucideIcon, Minus } from 'lucide-react'
import { cn } from '@/lib/cn'

const tones = { teal: 'bg-mint text-teal-ink', gold: 'bg-gold-soft text-gold-ink', sky: 'bg-sky text-[#2a5568]', peach: 'bg-[#fbe9da] text-[#87501f]' }

export function StatCard({ label, value, unit, icon: Icon, detail, trend, trendLabel, tone }: { label: string; value: string | number; unit?: string; icon: LucideIcon; detail: string; trend: number; trendLabel: string; tone: keyof typeof tones }) {
  const Trend = trend > 0 ? ArrowUpRight : trend < 0 ? ArrowDownRight : Minus
  return (
    <article className="group rounded-xl border bg-white p-5 shadow-rest transition-[box-shadow,transform] duration-300 hover:-translate-y-0.5 hover:shadow-lift">
      <div className="flex items-start justify-between gap-3">
        <h3 className="text-sm font-medium text-slate-ink">{label}</h3>
        <span className={cn('grid size-10 place-items-center rounded-md transition-transform duration-300 group-hover:-rotate-6', tones[tone])}>
          <Icon className="size-5" aria-hidden />
        </span>
      </div>
      <p className="mt-1 text-[2.1rem] leading-none font-bold tracking-[-0.035em]">
        {value}
        {unit && <span className="ml-1.5 text-base font-semibold tracking-normal text-slate-ink">{unit}</span>}
      </p>
      <p className="mt-3.5 flex flex-wrap items-center gap-x-1.5 text-[0.8125rem]">
        <span className={cn('inline-flex items-center gap-0.5 font-semibold', trend > 0 ? 'text-success-ink' : trend < 0 ? 'text-error-ink' : 'text-slate-ink')}>
          <Trend className="size-3.5" aria-hidden />
          {trendLabel}
        </span>
        <span className="text-slate-ink">{detail}</span>
      </p>
    </article>
  )
}
