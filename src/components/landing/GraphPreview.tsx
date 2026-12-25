import { AnimatePresence, motion } from 'framer-motion'
import { useMemo, useState } from 'react'
import { KnowledgeGraph } from '@/components/three/scenes'
import { Badge } from '@/components/ui/Badge'
import { conceptGraph } from '@/lib/graphLayout'
import { conceptById } from '@/services/mock/seed/concepts'
import { DemoButton } from './DemoButton'
import { Section } from './Section'

const TONE = { 'Machine Learning': 'teal', 'Deep Learning': 'gold', 'Artificial Intelligence': 'mint' } as const

export function GraphPreview() {
  const [id, setId] = useState('neural-networks')
  const graph = useMemo(() => conceptGraph((c) => TONE[conceptById.get(c)!.subject as keyof typeof TONE] ?? 'mint'), [])
  const c = conceptById.get(id)!
  const links = graph.edges.filter((e) => e.from === id || e.to === id).map((e) => (e.from === id ? e.to : e.from))

  return (
    <Section
      id="knowledge-graph"
      title="Follow an idea to everything it depends on"
      intro="Stuck on one concept? The cause is often one step back. Select a node to see what it connects to."
    >
      <div className="grid overflow-hidden rounded-2xl border bg-white shadow-lift lg:grid-cols-[1.75fr_1fr]">
        <KnowledgeGraph
          {...graph}
          selected={id}
          onSelect={setId}
          className="h-[420px] bg-[radial-gradient(70%_70%_at_50%_45%,#f0faf7,transparent)] sm:h-[520px]"
        />
        <div className="border-t bg-ivory/70 p-6 sm:p-8 lg:border-t-0 lg:border-l" aria-live="polite">
          <AnimatePresence mode="wait">
            <motion.div key={id} initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}>
              <Badge tone="teal">{c.subject}</Badge>
              <h3 className="mt-3 text-2xl font-semibold tracking-[-0.02em]">{c.name}</h3>
              <p className="mt-2.5 font-read leading-relaxed">{c.definition}</p>
              <h4 className="mt-6 text-sm font-semibold">Connects to</h4>
              <ul className="mt-2.5 flex flex-wrap gap-2">
                {links.map((l) => (
                  <li key={l}>
                    <button
                      type="button"
                      onClick={() => setId(l)}
                      className="rounded-full border border-line-strong bg-white px-3 py-1.5 text-[0.8125rem] font-semibold transition-colors hover:border-teal hover:bg-mint-soft"
                    >
                      {conceptById.get(l)!.name}
                    </button>
                  </li>
                ))}
              </ul>
            </motion.div>
          </AnimatePresence>
          <DemoButton variant="soft" className="mt-8" to="/app/analytics#map">
            See the full map in the demo
          </DemoButton>
        </div>
      </div>
    </Section>
  )
}
