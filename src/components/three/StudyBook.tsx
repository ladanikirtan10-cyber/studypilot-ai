import { ContactShadows, Line, RoundedBox } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { bookTextures } from './bookPages'
import { Crystal, type CrystalTone } from './Crystal'
import { FitWidth } from './FitWidth'
import { SceneFrame } from './SceneFrame'
import { StudioLight } from './StudioLight'

const W = 1.5
const H = 2.1
const SEG = 28
const THICK = 0.17

/** Slope of a resting page: it lifts out of the gutter, then settles flat. */
const rest = (s: number) => 0.62 * Math.exp((-7 * s) / W) - 0.035

/** Writes a page into `geometry` for a turn angle of 0 (right) to PI (left). */
function shapePage(geometry: THREE.BufferGeometry, theta: number, curl: number, lift: number) {
  const pos = geometry.attributes.position as THREE.BufferAttribute
  const t = theta / Math.PI
  let x = 0
  let y = lift
  for (let i = 0; i <= SEG; i++) {
    const s = (i / SEG) * W
    pos.setXYZ(i, x, y, -H / 2)
    pos.setXYZ(i + SEG + 1, x, y, H / 2)
    const a = rest(s)
    const phi = a * (1 - t) + (Math.PI - a) * t + Math.sin(theta) * curl * (0.55 - s / W)
    x += (Math.cos(phi) * W) / SEG
    y += (Math.sin(phi) * W) / SEG
  }
  pos.needsUpdate = true
  geometry.computeVertexNormals()
}

function pageGeometry() {
  const g = new THREE.PlaneGeometry(W, H, SEG, 1)
  return g
}

function Leaf({
  front,
  back,
  target,
  order,
  animate,
}: {
  front?: THREE.Texture
  back?: THREE.Texture
  target: 0 | 1
  order: number
  animate: boolean
}) {
  const geometry = useMemo(pageGeometry, [])
  const theta = useRef(target * Math.PI)
  const invalidate = useThree((s) => s.invalidate)
  const backMap = useMemo(() => {
    if (!back) return undefined
    const t = back.clone()
    t.wrapS = THREE.RepeatWrapping
    t.repeat.x = -1
    t.offset.x = 1
    t.needsUpdate = true
    return t
  }, [back])

  const lift = (th: number) => 0.004 + 0.004 * (th > Math.PI / 2 ? order + 1 : 4 - order)
  useEffect(() => {
    if (!animate) theta.current = target * Math.PI
    shapePage(geometry, theta.current, 0, lift(theta.current))
    invalidate()
  })
  useFrame((_, delta) => {
    const goal = target * Math.PI
    const d = goal - theta.current
    if (!animate || Math.abs(d) < 0.0005) return
    const step = d * (1 - Math.exp(-Math.min(delta, 0.05) * 3.4))
    theta.current = Math.abs(d) < 0.004 ? goal : theta.current + step
    shapePage(geometry, theta.current, Math.sign(d) * 1.5, lift(theta.current))
  })

  return (
    <group>
      {front && (
        <mesh geometry={geometry} castShadow receiveShadow>
          <meshStandardMaterial map={front} roughness={0.85} side={THREE.FrontSide} envMapIntensity={0.3} />
        </mesh>
      )}
      {backMap && (
        <mesh geometry={geometry} castShadow receiveShadow>
          <meshStandardMaterial map={backMap} roughness={0.85} side={THREE.BackSide} envMapIntensity={0.3} />
        </mesh>
      )}
    </group>
  )
}

function PageBlock({ side }: { side: 1 | -1 }) {
  const geometry = useMemo(() => {
    const shape = new THREE.Shape()
    let x = 0
    let y = 0
    shape.moveTo(0, -THICK)
    shape.lineTo(0, 0)
    for (let i = 0; i < SEG; i++) {
      const a = rest((i / SEG) * W)
      x += (Math.cos(a) * W) / SEG
      y += (Math.sin(a) * W) / SEG
      shape.lineTo(x, y)
    }
    shape.lineTo(x + 0.035, -THICK)
    shape.closePath()
    const g = new THREE.ExtrudeGeometry(shape, { depth: H, bevelEnabled: false })
    g.translate(0, 0, -H / 2)
    return g
  }, [])
  return (
    <group scale={[side, 1, 1]}>
      <mesh geometry={geometry} castShadow receiveShadow>
        <meshStandardMaterial color="#efe8d6" roughness={0.9} side={THREE.DoubleSide} />
      </mesh>
      {Array.from({ length: 7 }, (_, i) => {
        const y = -THICK + 0.018 + i * 0.027
        const x = W + 0.022 - i * 0.004
        return (
          <mesh key={i} position={[x, y, 0]}>
            <boxGeometry args={[0.012, 0.003, H * 0.998]} />
            <meshStandardMaterial color="#cbbd9b" />
          </mesh>
        )
      })}
    </group>
  )
}

function Cover() {
  return (
    <group position={[0, -THICK - 0.03, 0]}>
      {[1, -1].map((s) => (
        <RoundedBox key={s} args={[W + 0.1, 0.05, H + 0.14]} radius={0.022} smoothness={4} position={[(s * (W + 0.1)) / 2, 0, 0]} castShadow receiveShadow>
          <meshPhysicalMaterial color="#237f78" roughness={0.42} clearcoat={0.5} clearcoatRoughness={0.3} />
        </RoundedBox>
      ))}
      {[1, -1].map((s) => (
        <mesh key={s} position={[s * (W + 0.075), 0.027, 0]}>
          <boxGeometry args={[0.012, 0.003, H + 0.09]} />
          <meshStandardMaterial color="#e8c98b" metalness={0.6} roughness={0.3} />
        </mesh>
      ))}
    </group>
  )
}

const RISING: { at: [number, number, number]; size: number; tone: CrystalTone; link?: number }[] = [
  { at: [0, 1.05, 0.1], size: 0.2, tone: 'teal' },
  { at: [-0.75, 0.92, -0.1], size: 0.12, tone: 'gold', link: 0 },
  { at: [0.72, 1.18, -0.2], size: 0.13, tone: 'mint', link: 0 },
  { at: [-0.4, 1.55, -0.2], size: 0.11, tone: 'mint', link: 1 },
  { at: [1.2, 0.78, 0.15], size: 0.11, tone: 'gold', link: 2 },
  { at: [0.42, 1.72, -0.1], size: 0.14, tone: 'gold', link: 2 },
  { at: [-1.25, 1.35, 0], size: 0.12, tone: 'teal', link: 1 },
]

function RisingNodes({ count, animate }: { count: number; animate: boolean }) {
  const shown = RISING.slice(0, count)
  return (
    <group>
      {shown.map((n, i) => (
        <group key={i}>
          {n.link !== undefined && (
            <Line points={[n.at, RISING[n.link].at]} color={i % 2 ? '#d9ab58' : '#3aa99b'} lineWidth={1.4} transparent opacity={0.65} />
          )}
          <Crystal position={n.at} size={n.size} tone={n.tone} phase={i * 0.41} animate={animate} />
        </group>
      ))}
      {shown.slice(0, 3).map((n, i) => (
        <Line key={i} points={[[n.at[0] * 0.55, 0.12, 0.2], n.at]} color="#9fd9cf" lineWidth={1} transparent opacity={0.6} dashed dashSize={0.05} gapSize={0.05} />
      ))}
    </group>
  )
}

function Book({ spread, animate, tilt }: { spread: number; animate: boolean; tilt: number }) {
  const [tex, setTex] = useState<THREE.Texture[] | null>(null)
  const ref = useRef<THREE.Group>(null)
  const invalidate = useThree((s) => s.invalidate)
  useEffect(() => {
    let live = true
    bookTextures().then((t) => {
      if (!live) return
      setTex(t)
      invalidate()
    })
    return () => {
      live = false
    }
  }, [invalidate])
  useFrame(({ clock, pointer }, delta) => {
    if (!ref.current || !animate) return
    const k = 1 - Math.exp(-delta * 3)
    ref.current.rotation.y += (pointer.x * 0.12 - ref.current.rotation.y) * k
    ref.current.position.y = Math.sin(clock.elapsedTime * 0.7) * 0.025
  })
  return (
    <group rotation={[tilt, 0, 0]}>
      <group ref={ref}>
        <Cover />
        <PageBlock side={1} />
        <PageBlock side={-1} />
        {tex && (
          <>
            <Leaf back={tex[0]} target={1} order={-1} animate={false} />
            <Leaf front={tex[7]} target={0} order={3.5} animate={false} />
            {[0, 1, 2].map((i) => (
              <Leaf key={i} front={tex[i * 2 + 1]} back={tex[i * 2 + 2]} target={spread > i ? 1 : 0} order={i} animate={animate} />
            ))}
          </>
        )}
        <RisingNodes count={[2, 4, 6, 7][spread] ?? 4} animate={animate} />
      </group>
    </group>
  )
}

const FOV = 34

interface StudyBookProps {
  /** Which of the four spreads (0 to 3) lies open. */
  spread?: number
  className?: string
  /** Pulls the camera in for small placements. */
  close?: boolean
}

export function StudyBook({ spread = 0, className, close }: StudyBookProps) {
  return (
    <SceneFrame
      className={className}
      label="An open book whose pages turn as concepts rise from it as glass nodes"
      shadows="percentage"
      camera={{ position: [0, close ? 3.1 : 3.5, close ? 4.5 : 5.1], fov: FOV }}
      onCreated={({ camera }) => camera.lookAt(0, 0.42, 0)}
      fallback={<img src={`${import.meta.env.BASE_URL}images/book.webp`} alt="" className="h-full w-full object-contain" />}
    >
      {({ animate }) => (
        <>
          <FitWidth width={4.6} fov={FOV} />
          <StudioLight shadows />
          <Book spread={spread} animate={animate} tilt={0.06} />
          <ContactShadows position={[0, -0.42, 0]} scale={8} blur={2.6} opacity={0.34} far={1.6} color="#1d5650" resolution={256} frames={1} />
        </>
      )}
    </SceneFrame>
  )
}
