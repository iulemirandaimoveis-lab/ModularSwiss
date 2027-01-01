import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { frondTexture, leafTexture, needleTexture } from './chaletMaterials'
import { useFx } from './fx'

/**
 * Vegetação em instâncias: cada espécie é uma malha de recortes de folha desenhada uma única vez,
 * por mais plantas que o jardim tenha. As normais apontam para fora da copa, o que dá volume à luz.
 */
export interface Plant { x: number; z: number; s: number; t: 'tree' | 'bush' | 'flower' }

function rng(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647
    return (seed - 1) / 2147483646
  }
}

/** acumula quads com normal própria e sombreamento por vértice */
class Cards {
  p: number[] = []
  n: number[] = []
  uv: number[] = []
  c: number[] = []
  i: number[] = []
  quad(pts: THREE.Vector3[], nor: THREE.Vector3, light: [number, number]) {
    const b = this.p.length / 3
    pts.forEach((v, k) => {
      this.p.push(v.x, v.y, v.z)
      this.n.push(nor.x, nor.y, nor.z)
      const l = k < 2 ? light[0] : light[1]
      this.c.push(l, l, l)
    })
    this.uv.push(0, 0, 1, 0, 1, 1, 0, 1)
    this.i.push(b, b + 1, b + 2, b, b + 2, b + 3)
  }
  build() {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3))
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3))
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2))
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3))
    g.setIndex(this.i)
    return g
  }
}

/** copa de folhas largas: recortes espalhados por massas esféricas */
function canopy(blobs: [number, number, number, number][], cards: number, size: number, seed: number) {
  const r = rng(seed)
  const out = new Cards()
  const o = new THREE.Vector3()
  const q = new THREE.Quaternion()
  const yMin = Math.min(...blobs.map((b) => b[1] - b[3]))
  const yMax = Math.max(...blobs.map((b) => b[1] + b[3]))
  for (let i = 0; i < cards; i++) {
    const [bx, by, bz, br] = blobs[i % blobs.length]
    const d = new THREE.Vector3(r() * 2 - 1, r() * 2 - 1, r() * 2 - 1).normalize()
    const k = 0.5 + 0.5 * Math.cbrt(r())
    o.set(bx + d.x * br * k, by + d.y * br * 0.82 * k, bz + d.z * br * k)
    const face = d.clone().add(new THREE.Vector3(r() - 0.5, r() - 0.2, r() - 0.5)).normalize()
    q.setFromUnitVectors(new THREE.Vector3(0, 0, 1), face)
    const s = size * (0.75 + r() * 0.6)
    const spin = r() * Math.PI * 2
    const pts = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) =>
      new THREE.Vector3((x * Math.cos(spin) - y * Math.sin(spin)) * s * 0.5, (x * Math.sin(spin) + y * Math.cos(spin)) * s * 0.5, 0).applyQuaternion(q).add(o))
    // miolo e base da copa recebem menos luz
    const l = (0.4 + 0.6 * k) * (0.62 + 0.38 * ((o.y - yMin) / (yMax - yMin)))
    out.quad(pts, d.add(new THREE.Vector3(0, 0.35, 0)).normalize(), [l, l])
  }
  return out.build()
}

function conifer(seed: number, rows: number) {
  const r = rng(seed)
  const out = new Cards()
  const H = 7.4
  for (let j = 0; j < rows; j++) {
    const f = j / (rows - 1)
    const y = 0.9 + f * (H - 1.3)
    const len = (1.9 * (1 - f) ** 0.8 + 0.28) * (0.85 + r() * 0.3)
    const k = Math.round(13 - f * 7)
    for (let i = 0; i < k; i++) {
      const a = (i / k) * Math.PI * 2 + j * 1.3 + r() * 0.5
      const droop = -0.42 + f * 1.05 + r() * 0.3
      const dir = new THREE.Vector3(Math.cos(a) * Math.cos(droop), Math.sin(droop), Math.sin(a) * Math.cos(droop))
      const side = new THREE.Vector3(-Math.sin(a), r() * 0.5 - 0.25, Math.cos(a)).normalize()
      const L = len * (0.85 + r() * 0.3)
      const w = L * 0.42
      const b = new THREE.Vector3(0, y, 0)
      const e = b.clone().addScaledVector(dir, L)
      const pts = [b.clone().addScaledVector(side, -w), b.clone().addScaledVector(side, w), e.clone().addScaledVector(side, w), e.clone().addScaledVector(side, -w)]
      out.quad(pts, dir.clone().multiplyScalar(0.7).add(new THREE.Vector3(0, 0.75, 0)).normalize(), [0.42, 0.95])
    }
  }
  return out.build()
}

function palm(seed: number) {
  const r = rng(seed)
  const out = new Cards()
  const N = 15
  const SEG = 5
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2 + r() * 0.3
    const lift = 0.95 - (i % 3) * 0.42 + r() * 0.15
    const L = 2.7 + r() * 0.6
    const side = new THREE.Vector3(-Math.sin(a), 0, Math.cos(a))
    const at = (t: number) => new THREE.Vector3(Math.cos(a) * L * t * 0.86, 5.3 + L * (lift * t - 1.05 * t * t), Math.sin(a) * L * t * 0.86)
    for (let k = 0; k < SEG; k++) {
      const [t0, t1] = [k / SEG, (k + 1) / SEG]
      const [p0, p1] = [at(t0), at(t1)]
      const w = 0.62
      const nor = new THREE.Vector3().crossVectors(side, p1.clone().sub(p0)).normalize()
      if (nor.y < 0) nor.negate()
      const b = out.p.length / 3
      out.quad([p0.clone().addScaledVector(side, -w), p0.clone().addScaledVector(side, w), p1.clone().addScaledVector(side, w), p1.clone().addScaledVector(side, -w)], nor, [0.6 + 0.3 * t0, 0.6 + 0.3 * t1])
      // a textura percorre a folha inteira, não cada trecho
      out.uv.splice(b * 2, 8, 0, t0, 1, t0, 1, t1, 0, t1)
    }
  }
  return out.build()
}

function trunkGeo(h: number, r0: number, r1: number, bend = 0) {
  const g = new THREE.CylinderGeometry(r1, r0, h, 9, 5)
  g.translate(0, h / 2, 0)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) + bend * (p.getY(i) / h) ** 2)
  g.computeVertexNormals()
  return g
}

/** capim: três lâminas por tufo */
function tuft() {
  const p: number[] = []
  const n: number[] = []
  for (const [a, l, h] of [[0.3, 0.05, 0.11], [2.3, 0.07, 0.14], [4.2, 0.06, 0.09]]) {
    const [c, s] = [Math.cos(a), Math.sin(a)]
    p.push(-s * 0.008, 0, c * 0.008, s * 0.008, 0, -c * 0.008, c * l, h, s * l)
    n.push(0, 1, 0, 0, 1, 0, 0, 1, 0)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3))
  g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3))
  return g
}

interface Item { x: number; z: number; s: number; r: number; k: number }

function Instances({ items, geo, mat, cast = true, flat = 1, name }: { items: Item[]; geo: THREE.BufferGeometry; mat: THREE.Material; cast?: boolean; flat?: number; name: string }) {
  const ref = useRef<THREE.InstancedMesh>(null)
  useLayoutEffect(() => {
    const m = ref.current
    if (!m) return
    const o = new THREE.Object3D()
    const c = new THREE.Color()
    items.forEach((it, i) => {
      o.position.set(it.x, 0, it.z)
      o.rotation.y = it.r
      o.scale.set(it.s, it.s * flat, it.s)
      o.updateMatrix()
      m.setMatrixAt(i, o.matrix)
      // cada planta com um tom próprio
      m.setColorAt(i, c.setRGB(0.84 + it.k * 0.3, 0.88 + it.k * 0.2, 0.8 + it.k * 0.12))
    })
    m.instanceMatrix.needsUpdate = true
    if (m.instanceColor) m.instanceColor.needsUpdate = true
    m.computeBoundingSphere()
  }, [items, flat])
  if (!items.length) return null
  return <instancedMesh key={items.length} ref={ref} args={[geo, mat, items.length]} castShadow={cast} receiveShadow name={name} />
}

/** recortes vistos pelo verso usam a mesma normal: sem isso metade das folhas ficaria preta */
function bothSides(m: THREE.MeshStandardMaterial) {
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0'))
  }
  m.customProgramCacheKey = () => 'both-sides'
  return m
}

const leafy = (map: THREE.Texture, color: string, name: string) =>
  bothSides(new THREE.MeshStandardMaterial({ name, map, color, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.82, vertexColors: true, envMapIntensity: 0.7 }))

export function Vegetation({ plants, tropical, grass, grassColor }: { plants: Plant[]; tropical: boolean; grass: [number, number][]; grassColor: string }) {
  const { quality } = useFx()
  const rich = quality === 'high' || quality === 'medium'

  const geo = useMemo(() => {
    const big: [number, number, number, number][] = [[0, 3.9, 0, 1.55], [1.15, 3.2, 0.3, 1.1], [-1, 3.35, -0.5, 1.15], [0.2, 3, -1.1, 1], [-0.2, 3.1, 1.15, 1.05], [0.5, 4.8, 0.2, 1]]
    return {
      main: tropical ? palm(4) : conifer(5, rich ? 24 : 17),
      broad: canopy(big, rich ? 210 : 90, rich ? 0.85 : 1.15, 6),
      bush: canopy([[0, 0.34, 0, 0.5], [0.34, 0.26, 0.1, 0.34], [-0.3, 0.25, -0.12, 0.36]], rich ? 54 : 24, 0.36, 7),
      trunk: tropical ? trunkGeo(5.35, 0.2, 0.12, 0) : trunkGeo(6.6, 0.17, 0.03),
      branch: trunkGeo(3.1, 0.18, 0.09, 0.12),
      tuft: tuft(),
    }
  }, [tropical, rich])
  useEffect(() => () => Object.values(geo).forEach((g) => g.dispose()), [geo])

  const mat = useMemo(() => ({
    main: leafy(tropical ? frondTexture() : needleTexture(), tropical ? '#6E8F3E' : '#527346', 'foliage'),
    broad: leafy(leafTexture(), tropical ? '#5C8436' : '#7C9C50', 'foliage'),
    bush: leafy(leafTexture(), tropical ? '#5F8C3A' : '#6E9455', 'foliage'),
    flower: leafy(leafTexture(tropical ? '#E0407F' : '#8C9DEB'), '#9DB58A', 'foliage'),
    trunk: new THREE.MeshStandardMaterial({ name: 'bark', color: tropical ? '#8A7860' : '#5A4433', roughness: 1 }),
    tuft: bothSides(new THREE.MeshStandardMaterial({ name: 'grass', color: new THREE.Color(grassColor).multiplyScalar(1.5), side: THREE.DoubleSide, roughness: 0.95, envMapIntensity: 0.9 })),
  }), [tropical, grassColor])
  useEffect(() => () => Object.values(mat).forEach((m) => m.dispose()), [mat])

  const groups = useMemo(() => {
    const r = rng(77)
    const g: Record<'main' | 'broad' | 'bush' | 'flower', Item[]> = { main: [], broad: [], bush: [], flower: [] }
    plants.forEach((p) => {
      const it = { x: p.x, z: p.z, s: p.s, r: r() * Math.PI * 2, k: r() }
      // uma em cada três árvores é de copa larga: a mata deixa de parecer carimbada
      if (p.t === 'tree') g[r() > 0.64 ? 'broad' : 'main'].push({ ...it, s: p.s * 1.12 })
      else g[p.t].push({ ...it, s: p.s * 1.15 })
    })
    return g
  }, [plants])
  const blades = useMemo(() => {
    const r = rng(13)
    return grass.map(([x, z]) => ({ x, z, s: 0.7 + r() * 0.9, r: r() * 6.3, k: r() }))
  }, [grass])

  return (
    <>
      <Instances items={groups.main} geo={geo.main} mat={mat.main} name="copas" />
      <Instances items={groups.main} geo={geo.trunk} mat={mat.trunk} name="troncos" />
      <Instances items={groups.broad} geo={geo.broad} mat={mat.broad} name="copas-largas" />
      <Instances items={groups.broad} geo={geo.branch} mat={mat.trunk} name="galhos" />
      <Instances items={groups.bush} geo={geo.bush} mat={mat.bush} name="arbustos" />
      <Instances items={groups.flower} geo={geo.bush} mat={mat.flower} name="flores" />
      <Instances items={blades} geo={geo.tuft} mat={mat.tuft} cast={false} name="capim" />
    </>
  )
}
