import { Line, OrbitControls } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { type RefObject, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useMediaQuery } from '@/hooks/useMedia'
import { cn } from '@/lib/cn'
import { Crystal, type CrystalTone } from './Crystal'
import { FitWidth } from './FitWidth'
import { SceneFrame } from './SceneFrame'
import { StudioLight } from './StudioLight'

export interface GraphNode {
  id: string
  label: string
  position: [number, number, number]
  size?: number
  tone: CrystalTone
}
export interface GraphEdge {
  from: string
  to: string
}

interface KnowledgeGraphProps {
  nodes: GraphNode[]
  edges: GraphEdge[]
  selected: string | null
  onSelect: (id: string) => void
  className?: string
}

function Halo({ position, size }: { position: [number, number, number]; size: number }) {
  const ref = useRef<THREE.Mesh>(null)
  useFrame(({ camera, clock }) => {
    if (!ref.current) return
    ref.current.quaternion.copy(camera.quaternion)
    ref.current.scale.setScalar(size * (1.65 + Math.sin(clock.elapsedTime * 2) * 0.07))
  })
  return (
    <mesh ref={ref} position={position}>
      <ringGeometry args={[0.93, 1, 48]} />
      <meshBasicMaterial color="#237f78" transparent opacity={0.8} side={THREE.DoubleSide} />
    </mesh>
  )
}

type LabelRefs = RefObject<Map<string, HTMLButtonElement>>

/** Moves the HTML labels to sit under their crystals, inside the frame and clear of each other. */
function LabelTracker({ nodes, labels }: { nodes: GraphNode[]; labels: LabelRefs }) {
  const v = useMemo(() => new THREE.Vector3(), [])
  useFrame(({ camera, size }) => {
    const placed: { x: number; y: number; w: number; h: number }[] = []
    for (const n of nodes) {
      const el = labels.current.get(n.id)
      if (!el) continue
      v.set(n.position[0], n.position[1] - (n.size ?? 0.2) - 0.13, n.position[2]).project(camera)
      const w = el.offsetWidth
      const h = el.offsetHeight
      const x = THREE.MathUtils.clamp((v.x * 0.5 + 0.5) * size.width, w / 2 + 6, size.width - w / 2 - 6)
      let y = (0.5 - v.y * 0.5) * size.height
      for (const p of placed) if (Math.abs(p.x - x) < (p.w + w) / 2 + 2 && Math.abs(p.y - y) < (p.h + h) / 2 + 2) y = p.y + (p.h + h) / 2 + 2
      y = Math.min(y, size.height - h / 2 - 6)
      placed.push({ x, y, w, h })
      el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%)`
      el.style.visibility = 'visible'
    }
  })
  return null
}

function Graph({ nodes, edges, selected, onSelect, animate }: Omit<KnowledgeGraphProps, 'className'> & { animate: boolean }) {
  const byId = useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes])
  return (
    <group>
      {edges.map((e) => {
        const a = byId.get(e.from)
        const b = byId.get(e.to)
        if (!a || !b) return null
        const lit = selected === e.from || selected === e.to
        return (
          <Line
            key={`${e.from}-${e.to}`}
            points={[a.position, b.position]}
            color={lit ? '#d39a3c' : '#6fc4b8'}
            lineWidth={lit ? 2.4 : 1.2}
            transparent
            opacity={lit ? 0.95 : 0.55}
          />
        )
      })}
      {nodes.map((n, i) => {
        const active = n.id === selected
        const size = n.size ?? 0.2
        return (
          <group key={n.id}>
            <group
              onClick={(ev) => {
                ev.stopPropagation()
                onSelect(n.id)
              }}
              onPointerOver={() => (document.body.style.cursor = 'pointer')}
              onPointerOut={() => (document.body.style.cursor = '')}
            >
              <Crystal position={n.position} size={size} tone={n.tone} phase={i * 0.29} animate={animate} />
            </group>
            {active && <Halo position={n.position} size={size} />}
          </group>
        )
      })}
    </group>
  )
}

const FOV = 36

export function KnowledgeGraph({ className, nodes, ...rest }: KnowledgeGraphProps) {
  const narrow = useMediaQuery('(max-width: 639px)')
  // Top to bottom, so labels settle downward. Phones trade width for height.
  const placed = useMemo(
    () => nodes.map((n): GraphNode => ({ ...n, position: [n.position[0], n.position[1] * (narrow ? 1.5 : 1), n.position[2]] })).sort((a, b) => b.position[1] - a.position[1]),
    [nodes, narrow],
  )
  const graph = { ...rest, nodes: placed }
  const fine = useMediaQuery('(pointer: fine)')
  const { edges, selected } = graph
  const labels: LabelRefs = useRef(new Map<string, HTMLButtonElement>())
  const near = useMemo(() => {
    const s = new Set<string>()
    if (!selected) return s
    for (const e of edges) {
      if (e.from === selected) s.add(e.to)
      if (e.to === selected) s.add(e.from)
    }
    return s
  }, [edges, selected])

  return (
    <SceneFrame
      className={className}
      interactive
      label="Knowledge graph. Choose a concept to see what it connects to."
      camera={{ position: [0, 0.2, 7.4], fov: FOV }}
      overlay={
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          {graph.nodes.map((n) => (
            <button
              key={n.id}
              type="button"
              ref={(el) => {
                if (el) labels.current.set(n.id, el)
                else labels.current.delete(n.id)
              }}
              style={{ visibility: 'hidden' }}
              onClick={() => graph.onSelect(n.id)}
              aria-pressed={n.id === selected}
              className={cn(
                'pointer-events-auto absolute top-0 left-0 rounded-full border px-2 py-0.5 text-[0.6875rem] font-semibold transition-colors max-sm:w-max max-sm:max-w-24 max-sm:rounded-lg max-sm:leading-tight sm:whitespace-nowrap sm:px-2.5 sm:py-1 sm:text-xs',
                n.id === selected
                  ? 'z-10 border-teal-deep bg-teal-deep text-white'
                  : near.has(n.id)
                    ? 'border-gold bg-gold-soft text-ink'
                    : 'border-line bg-white/90 text-ink hover:border-teal',
              )}
            >
              {n.label}
            </button>
          ))}
        </div>
      }
      fallback={
        <div className="flex h-full flex-wrap content-center justify-center gap-2 p-6">
          {graph.nodes.map((n) => (
            <button
              key={n.id}
              type="button"
              aria-pressed={graph.selected === n.id}
              onClick={() => graph.onSelect(n.id)}
              className={cn(
                'rounded-full border px-3 py-1.5 text-sm font-semibold',
                graph.selected === n.id ? 'border-teal-deep bg-teal-deep text-white' : 'border-line bg-white',
              )}
            >
              {n.label}
            </button>
          ))}
        </div>
      }
    >
      {({ animate }) => (
        <>
          <FitWidth width={5.7} fov={FOV} />
          <StudioLight />
          <Graph {...graph} animate={animate} />
          <LabelTracker nodes={graph.nodes} labels={labels} />
          {/* Touch keeps page scrolling; rotation is a pointer-only extra. */}
          {fine && (
            <OrbitControls
              enableZoom={false}
              enablePan={false}
              minPolarAngle={1.1}
              maxPolarAngle={2}
              minAzimuthAngle={-0.7}
              maxAzimuthAngle={0.7}
              rotateSpeed={0.5}
            />
          )}
        </>
      )}
    </SceneFrame>
  )
}
