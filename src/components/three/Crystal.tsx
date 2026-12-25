import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'

export type CrystalTone = 'teal' | 'gold' | 'mint'
const TONES: Record<CrystalTone, { body: string; edge: string; core: string }> = {
  teal: { body: '#8fdccf', edge: '#237f78', core: '#32b6a5' },
  gold: { body: '#f1d49a', edge: '#b98236', core: '#e8ad55' },
  mint: { body: '#c9efe6', edge: '#32b6a5', core: '#7fd6c8' },
}

const solid = new THREE.IcosahedronGeometry(1, 0)
const edges = new THREE.EdgesGeometry(solid)
const core = new THREE.IcosahedronGeometry(0.42, 1)

interface CrystalProps {
  position: [number, number, number]
  size?: number
  tone?: CrystalTone
  animate?: boolean
  phase?: number
}

/** Faceted glass node: the recurring marker for "a concept" across the product. */
export function Crystal({ position, size = 0.2, tone = 'teal', animate = true, phase = 0 }: CrystalProps) {
  const ref = useRef<THREE.Group>(null)
  const c = TONES[tone]
  const spin = useMemo(() => 0.18 + (phase % 1) * 0.12, [phase])
  useFrame(({ clock }) => {
    if (!animate || !ref.current) return
    const t = clock.elapsedTime + phase * 5
    ref.current.rotation.set(t * spin, t * spin * 1.3, 0)
    ref.current.position.y = position[1] + Math.sin(t * 0.8) * size * 0.16
  })
  return (
    <group ref={ref} position={position} scale={size} rotation={[phase, phase * 2, 0]}>
      <mesh geometry={core}>
        <meshStandardMaterial color={c.core} emissive={c.core} emissiveIntensity={0.7} roughness={0.3} />
      </mesh>
      <mesh geometry={solid} renderOrder={4}>
        <meshPhysicalMaterial
          color={c.body}
          transparent
          opacity={0.55}
          roughness={0.08}
          metalness={0.1}
          clearcoat={1}
          flatShading
          envMapIntensity={1.5}
          depthWrite={false}
        />
      </mesh>
      <lineSegments geometry={edges} renderOrder={5}>
        <lineBasicMaterial color={c.edge} transparent opacity={0.65} />
      </lineSegments>
    </group>
  )
}
