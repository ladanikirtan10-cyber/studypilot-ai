import { type ComponentType, lazy, Suspense } from 'react'
import { cn } from '@/lib/cn'

/** Three.js loads after the page text, into a box that already has its final size. */
function scene<P extends { className?: string }>(load: () => Promise<ComponentType<P>>) {
  const Inner = lazy(() => load().then((c) => ({ default: c }))) as unknown as ComponentType<P>
  return function Scene(props: P) {
    return (
      <Suspense fallback={<div className={cn('relative', props.className)} />}>
        <Inner {...props} />
      </Suspense>
    )
  }
}

export const BrainVisualization = scene(() => import('./BrainVisualization').then((m) => m.BrainVisualization))
export const StudyBook = scene(() => import('./StudyBook').then((m) => m.StudyBook))
export const KnowledgeGraph = scene(() => import('./KnowledgeGraph').then((m) => m.KnowledgeGraph))
