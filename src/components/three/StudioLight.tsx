import { Environment, Lightformer } from '@react-three/drei'

/** Local softbox rig shared by every scene, so no HDR is fetched at runtime. */
export function StudioLight({ shadows = false }: { shadows?: boolean }) {
  return (
    <>
      <ambientLight intensity={0.55} color="#f4fbf8" />
      <directionalLight
        position={[-3, 6, 5]}
        intensity={1.75}
        color="#ffffff"
        castShadow={shadows}
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0004}
        shadow-radius={8}
        shadow-camera-left={-4}
        shadow-camera-right={4}
        shadow-camera-top={4}
        shadow-camera-bottom={-4}
      />
      <directionalLight position={[5, 2, 3]} intensity={0.55} color="#f3d6a2" />
      <Environment resolution={128} frames={1}>
        <color attach="background" args={['#dfeeea']} />
        <Lightformer form="rect" intensity={3} position={[-2, 5, 2]} scale={[6, 3, 1]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={1.6} color="#bff0e4" position={[-6, 0, 2]} scale={[2, 6, 1]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={2.2} color="#f7d9a4" position={[6, 1, 2]} scale={[2, 5, 1]} target={[0, 0, 0]} />
      </Environment>
    </>
  )
}
