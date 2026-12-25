import type { GraphEdge, GraphNode } from '@/components/three/KnowledgeGraph'
import type { CrystalTone } from '@/components/three/Crystal'
import { CONCEPTS } from '@/services/mock/seed/concepts'

/** Hand-placed so labels stay readable from the default camera. */
const PLACES: Record<string, [number, number, number]> = {
  'neural-networks': [0, 0.55, 0.6],
  backpropagation: [-1.35, 1.2, 0.1],
  'gradient-descent': [-2.35, 0.3, -0.2],
  cnn: [0.75, 1.75, -0.3],
  attention: [1.75, 0.75, 0.2],
  regularization: [-1.5, -0.45, 0.5],
  'bias-variance': [-2.4, -1.1, 0],
  'model-evaluation': [-0.75, -1.65, 0.2],
  'decision-trees': [0.35, -0.75, -0.5],
  'knowledge-graphs': [2.4, -0.4, -0.2],
  bayes: [0.95, -1.8, 0.3],
  search: [2.2, -1.5, 0.2],
}

export function conceptGraph(toneFor: (conceptId: string) => CrystalTone): { nodes: GraphNode[]; edges: GraphEdge[] } {
  const shown = CONCEPTS.filter((c) => PLACES[c.id])
  const seen = new Set<string>()
  const edges: GraphEdge[] = []
  for (const c of shown)
    for (const r of c.related) {
      const key = [c.id, r].sort().join('|')
      if (!PLACES[r] || seen.has(key)) continue
      seen.add(key)
      edges.push({ from: c.id, to: r })
    }
  return {
    nodes: shown.map((c) => ({
      id: c.id,
      label: c.name,
      position: PLACES[c.id],
      size: 0.13 + c.related.length * 0.026,
      tone: toneFor(c.id),
    })),
    edges,
  }
}
