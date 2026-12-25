import * as THREE from 'three'

/**
 * Decodes the packed brain surface produced by scripts/brain/build_mesh.py.
 *
 * Layout (little endian):
 *   uint32 vertexCount, uint32 indexCount
 *   int16  position[vertexCount * 3]   (normalized to -1..1, padded to 4 bytes)
 *   int8   normal.xyz + sulcal depth   [vertexCount * 4]
 *   uint16 index[indexCount]
 */
export function decodeBrain(buffer: ArrayBuffer): THREE.BufferGeometry {
  const [vertexCount, indexCount] = new Uint32Array(buffer, 0, 2)
  let offset = 8
  const position = new Int16Array(buffer, offset, vertexCount * 3)
  offset += vertexCount * 6
  if (offset % 4) offset += 4 - (offset % 4)
  const normal = new Int8Array(buffer, offset, vertexCount * 4)
  offset += vertexCount * 4
  const index = new Uint16Array(buffer, offset, indexCount)

  const packed = new THREE.InterleavedBuffer(normal, 4)
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(position, 3, true))
  geometry.setAttribute('normal', new THREE.InterleavedBufferAttribute(packed, 3, 0, true))
  geometry.setAttribute('aDepth', new THREE.InterleavedBufferAttribute(packed, 1, 3, true))
  geometry.setIndex(new THREE.BufferAttribute(index, 1))
  geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1.35)
  return geometry
}

const cache = new Map<string, Promise<THREE.BufferGeometry>>()

export function loadBrain(lite: boolean): Promise<THREE.BufferGeometry> {
  const url = `${import.meta.env.BASE_URL}models/${lite ? 'brain-lite' : 'brain'}.bin`
  let pending = cache.get(url)
  if (!pending) {
    pending = fetch(url)
      .then((r) => {
        if (!r.ok) throw new Error(`Brain model failed to load (${r.status})`)
        return r.arrayBuffer()
      })
      .then(decodeBrain)
    pending.catch(() => cache.delete(url))
    cache.set(url, pending)
  }
  return pending
}
