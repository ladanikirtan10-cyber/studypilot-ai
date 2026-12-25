import { Canvas, type CanvasProps } from '@react-three/fiber'
import { Component, type ReactNode, useEffect, useState } from 'react'
import { useInView, useReducedMotionPref } from '@/hooks/useMedia'
import { cn } from '@/lib/cn'

let webgl: boolean | null = null
export function hasWebGL(): boolean {
  if (webgl !== null) return webgl
  try {
    webgl = !!document.createElement('canvas').getContext('webgl2')
  } catch {
    webgl = false
  }
  return webgl
}

class SceneBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children
  }
}

interface SceneFrameProps extends Omit<CanvasProps, 'children' | 'fallback'> {
  children: (state: { animate: boolean }) => ReactNode
  /** Shown while loading, without WebGL, or if the scene throws. */
  fallback: ReactNode
  label: string
  /** HTML drawn over the canvas, only when the live scene is showing. */
  overlay?: ReactNode
  /** Set when the scene holds focusable controls. */
  interactive?: boolean
  className?: string
}

/** Canvas wrapper: renders only while on screen and degrades to a still image. */
export function SceneFrame({ children, fallback, label, overlay, interactive, className, ...canvas }: SceneFrameProps) {
  const { ref, inView } = useInView<HTMLDivElement>()
  const reduced = useReducedMotionPref()
  const [seen, setSeen] = useState(false)
  useEffect(() => {
    if (inView) setSeen(true)
  }, [inView])
  const stillOnly = document.documentElement.dataset.scene === 'still'

  return (
    <div ref={ref} className={cn('relative', className)} role={interactive ? 'group' : 'img'} aria-label={label}>
      {!hasWebGL() || stillOnly ? (
        fallback
      ) : (
        <SceneBoundary fallback={fallback}>
          {seen && (
            <Canvas
              flat
              dpr={[1, 1.75]}
              frameloop={!inView ? 'never' : reduced ? 'demand' : 'always'}
              gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
              style={{ position: 'absolute', inset: 0 }}
              {...canvas}
            >
              {children({ animate: !reduced })}
            </Canvas>
          )}
          {seen && overlay}
        </SceneBoundary>
      )}
    </div>
  )
}
