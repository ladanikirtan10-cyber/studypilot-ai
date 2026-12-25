import { Line } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { BrainMesh, useBrainGeometry } from './BrainMesh'
import { BrainStill } from './BrainStill'
import { Crystal, type CrystalTone } from './Crystal'
import { SceneFrame } from './SceneFrame'
import { StudioLight } from './StudioLight'

/** A point in the frame, as a percentage from the top-left corner. */
export type FramePoint = [x: number, y: number]

export interface NetworkNode {
  at: FramePoint
  size: number
  tone: CrystalTone
}
export interface NetworkLink {
  from: FramePoint
  to: FramePoint
  tone: 'teal' | 'gold'
}

const LINE = { teal: '#3aa99b', gold: '#d9ab58' }

function useProject() {
  const { width, height } = useThree((s) => s.viewport)
  return useMemo(
    () =>
      ([x, y]: FramePoint, z = 0) =>
        [(x / 100 - 0.5) * width, (0.5 - y / 100) * height, z] as [number, number, number],
    [width, height],
  )
}

function Pulse({ points, color, offset }: { points: [number, number, number][]; color: string; offset: number }) {
  const ref = useRef<THREE.Mesh>(null)
  const [a, b] = useMemo(() => points.map((p) => new THREE.Vector3(...p)), [points])
  useFrame(({ clock }) => {
    if (!ref.current) return
    const t = (clock.elapsedTime * 0.16 + offset) % 1
    ref.current.position.lerpVectors(a, b, t)
    ref.current.scale.setScalar(Math.sin(t * Math.PI))
  })
  return (
    <mesh ref={ref} renderOrder={5}>
      <sphereGeometry args={[0.028, 12, 12]} />
      <meshBasicMaterial color={color} />
    </mesh>
  )
}

function Orbit({
  radius,
  squash,
  tilt,
  color,
  width,
  arc = [0, 1],
  opacity = 0.7,
}: {
  radius: number
  squash: number
  tilt: [number, number, number]
  color: string
  width: number
  arc?: [number, number]
  opacity?: number
}) {
  const points = useMemo(
    () =>
      Array.from({ length: 129 }, (_, i) => {
        const a = (arc[0] + ((arc[1] - arc[0]) * i) / 128) * Math.PI * 2
        return new THREE.Vector3(Math.cos(a) * radius, 0, Math.sin(a) * radius * squash)
      }),
    [radius, squash, arc],
  )
  return (
    <group rotation={tilt}>
      <Line points={points} color={color} lineWidth={width} transparent opacity={opacity} renderOrder={6} />
    </group>
  )
}

const ARC_GOLD: [number, number] = [0.2, 0.62]
const ARC_TEAL: [number, number] = [0.02, 0.24]
const ARC_BACK: [number, number] = [0.62, 0.97]

function Brain({ lite, animate, scale }: { lite: boolean; animate: boolean; scale: number }) {
  const { geometry } = useBrainGeometry(lite)
  const ref = useRef<THREE.Group>(null)
  useFrame(({ clock, pointer }, delta) => {
    if (!animate || !ref.current) return
    const t = clock.elapsedTime
    const g = ref.current
    const k = 1 - Math.exp(-delta * 3)
    g.rotation.y += (0.26 + Math.sin(t * 0.28) * 0.1 + pointer.x * 0.2 - g.rotation.y) * k
    g.rotation.x += (0.12 - pointer.y * 0.09 - g.rotation.x) * k
    g.position.y = 0.06 + Math.sin(t * 0.75) * 0.05
  })
  return (
    <group ref={ref} rotation={[0.12, 0.26, 0]} position={[0, 0.06, 0]} scale={scale}>
      {geometry && <BrainMesh geometry={geometry} animate={animate} />}
    </group>
  )
}

function Network({ nodes, links, animate }: { nodes: NetworkNode[]; links: NetworkLink[]; animate: boolean }) {
  const project = useProject()
  const segments = useMemo(
    () => links.map((l) => ({ ...l, points: [project(l.from, -0.4), project(l.to, -0.4)] })),
    [links, project],
  )
  return (
    <>
      {segments.map((s, i) => (
        <group key={i}>
          <Line points={s.points} color={LINE[s.tone]} lineWidth={1.3} transparent opacity={0.6} renderOrder={0} />
          {animate && i % 2 === 0 && (
            <Pulse points={s.points} color={s.tone === 'teal' ? '#32b6a5' : '#e8ad55'} offset={i * 0.19} />
          )}
        </group>
      ))}
      {nodes.map((n, i) => (
        <Crystal key={i} position={project(n.at, 0.2)} size={n.size} tone={n.tone} animate={animate} phase={i * 0.37} />
      ))}
    </>
  )
}

interface BrainVisualizationProps {
  nodes?: NetworkNode[]
  links?: NetworkLink[]
  lite?: boolean
  scale?: number
  orbits?: boolean
  className?: string
}

export function BrainVisualization({
  nodes = [],
  links = [],
  lite = false,
  scale = 1.66,
  orbits = true,
  className,
}: BrainVisualizationProps) {
  return (
    <SceneFrame
      className={className}
      label="A translucent glass brain linked by fine lines to study cards and knowledge nodes"
      camera={{ position: [0, 0, 9], fov: 30 }}
      fallback={<BrainStill />}
    >
      {({ animate }) => (
        <>
          <StudioLight />
          <Brain lite={lite} animate={animate} scale={scale} />
          {orbits && (
            <group position={[0, -0.75, 0]} scale={scale / 1.66}>
              <Orbit radius={2.95} squash={0.8} tilt={[0.3, 0, 0.03]} color="#9fd9cf" width={1} opacity={0.75} />
              <Orbit radius={2.62} squash={0.78} tilt={[0.3, 0, 0.03]} color="#e3b560" width={2.2} arc={ARC_GOLD} />
              <Orbit radius={2.62} squash={0.78} tilt={[0.3, 0, 0.03]} color="#32b6a5" width={2.2} arc={ARC_TEAL} />
              <Orbit radius={2.62} squash={0.78} tilt={[0.3, 0, 0.03]} color="#8fd3c7" width={1.4} arc={ARC_BACK} />
            </group>
          )}
          <Network nodes={nodes} links={links} animate={animate} />
        </>
      )}
    </SceneFrame>
  )
}
