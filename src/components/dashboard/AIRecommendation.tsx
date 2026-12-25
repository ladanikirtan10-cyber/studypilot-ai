import { Lightbulb } from 'lucide-react'
import { useState } from 'react'
import { Button, ButtonLink } from '@/components/ui/Button'
import type { AnalyticsReport } from '@/types'

export function AIRecommendation({ insights }: { insights: AnalyticsReport['insights'] }) {
  const [i, setI] = useState(0)
  const item = insights[i % Math.max(1, insights.length)]
  return (
    <section aria-label="Recommendation" className="relative flex flex-col overflow-hidden rounded-xl border border-[#ecdcb6] bg-[linear-gradient(140deg,#fbf4e4,#fffdf8_55%,#eff9f6)] p-5 shadow-rest sm:p-6">
      <div className="flex items-center gap-3">
        <span className="grid size-10 place-items-center rounded-md bg-white text-gold-ink shadow-rest">
          <Lightbulb className="size-5" aria-hidden />
        </span>
        <h2 className="text-[1.0625rem] font-semibold">Recommended for you</h2>
      </div>
      {item ? (
        <>
          <h3 className="mt-5 text-lg leading-snug font-semibold tracking-[-0.01em]">{item.title}</h3>
          <p className="mt-2 leading-relaxed text-slate-ink">{item.body}</p>
          <div className="mt-auto flex flex-wrap gap-2 pt-5">
            <ButtonLink to={item.action.to}>{item.action.label}</ButtonLink>
            {insights.length > 1 && (
              <Button variant="ghost" onClick={() => setI((n) => (n + 1) % insights.length)}>
                Show another
              </Button>
            )}
          </div>
        </>
      ) : (
        <>
          <p className="mt-5 leading-relaxed text-slate-ink">Finish a quiz and recommendations based on your results will appear here.</p>
          <ButtonLink to="/app/quiz" className="mt-5 self-start">
            Take a quiz
          </ButtonLink>
        </>
      )}
    </section>
  )
}
