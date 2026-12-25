import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useState } from 'react'
import * as THREE from 'three'
import { loadBrain } from './brainGeometry'

const vertexShader = /* glsl */ `
  attribute float aDepth;
  varying vec3 vNormalW;
  varying vec3 vPosW;
  varying vec3 vPosO;
  varying float vDepth;
  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    vPosW = world.xyz;
    vPosO = position;
    vNormalW = normalize(mat3(modelMatrix) * normal);
    vDepth = aDepth;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`

/**
 * Studio-lit glass. Reflections come from an analytic softbox rig instead of an
 * HDR download, and sulcal depth baked into the mesh stands in for ray-traced
 * absorption: light travels further through the folds, so they read deeper teal.
 */
const fragmentShader = /* glsl */ `
  uniform float uTime;
  uniform float uReveal;
  uniform float uBack;
  varying vec3 vNormalW;
  varying vec3 vPosW;
  varying vec3 vPosO;
  varying float vDepth;

  float box(vec3 d, vec3 dir, vec3 up, vec2 size, float soft) {
    vec3 r = normalize(cross(up, dir));
    vec3 u = cross(dir, r);
    float f = dot(d, dir);
    vec2 p = vec2(dot(d, r), dot(d, u)) / max(f, 0.001);
    vec2 q = smoothstep(size + soft, size, abs(p));
    return step(0.0, f) * q.x * q.y;
  }

  vec3 studio(vec3 d) {
    vec3 floorC = vec3(0.55, 0.74, 0.74);
    vec3 horizon = vec3(0.86, 0.945, 0.935);
    vec3 sky = vec3(1.0, 0.998, 0.985);
    vec3 c = mix(floorC, horizon, smoothstep(-0.9, 0.05, d.y));
    c = mix(c, sky, smoothstep(0.0, 0.85, d.y));
    c += vec3(1.0, 1.0, 1.0) * 0.95 * box(d, normalize(vec3(-0.45, 0.85, 0.55)), vec3(0.0, 0.0, 1.0), vec2(0.42, 0.2), 0.12);
    c += vec3(0.75, 1.0, 0.95) * 0.6 * box(d, normalize(vec3(-0.95, 0.1, 0.45)), vec3(0.0, 1.0, 0.0), vec2(0.13, 0.75), 0.1);
    c += vec3(1.0, 0.84, 0.58) * 0.85 * box(d, normalize(vec3(0.9, 0.28, 0.5)), vec3(0.0, 1.0, 0.0), vec2(0.22, 0.6), 0.16);
    c += vec3(1.0, 0.9, 0.76) * 0.35 * box(d, normalize(vec3(0.3, -0.55, 0.8)), vec3(0.0, 1.0, 0.0), vec2(0.5, 0.1), 0.2);
    return c;
  }

  float hash(vec3 p) { return fract(sin(dot(p, vec3(17.1, 113.7, 61.3))) * 43758.5453); }
  float noise(vec3 p) {
    vec3 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
      mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y),
      f.z);
  }

  void main() {
    vec3 N = normalize(vNormalW) * (gl_FrontFacing ? 1.0 : -1.0);
    vec3 V = normalize(cameraPosition - vPosW);
    float nv = clamp(dot(N, V), 0.0, 1.0);
    float fres = pow(1.0 - nv, 3.0);

    float depth = smoothstep(0.03, 0.85, vDepth);
    float ridge = 1.0 - smoothstep(0.0, 0.35, vDepth);

    // Light bent through the volume, dispersed slightly per channel.
    vec3 thick = refract(-V, N, 0.74);
    vec3 body;
    body.r = studio(refract(-V, N, 0.71)).r;
    body.g = studio(thick).g;
    body.b = studio(refract(-V, N, 0.77)).b;

    float cloud = noise(vPosO * 3.1 + vec3(0.0, uTime * 0.05, 0.0));
    float cloud2 = noise(vPosO * 6.7 + 11.0);
    vec3 shallowTint = mix(vec3(0.64, 0.84, 0.90), vec3(0.95, 0.975, 0.98), cloud);
    vec3 midTint = mix(vec3(0.33, 0.66, 0.68), vec3(0.50, 0.68, 0.79), cloud2);
    vec3 deepTint = mix(vec3(0.09, 0.33, 0.37), vec3(0.15, 0.32, 0.43), cloud);
    vec3 tint = mix(shallowTint, midTint, smoothstep(0.08, 0.62, depth));
    tint = mix(tint, deepTint, smoothstep(0.5, 1.0, depth) * 0.86);

    vec3 col = body * tint;

    // Soft key light so the lobes keep their overall form.
    float key = dot(N, normalize(vec3(-0.35, 0.85, 0.5))) * 0.5 + 0.5;
    col *= mix(0.66, 1.18, key);

    // Glass is clearest face-on and drinks light toward its edges.
    float edge = smoothstep(0.92, 0.35, nv);
    col *= mix(vec3(1.0), mix(vec3(0.45, 0.76, 0.78), vec3(0.55, 0.70, 0.84), cloud2), edge * 0.46);

    // Light carried inside the glass: a second, inner surface seen through the first.
    vec3 inner = vPosO + thick * 0.22;
    float vein = 1.0 - abs(2.0 * noise(inner * 7.0 + vec3(uTime * 0.04)) - 1.0);
    float caustic = pow(vein, 5.0) * (1.0 - depth * 0.6);
    col += mix(vec3(0.55, 0.95, 0.92), vec3(1.0, 0.86, 0.62), smoothstep(0.35, 0.75, cloud2)) * caustic * 0.3;

    // Champagne bounce from the right, cool mint fill from the left.
    float warm = smoothstep(0.0, 1.0, dot(N, normalize(vec3(0.85, 0.1, 0.4))));
    col = mix(col, col * vec3(1.22, 1.04, 0.84) + vec3(0.05, 0.02, 0.0), warm * 0.6);
    float cool = smoothstep(0.1, 1.0, dot(N, normalize(vec3(-0.9, -0.1, 0.3))));
    col = mix(col, col * vec3(0.84, 1.04, 1.03) + vec3(0.0, 0.03, 0.025), cool * 0.7);

    // Reflections: sharp on ridges, muted in folds.
    vec3 R = reflect(-V, N);
    vec3 refl = studio(R);
    float spec = pow(clamp(dot(R, normalize(vec3(-0.42, 0.8, 0.55))), 0.0, 1.0), 70.0);
    float spec2 = pow(clamp(dot(R, normalize(vec3(0.75, 0.35, 0.6))), 0.0, 1.0), 46.0);
    float gloss = mix(1.0, 0.16, depth);
    col = mix(col, refl, (0.10 + 0.8 * fres) * gloss);
    col += vec3(1.0) * spec * 0.85 * gloss + vec3(1.0, 0.84, 0.58) * spec2 * 0.7 * gloss;

    // Thin-film sheen, phase-limited to teal, silver and gold.
    float phase = nv * 1.6 + cloud * 0.8;
    vec3 film = vec3(
      0.42 + 0.5 * cos(6.2831 * phase),
      0.55 + 0.35 * cos(6.2831 * phase - 0.9),
      0.5 + 0.5 * cos(6.2831 * phase - 2.7));
    col += (film - 0.5) * vec3(0.15, 0.07, 0.15) * (0.3 + ridge * 0.7);

    // Slow activity pulses travelling through the folds.
    float wave = noise(vPosO * 5.0 + vec3(uTime * 0.22, 0.0, uTime * 0.1));
    float pulse = smoothstep(0.72, 0.95, wave);
    vec3 glow = mix(vec3(0.40, 1.0, 0.88), vec3(1.0, 0.78, 0.42), step(0.5, noise(vPosO * 2.3 + 7.0)));
    col += glow * pulse * (0.18 + 0.5 * depth);

    float alpha = mix(0.60, 0.93, depth);
    alpha = mix(alpha, 0.94, max(fres, edge * 0.7));
    alpha = clamp(alpha + spec + spec2 * 0.6, 0.0, 1.0);
    if (uBack > 0.5) {
      col = mix(col * vec3(0.70, 0.90, 0.93), vec3(0.93, 1.0, 0.99), spec);
      alpha = 0.55 + 0.3 * depth;
    }
    float reveal = smoothstep(uReveal * 2.6 - 1.45, uReveal * 2.6 - 1.3, vPosO.x + cloud * 0.12);
    gl_FragColor = vec4(col, alpha * (1.0 - reveal));
  }
`

export function useBrainGeometry(lite: boolean) {
  const [geometry, setGeometry] = useState<THREE.BufferGeometry | null>(null)
  const [error, setError] = useState<Error | null>(null)
  useEffect(() => {
    let live = true
    loadBrain(lite).then(
      (g) => live && setGeometry(g),
      (e: Error) => live && setError(e),
    )
    return () => {
      live = false
    }
  }, [lite])
  return { geometry, error }
}

interface BrainMeshProps {
  geometry: THREE.BufferGeometry
  animate: boolean
}

export function BrainMesh({ geometry, animate }: BrainMeshProps) {
  const uniforms = useMemo(() => ({ uTime: { value: 4 }, uReveal: { value: animate ? 0 : 1 } }), [animate])
  const [front, back] = useMemo(
    () =>
      [false, true].map(
        (isBack) =>
          new THREE.ShaderMaterial({
            vertexShader,
            fragmentShader,
            transparent: true,
            side: isBack ? THREE.BackSide : THREE.FrontSide,
            uniforms: { ...uniforms, uBack: { value: isBack ? 1 : 0 } },
          }),
      ),
    [uniforms],
  )
  // Writing depth first keeps far folds from showing through as noise.
  const prepass = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        transparent: true, // keeps it in the sorted queue, between the two glass passes
        colorWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: 1,
        polygonOffsetUnits: 4,
      }),
    [],
  )
  useEffect(
    () => () => {
      front.dispose()
      back.dispose()
    },
    [front, back],
  )
  useEffect(() => () => prepass.dispose(), [prepass])

  useFrame((_, delta) => {
    if (!animate) return
    uniforms.uTime.value += Math.min(delta, 0.05)
    // A slow device skips ahead rather than stretching the entrance out.
    uniforms.uReveal.value = Math.min(1, uniforms.uReveal.value + Math.min(delta, 0.3) * 0.85)
  })

  return (
    <group>
      <mesh geometry={geometry} material={back} renderOrder={1} />
      <mesh geometry={geometry} material={prepass} renderOrder={2} />
      <mesh geometry={geometry} material={front} renderOrder={3} />
    </group>
  )
}
