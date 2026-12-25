import { useThree } from '@react-three/fiber'
import { useLayoutEffect } from 'react'
import * as THREE from 'three'

/** Widens the lens in narrow frames, so a scene `width` units across is never cropped at the sides. */
export function FitWidth({ width, fov }: { width: number; fov: number }) {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera
  const aspect = useThree((s) => s.size.width / s.size.height)
  const invalidate = useThree((s) => s.invalidate)
  useLayoutEffect(() => {
    const needed = 2 * Math.atan(width / 2 / (camera.position.length() * aspect))
    camera.fov = Math.max(fov, THREE.MathUtils.radToDeg(needed))
    camera.updateProjectionMatrix()
    invalidate()
  }, [camera, aspect, width, fov, invalidate])
  return null
}
