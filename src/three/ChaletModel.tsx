import { createContext, useContext, useEffect, useMemo, useRef, type ReactNode } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { CHALET_LAYERS, type LayerId, type MoodId, type TechId } from '../data/chalets'
import type { chaletEstimate } from '../lib/chalet'
import { monogram } from '../lib/chalet'
import { brandTexture, brushedTexture, labelTexture, seamTexture, stoneTexture, woodTexture, worldBox } from './chaletMaterials'

type Est = ReturnType<typeof chaletEstimate>

/* ------------------------------------------------------------------ */
/* Coreografia: montagem em sequência + vista explodida                */
/* ------------------------------------------------------------------ */

interface BuildCtxValue {
  buildId: number
  exploded: boolean
  still: boolean
  spacing: number
  /** segundos entre uma peça e a seguinte na montagem */
  pace: number
}
const BuildCtx = createContext<BuildCtxValue>({ buildId: 0, exploded: false, still: false, spacing: 2.4, pace: 0.32 })

const LAYER_INDEX: Record<LayerId, number> = { base: 0, estrutura: 1, envelope: 2, cobertura: 3.4 }

function Part({ order, layer, children, drop = 7 }: { order: number; layer?: LayerId; children: ReactNode; drop?: number }) {
  const ref = useRef<THREE.Group>(null)
  const { buildId, exploded, still, spacing, pace } = useContext(BuildCtx)
  const born = useRef<{ id: number; t: number } | null>(null)

  useFrame((state, dt) => {
    const g = ref.current
    if (!g) return
    const now = state.clock.elapsedTime
    if (!born.current || born.current.id !== buildId) born.current = { id: buildId, t: now }
    const target = exploded && layer ? LAYER_INDEX[layer] * spacing : 0
    if (still) {
      g.visible = true
      g.position.y = target
      return
    }
    const t = now - born.current.t - order * pace
    if (t < 0) {
      g.visible = false
      g.position.y = target + drop
      return
    }
    g.visible = true
    g.position.y = THREE.MathUtils.damp(g.position.y, target, t < 1.2 ? 4.2 : 6, dt)
  })

  return (
    <group ref={ref} position-y={still ? 0 : drop} visible={still}>
      {children}
    </group>
  )
}

/* ------------------------------------------------------------------ */
/* Materiais                                                          */
/* ------------------------------------------------------------------ */

const MOOD_GLOW: Record<MoodId, number> = { golden: 0.55, blue: 1.25, night: 1.9 }

function useMaterials(e: Est, mood: MoodId, brandColor: string) {
  const glow = MOOD_GLOW[mood]
  const led = e.led.color

  const tex = useMemo(
    () => ({
      cladV: woodTexture(e.cladding.color, e.cladding.color2, 7, true, 5),
      cladH: woodTexture(e.cladding.color, e.cladding.color2, 8, false, 9),
      deck: woodTexture('#9C7652', '#6B4C30', 7, false, 13),
      seam: seamTexture(e.roof.color, 2),
      stone: stoneTexture(e.stone.color, e.stone.color2),
      steel: brushedTexture('#3A3D40'),
    }),
    [e.cladding, e.roof, e.stone],
  )
  useEffect(() => () => Object.values(tex).forEach((t) => t.dispose()), [tex])

  const m = useMemo(() => {
    const glassTint = e.glass.id === 'eletrocromico' ? 0.62 : e.glass.id === 'acustico' ? 0.4 : 0.3
    return {
      cladV: new THREE.MeshStandardMaterial({ map: tex.cladV, roughness: e.cladding.id === 'carbonizada' ? 0.95 : 0.72 }),
      cladH: new THREE.MeshStandardMaterial({ map: tex.cladH, roughness: 0.7 }),
      soffit: new THREE.MeshStandardMaterial({ map: tex.cladH, roughness: 0.65, emissive: led, emissiveIntensity: glow * 0.08 }),
      glulam: new THREE.MeshStandardMaterial({ color: '#C69563', roughness: 0.55 }),
      roof: new THREE.MeshStandardMaterial({ map: tex.seam, metalness: e.roof.metalness ?? 0.5, roughness: e.roof.roughness ?? 0.4, envMapIntensity: 0.55 }),
      stone: new THREE.MeshStandardMaterial({ map: tex.stone, roughness: 0.92 }),
      frame: new THREE.MeshStandardMaterial({ color: e.frame.color, metalness: e.frame.metalness ?? 0.5, roughness: e.frame.roughness ?? 0.4 }),
      glass: new THREE.MeshPhysicalMaterial({
        color: e.glass.color,
        metalness: 0.15,
        roughness: 0.04,
        transparent: true,
        opacity: glassTint,
        clearcoat: 1,
        envMapIntensity: 1.6,
        side: THREE.DoubleSide,
      }),
      steel: new THREE.MeshStandardMaterial({ map: tex.steel, metalness: 0.7, roughness: 0.45 }),
      slab: new THREE.MeshStandardMaterial({ color: '#D9D3C8', roughness: 0.85 }),
      floor: new THREE.MeshStandardMaterial({ color: '#B89270', roughness: 0.6, emissive: led, emissiveIntensity: glow * 0.18 }),
      interior: new THREE.MeshStandardMaterial({ color: '#E9D8BD', emissive: led, emissiveIntensity: glow * 0.55, roughness: 0.9, side: THREE.DoubleSide }),
      fabric: new THREE.MeshStandardMaterial({ color: '#E8E1D4', roughness: 1, emissive: led, emissiveIntensity: glow * 0.12 }),
      dark: new THREE.MeshStandardMaterial({ color: '#2B2723', roughness: 0.8 }),
      deck: new THREE.MeshStandardMaterial({ map: tex.deck, roughness: 0.75 }),
      water: new THREE.MeshStandardMaterial({
        color: '#1F9DB3',
        emissive: '#0E8DA3',
        emissiveIntensity: 0.35 + glow * 0.5,
        roughness: 0.25,
        metalness: 0,
        envMapIntensity: 0.15,
      }),
      solar: new THREE.MeshPhysicalMaterial({ color: '#0A1626', metalness: 0.3, roughness: 0.25, clearcoat: 0.6, envMapIntensity: 0.4 }),
      led: new THREE.MeshBasicMaterial({ color: led, toneMapped: false }),
      flame: new THREE.MeshBasicMaterial({ color: '#FF9A3C', toneMapped: false, transparent: true, opacity: 0.9 }),
      accent: new THREE.MeshStandardMaterial({ color: brandColor, roughness: 0.5, metalness: 0.2 }),
    }
  }, [tex, e.cladding.id, e.roof, e.frame, e.glass.id, e.glass.color, glow, led, brandColor])
  useEffect(() => () => Object.values(m).forEach((x) => x.dispose()), [m])
  return m
}

type Mats = ReturnType<typeof useMaterials>

/** caixa simples com UV em metros */
function B({
  s, p, m, r, cast = true, receive = true,
}: { s: [number, number, number]; p: [number, number, number]; m: THREE.Material; r?: [number, number, number]; cast?: boolean; receive?: boolean }) {
  const geo = useMemo(() => worldBox(s[0], s[1], s[2]), [s[0], s[1], s[2]]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => geo.dispose(), [geo])
  return <mesh geometry={geo} position={p} rotation={r} material={m} castShadow={cast} receiveShadow={receive} />
}

/* ------------------------------------------------------------------ */
/* Volume A-frame (parametrizado pela silhueta)                        */
/* ------------------------------------------------------------------ */

const BASE_H = 0.45

interface FrameGeo {
  W: number
  L: number
  knee: number
  rx: number
  rh: number
}

function roofY(g: FrameGeo, x: number) {
  const { W, knee, rx, rh } = g
  if (x <= rx) return knee + ((x + W / 2) / (rx + W / 2)) * (rh - knee)
  return knee + ((W / 2 - x) / (W / 2 - rx)) * (rh - knee)
}

/** segmento inclinado (para telhado, pórticos, painéis solares) */
function slope(ax: number, ay: number, bx: number, by: number) {
  // sempre orientado com x crescente: a normal local +y aponta para cima
  if (bx < ax) [ax, ay, bx, by] = [bx, by, ax, ay]
  const dx = bx - ax
  const dy = by - ay
  const len = Math.hypot(dx, dy)
  const a = Math.atan2(dy, dx)
  const n: [number, number] = [-Math.sin(a), Math.cos(a)]
  const dir: [number, number] = [dx / len, dy / len]
  return { len, a, n, dir, mid: [(ax + bx) / 2, (ay + by) / 2] as [number, number] }
}

function profileShape(g: FrameGeo, inset = 0) {
  const { W, knee, rx, rh } = g
  const s = new THREE.Shape()
  s.moveTo(-W / 2 + inset, inset)
  s.lineTo(W / 2 - inset, inset)
  s.lineTo(W / 2 - inset, Math.max(inset, knee - inset * 0.5))
  s.lineTo(rx, rh - inset * 1.6)
  s.lineTo(-W / 2 + inset, Math.max(inset, knee - inset * 0.5))
  s.closePath()
  return s
}

function ShapeMesh({ shape, z, m, cast = false, flip = false }: { shape: THREE.Shape; z: number; m: THREE.Material; cast?: boolean; flip?: boolean }) {
  const geo = useMemo(() => new THREE.ShapeGeometry(shape), [shape])
  useEffect(() => () => geo.dispose(), [geo])
  return <mesh geometry={geo} position-z={z} rotation-y={flip ? Math.PI : 0} material={m} castShadow={cast} receiveShadow />
}

interface FrameProps {
  g: FrameGeo
  mats: Mats
  tech: Set<TechId>
  layer: LayerId
  brises?: boolean
}

/** Retorna as peças de um volume A-frame pertencentes a uma camada */
function AFrameLayer({ g, mats, tech, layer }: FrameProps) {
  const { W, L, knee, rx, rh } = g
  const sides = [slope(-W / 2, knee, rx, rh), slope(rx, rh, W / 2, knee)]
  const eave = 1.1
  const roofL = L + 2.2
  const roofZ = 0.55

  const ribs = useMemo(() => {
    const n = Math.max(3, Math.round(L / 1.5))
    return Array.from({ length: n + 1 }, (_, i) => -L / 2 + 0.2 + (i * (L - 0.4)) / n)
  }, [L])

  const mullions = useMemo(() => {
    const n = Math.max(4, Math.round(W / 1.2))
    return Array.from({ length: n - 1 }, (_, i) => -W / 2 + ((i + 1) * W) / n)
  }, [W])

  const shapes = useMemo(() => ({ glass: profileShape(g, 0.12), wall: profileShape(g, 0), inner: profileShape(g, 0.25) }), [g])

  if (layer === 'base')
    return (
      <group>
        {/* chassi de aço */}
        <B s={[W - 0.2, BASE_H - 0.05, L - 0.2]} p={[0, (BASE_H - 0.05) / 2, 0]} m={mats.steel} />
        <B s={[W, 0.22, L]} p={[0, BASE_H + 0.11, 0]} m={mats.slab} />
      </group>
    )

  if (layer === 'estrutura')
    return (
      <group position-y={BASE_H + 0.22}>
        {/* pórticos em MLC acompanhando o telhado */}
        {ribs.map((z) =>
          sides.map((sd, i) => (
            <B key={`${z}-${i}`} s={[sd.len, 0.28, 0.12]} p={[sd.mid[0] - sd.n[0] * 0.2, sd.mid[1] - sd.n[1] * 0.2, z]} r={[0, 0, sd.a]} m={mats.glulam} />
          )),
        )}
        {/* pórtico frontal espesso — a "moldura" icônica da fachada */}
        {sides.map((sd, i) => (
          <B key={`front-${i}`} s={[sd.len + eave * 0.9, 0.42, 0.42]} p={[sd.mid[0] + sd.n[0] * 0.05 - sd.dir[0] * (i === 0 ? eave * 0.45 : -eave * 0.45), sd.mid[1] + sd.n[1] * 0.05 - sd.dir[1] * (i === 0 ? eave * 0.45 : -eave * 0.45), L / 2 + 0.75]} r={[0, 0, sd.a]} m={mats.glulam} />
        ))}
        {/* cumeeira */}
        <B s={[0.2, 0.32, L + 1.6]} p={[rx, rh - 0.3, 0.6]} m={mats.glulam} />
        {/* mezanino */}
        <B s={[W - 0.6, 0.18, L * 0.42]} p={[0, 2.8, -L / 2 + (L * 0.42) / 2 + 0.1]} m={mats.slab} />
        <B s={[0.16, 2.8, 0.16]} p={[-W / 2 + 1.4, 1.4, -L / 2 + L * 0.42]} m={mats.frame} />
        <B s={[0.16, 2.8, 0.16]} p={[W / 2 - 1.4, 1.4, -L / 2 + L * 0.42]} m={mats.frame} />
      </group>
    )

  if (layer === 'envelope')
    return (
      <group position-y={BASE_H + 0.22}>
        {/* oitão posterior e paredes laterais em madeira */}
        <ShapeMesh shape={shapes.wall} z={-L / 2} m={mats.cladV} cast flip />
        <ShapeMesh shape={shapes.inner} z={-L / 2 + 0.08} m={mats.interior} />
        {knee > 0.3 &&
          [-1, 1].map((sx) => <B key={sx} s={[0.16, knee, L]} p={[sx * (W / 2 - 0.08), knee / 2, 0]} m={mats.cladV} />)}

        {/* fachada de vidro do piso à cumeeira */}
        <ShapeMesh shape={shapes.glass} z={L / 2} m={mats.glass} />
        {mullions.map((x) => {
          const h = roofY(g, x) - 0.15
          return <B key={x} s={[0.07, h, 0.12]} p={[x, h / 2, L / 2]} m={mats.frame} cast={false} />
        })}
        {[2.8, 5.2].map((y) => {
          if (y > rh - 0.8) return null
          // largura disponível nessa altura
          const k = (y - knee) / (rh - knee)
          const left = y <= knee ? -W / 2 : -W / 2 + k * (rx + W / 2)
          const right = y <= knee ? W / 2 : W / 2 - k * (W / 2 - rx)
          return <B key={y} s={[right - left - 0.2, 0.08, 0.12]} p={[(left + right) / 2, y, L / 2]} m={mats.frame} cast={false} />
        })}
        <B s={[W, 0.1, 0.14]} p={[0, 0.05, L / 2]} m={mats.frame} cast={false} />

        {/* interior visível: living, lareira, ilha */}
        <B s={[W - 0.8, 0.02, L - 0.8]} p={[0, 0.01, 0]} m={mats.floor} cast={false} />
        <B s={[2.6, 0.42, 0.95]} p={[-0.4, 0.21, 0.6]} m={mats.fabric} />
        <B s={[1.2, 0.3, 0.7]} p={[-0.4, 0.15, 1.9]} m={mats.dark} />
        <B s={[2.2, 0.9, 0.8]} p={[0.6, 0.45, -L / 2 + L * 0.42 + 1.2]} m={mats.interior} />
        {/* guarda-corpo de vidro do mezanino */}
        <B s={[W - 3, 1, 0.03]} p={[0, 3.4, -L / 2 + L * 0.42 + 0.1]} m={mats.glass} cast={false} />

        {/* chaminé em pedra natural */}
        {tech.has('lareira') && (
          <group position={[-W / 2 + 1.3, 0, -L * 0.12]}>
            <B s={[1.1, rh + 0.7, 1.1]} p={[0, (rh + 0.7) / 2, 0]} m={mats.stone} />
            <B s={[1.3, 0.12, 1.3]} p={[0, rh + 0.76, 0]} m={mats.frame} />
            <mesh position={[0, 0.75, 0.56]}>
              <planeGeometry args={[0.8, 0.45]} />
              <primitive object={mats.flame} attach="material" />
            </mesh>
          </group>
        )}
      </group>
    )

  // cobertura
  const panels = tech.has('solar')
  const sd = sides[1]
  return (
    <group position-y={BASE_H + 0.22}>
      {sides.map((s, i) => {
        const ext = i === 0 ? -eave / 2 : eave / 2 // beiral prolonga para baixo
        const cx = s.mid[0] + s.dir[0] * ext
        const cy = s.mid[1] + s.dir[1] * ext
        return (
          <group key={i}>
            <B s={[s.len + eave + 0.15, 0.07, roofL]} p={[cx + s.n[0] * 0.17, cy + s.n[1] * 0.17, roofZ]} r={[0, 0, s.a]} m={mats.roof} />
            <B s={[s.len + eave + 0.1, 0.05, roofL]} p={[cx + s.n[0] * 0.02, cy + s.n[1] * 0.02, roofZ]} r={[0, 0, s.a]} m={mats.soffit} />
          </group>
        )
      })}
      <B s={[0.36, 0.1, roofL + 0.02]} p={[rx, rh + 0.22, roofZ]} m={mats.roof} />
      {panels &&
        Array.from({ length: Math.max(2, Math.floor((L - 1) / 1.15)) }, (_, i) =>
          [0.32, 0.62].map((f) => {
            const px = sd.mid[0] + sd.dir[0] * (f - 0.5) * sd.len + sd.n[0] * 0.28
            const py = sd.mid[1] + sd.dir[1] * (f - 0.5) * sd.len + sd.n[1] * 0.28
            return (
              <B
                key={`${i}-${f}`}
                s={[Math.min(1.7, sd.len * 0.27), 0.04, 1.05]}
                p={[px, py, -L / 2 + 0.9 + i * 1.15]}
                r={[0, 0, sd.a]}
                m={mats.solar}
              />
            )
          }),
        )}
    </group>
  )
}

/* ------------------------------------------------------------------ */
/* Volume ortogonal paramétrico: linha Quadrados e alas dos chalés     */
/* ------------------------------------------------------------------ */

export interface Vol {
  w: number
  l: number
  x: number
  z: number
  /** cota da base do volume acima do piso térreo (0 = térreo) */
  y0: number
  h: number
  /** lado "externo" para beiral e parede de pedra; 0 = volume isolado */
  side: -1 | 0 | 1
  walls: 'both' | 'outer'
  stone?: boolean
  brises?: boolean
  solar?: boolean
  chimney?: boolean
  /** projeção frontal sem apoio (balanço) — gera vigas aparentes */
  cantilever?: number
}

function VolumeLayer({ v, mats, layer, glow, led }: { v: Vol; mats: Mats; layer: LayerId; glow: number; led: string }) {
  const { w, l, x, z, y0, h, side } = v
  const ov = side === 0 ? 0.5 : 0.9
  const mullions = useMemo(() => {
    const n = Math.max(2, Math.round(w / 1.6))
    return Array.from({ length: n + 1 }, (_, i) => -w / 2 + (i * w) / n)
  }, [w])
  const sideWalls: (-1 | 1)[] = v.walls === 'both' ? [-1, 1] : side === 0 ? [-1, 1] : [side as -1 | 1]

  if (layer === 'base')
    return (
      <group position={[x, y0, z]}>
        {y0 === 0 && <B s={[w - 0.2, BASE_H - 0.05, l - 0.2]} p={[0, (BASE_H - 0.05) / 2, 0]} m={mats.steel} />}
        <B s={[w, 0.22, l]} p={[0, BASE_H + 0.11, 0]} m={mats.slab} />
      </group>
    )

  if (layer === 'estrutura')
    return (
      <group position={[x, y0 + BASE_H + 0.22, z]}>
        {[-1, 1].map((sx) => (
          <B key={sx} s={[0.14, h, 0.14]} p={[sx * (w / 2 - 0.07) + (side !== 0 && sx === side ? side * 0.6 : 0), h / 2, l / 2 + (side !== 0 ? 1.1 : 0.05)]} m={mats.frame} />
        ))}
        {Array.from({ length: Math.round(w / 2) + 1 }, (_, i) => (
          <B key={i} s={[0.12, 0.3, l + (side !== 0 ? 1.4 : 0.2)]} p={[-w / 2 + (i * w) / Math.round(w / 2), h - 0.25, side !== 0 ? 0.6 : 0]} m={mats.glulam} />
        ))}
        {/* vigas metálicas do balanço */}
        {v.cantilever &&
          [-1, 1].map((sx) => <B key={`c${sx}`} s={[0.22, 0.45, l]} p={[sx * (w / 2 - 0.3), -0.2, 0]} m={mats.steel} />)}
      </group>
    )

  if (layer === 'envelope')
    return (
      <group position={[x, y0 + BASE_H + 0.22, z]}>
        <B s={[w, h - 0.1, 0.16]} p={[0, (h - 0.1) / 2, -l / 2 + 0.08]} m={mats.cladV} />
        {sideWalls.map((sx) => (
          <B key={sx} s={[0.16, h - 0.1, l]} p={[sx * (w / 2 - 0.08), (h - 0.1) / 2, 0]} m={v.stone && sx === sideWalls[0] ? mats.stone : mats.cladV} />
        ))}
        <B s={[w - 0.2, 0.02, l - 0.4]} p={[0, 0.01, 0]} m={mats.floor} cast={false} />
        <B s={[w - 0.4, h - 0.2, 0.02]} p={[0, (h - 0.2) / 2, -l / 2 + 0.2]} m={mats.interior} cast={false} />
        <mesh position={[0, (h - 0.1) / 2, l / 2]} material={mats.glass}>
          <planeGeometry args={[w, h - 0.1]} />
        </mesh>
        {mullions.map((mx) => (
          <B key={mx} s={[0.07, h - 0.1, 0.12]} p={[mx, (h - 0.1) / 2, l / 2]} m={mats.frame} cast={false} />
        ))}
        <B s={[Math.min(2.4, w * 0.4), 0.5, 2]} p={[0, 0.25, -0.6]} m={mats.fabric} />
        {v.brises &&
          Array.from({ length: Math.floor((w * 0.35) / 0.22) }, (_, i) => (
            <B key={i} s={[0.07, h - 0.2, 0.18]} p={[(side || 1) * (w / 2 - 0.2 - i * 0.22), (h - 0.2) / 2, l / 2 + 0.5]} m={mats.cladV} />
          ))}
        {v.chimney && (
          <group position={[-w / 2 - 0.55, 0, -l * 0.15]}>
            <B s={[1.1, h + 2.6, 1.1]} p={[0, (h + 2.6) / 2 - 0.3, 0]} m={mats.stone} />
            <B s={[1.3, 0.12, 1.3]} p={[0, h + 2.36, 0]} m={mats.frame} />
          </group>
        )}
        <pointLight position={[0, h * 0.7, 0.8]} color={led} intensity={glow * (w * 1.6)} distance={Math.max(8, w)} decay={2} />
      </group>
    )

  const ox = side * 0.45
  return (
    <group position={[x, y0 + BASE_H + 0.22, z]}>
      <B s={[w + ov, 0.1, l + (side !== 0 ? 1.6 : 1)]} p={[ox, h + 0.06, side !== 0 ? 0.6 : 0.3]} m={mats.roof} />
      <B s={[w + ov, 0.36, 0.06]} p={[ox, h - 0.1, l / 2 + (side !== 0 ? 1.4 : 0.8)]} m={mats.frame} />
      <B s={[w + ov - 0.1, 0.05, l + (side !== 0 ? 1.5 : 0.9)]} p={[ox, h - 0.02, side !== 0 ? 0.6 : 0.3]} m={mats.soffit} />
      <B s={[w + ov - 0.2, 0.03, 0.04]} p={[ox, h - 0.06, l / 2 + (side !== 0 ? 1.34 : 0.74)]} m={mats.led} cast={false} />
      {v.solar &&
        Array.from({ length: Math.max(1, Math.floor((l - 1.5) / 1.2)) }, (_, r) =>
          Array.from({ length: Math.max(1, Math.floor((w - 1.5) / 1.8)) }, (_, c) => (
            <B key={`${r}-${c}`} s={[1.7, 0.04, 1.05]} p={[-w / 2 + 1.6 + c * 1.8, h + 0.32, -l / 2 + 1.2 + r * 1.2]} r={[-0.18, 0, 0]} m={mats.solar} />
          )),
        )}
    </group>
  )
}

/* ------------------------------------------------------------------ */
/* Composição                                                         */
/* ------------------------------------------------------------------ */

export interface ChaletLayout {
  frame: FrameGeo | null
  volumes: Vol[]
  houseZ: number
  front: number
  width: number
  lotW: number
  lotD: number
  top: number
  pool: { w: number; d: number; x: number; z: number }
  deck: { w: number; d: number; x: number; z: number }
}

const H1 = 3.2

function quadradoVolumes(sil: string, W: number, L: number, houseZ: number, tech: Set<TechId>): Vol[] {
  const front = houseZ + L / 2
  const up = H1 + 0.12
  const solar = tech.has('solar')
  const chimney = tech.has('lareira')
  if (sil === 'patio') {
    const wa = W * 0.56
    const wb = W - wa
    return [
      { w: wa, l: L, x: -W / 2 + wa / 2, z: houseZ, y0: 0, h: H1, side: 0, walls: 'both', stone: true, chimney },
      { w: wb, l: L * 0.5, x: W / 2 - wb / 2, z: houseZ - L / 4, y0: 0, h: H1, side: 0, walls: 'both' },
      { w: wa, l: L * 0.82, x: -W / 2 + wa / 2, z: houseZ - L * 0.09, y0: up, h: 3.0, side: 0, walls: 'both', solar, brises: W > 12 },
    ]
  }
  if (sil === 'escalonado') {
    const wu = W * 0.58
    return [
      { w: W, l: L, x: 0, z: houseZ, y0: 0, h: H1, side: 0, walls: 'both', stone: true, chimney },
      { w: wu, l: L * 0.68, x: -W / 2 + wu / 2 + 0.4, z: houseZ - L * 0.16, y0: up, h: 3.0, side: 0, walls: 'both', solar, brises: W > 12 },
    ]
  }
  // balanço frontal (padrão)
  const wu = W * 0.82
  const lu = L * 0.78
  return [
    { w: W, l: L, x: 0, z: houseZ, y0: 0, h: H1, side: 0, walls: 'both', stone: true, chimney },
    { w: wu, l: lu, x: W * 0.09, z: front + 2.4 - lu / 2, y0: up, h: 3.0, side: 0, walls: 'both', solar, brises: W > 12, cantilever: 2.4 },
  ]
}

// eslint-disable-next-line react-refresh/only-export-components -- função pura compartilhada com a cena
export function chaletLayout(e: Est, tech: Set<TechId>): ChaletLayout {
  const m = e.model
  const W = m.geo.frameW
  const L = m.geo.frameL
  // terrenos muito grandes (terreno próprio) são enquadrados: a cena mostra a casa e o entorno imediato;
  // as medidas reais seguem nas etiquetas e na ficha
  const lotW = Math.min(e.lot.w, 60)
  const lotD = Math.min(e.lot.d, 36)
  const houseZ = -lotD / 2 + 3 + L / 2
  let frame: FrameGeo | null = null
  let volumes: Vol[]
  let top: number

  if (m.line === 'chale') {
    const rh = (m.height ?? 7.5) - BASE_H - 0.22 - 0.25
    frame = { W, L, knee: Math.min(e.silhouette.knee, rh - 2), rx: e.silhouette.ridge * W, rh }
    top = rh
    let cursorL = -W / 2
    let cursorR = W / 2
    volumes = m.geo.wings.map((wg, i): Vol => {
      const side: -1 | 1 = i % 2 === 0 ? -1 : 1
      const x = side === -1 ? cursorL - wg.w / 2 : cursorR + wg.w / 2
      if (side === -1) cursorL -= wg.w
      else cursorR += wg.w
      return { ...wg, x, z: houseZ - L / 2 + wg.l / 2, y0: 0, h: H1, side, walls: 'outer', stone: side === -1, brises: m.lots === 4 }
    })
  } else {
    volumes = quadradoVolumes(e.silhouette.id, W, L, houseZ, tech)
    top = H1 * 2 + 0.4
  }

  const xs = [...volumes.flatMap((v) => [v.x - v.w / 2, v.x + v.w / 2]), ...(frame ? [-W / 2, W / 2] : [])]
  const width = Math.max(...xs) - Math.min(...xs)
  const front = houseZ + L / 2
  const [pd, pw] = m.geo.pool
  const deckD = m.lots === 1 ? 3.4 : m.lots === 2 ? 4.4 : 5.2
  const deckW = Math.min(lotW - 1, Math.max(W + 1, width * (m.lots === 1 ? 1 : 0.86)))
  const extra = m.lots === 1 ? 0 : 0.4
  return {
    frame,
    volumes,
    houseZ,
    front,
    width,
    lotW,
    lotD,
    top,
    deck: { w: deckW, d: deckD, x: 0, z: front + deckD / 2 + extra },
    pool: {
      w: pw,
      d: pd,
      x: m.lots === 1 ? W / 2 - pw / 2 - 0.4 : m.lots === 2 ? 0.8 : 2.5,
      z: front + 0.9 + pd / 2 + extra,
    },
  }
}

export default function ChaletModel({
  e, tech, mood, brandName, brandColor, buildId, exploded, still, landscape, pace = 0.32, labels = true,
}: {
  e: Est
  tech: Set<TechId>
  mood: MoodId
  brandName: string
  brandColor: string
  buildId: number
  exploded: boolean
  still: boolean
  landscape: string
  pace?: number
  /** etiquetas das camadas na vista explodida */
  labels?: boolean
}) {
  const mats = useMaterials(e, mood, brandColor)
  const lay = useMemo(() => chaletLayout(e, tech), [e, tech])
  const { frame: g, volumes, houseZ, deck, pool } = lay
  const glow = MOOD_GLOW[mood]
  const ctx = useMemo(() => ({ buildId, exploded, still, spacing: lay.top * 0.62, pace }), [buildId, exploded, still, lay.top, pace])

  const layers: LayerId[] = ['base', 'estrutura', 'envelope', 'cobertura']
  const nB = Math.max(3, Math.round(deck.w / 4))
  const bollards = Array.from({ length: nB }, (_, i) => -deck.w / 2 + 0.4 + (i * (deck.w - 0.8)) / (nB - 1))

  return (
    <BuildCtx.Provider value={ctx}>
      {layers.map((layer, i) => (
        <Part key={`${buildId}-${layer}`} order={i} layer={layer} drop={layer === 'cobertura' ? 10 : 7}>
          {g && (
            <group position-z={houseZ}>
              <AFrameLayer g={g} mats={mats} tech={tech} layer={layer} />
            </group>
          )}
          {volumes.map((v, k) => (
            <VolumeLayer key={k} v={v} mats={mats} layer={layer} glow={glow} led={e.led.color} />
          ))}
          <Label
            title={CHALET_LAYERS[i].name}
            sub={CHALET_LAYERS[i].detail}
            visible={exploded && labels}
            align="right"
            height={1.1}
            position={[-lay.width / 2 - 4.6, layer === 'base' ? 0.4 : layer === 'estrutura' ? 2.5 : layer === 'envelope' ? 2 : lay.top, houseZ]}
          />
        </Part>
      ))}

      {g && <pointLight position={[0, 3, houseZ + 1]} color={e.led.color} intensity={glow * 26} distance={14} decay={2} />}

      {/* deck, piscina e lazer */}
      <Part key={`${buildId}-deck`} order={4}>
        <B s={[deck.w, BASE_H + 0.1, deck.d]} p={[deck.x, (BASE_H + 0.1) / 2, deck.z]} m={mats.stone} />
        <B s={[deck.w - 0.1, 0.1, deck.d - 0.1]} p={[deck.x, BASE_H + 0.15, deck.z]} m={mats.deck} />
        {/* escada frontal em pedra */}
        {[0, 1, 2].map((i) => (
          <B key={i} s={[2.4, 0.18, 0.4]} p={[-deck.w * 0.18, 0.09 + i * 0.18, deck.z + deck.d / 2 + 0.85 - i * 0.4]} m={mats.stone} />
        ))}
        {/* luminárias balizadoras */}
        {bollards.map((bx) => (
          <group key={bx} position={[bx, 0, deck.z + deck.d / 2 + 0.35]}>
            <B s={[0.12, 0.7, 0.12]} p={[0, 0.35, 0]} m={mats.frame} />
            <B s={[0.1, 0.12, 0.1]} p={[0, 0.6, 0.012]} m={mats.led} cast={false} />
          </group>
        ))}
      </Part>

      {tech.has('piscina') && (
        <Part key={`${buildId}-pool`} order={5} drop={4}>
          <group position={[pool.x, 0, pool.z]}>
            <B s={[pool.w + 0.7, BASE_H + 0.28, pool.d + 0.7]} p={[0, (BASE_H + 0.28) / 2, 0]} m={mats.stone} />
            <mesh position={[0, BASE_H + 0.285, 0]} rotation-x={-Math.PI / 2} material={mats.water} receiveShadow>
              <planeGeometry args={[pool.w, pool.d]} />
            </mesh>
            {/* borda infinita: lâmina d'água escorrendo */}
            <mesh position={[0, (BASE_H + 0.28) / 2, pool.d / 2 + 0.36]} material={mats.water}>
              <planeGeometry args={[pool.w, BASE_H + 0.26]} />
            </mesh>
            <pointLight position={[0, 0.2, 0]} color="#5FD4E6" intensity={glow * 6} distance={pool.w} decay={2} />
          </group>
        </Part>
      )}

      {tech.has('wellness') && (
        <Part key={`${buildId}-well`} order={6} drop={5}>
          <group position={[-deck.w / 2 + 1.6, BASE_H + 0.2, deck.z - 0.4]}>
            <B s={[2.2, 2.3, 2]} p={[0, 1.15, 0]} m={mats.cladV} />
            <mesh position={[0.3, 1.1, 1.01]} material={mats.interior}>
              <planeGeometry args={[0.9, 1.8]} />
            </mesh>
            <B s={[2.4, 0.08, 2.2]} p={[0, 2.34, 0]} m={mats.roof} />
          </group>
          <group position={[pool.x - pool.w / 2 - 1.6, BASE_H + 0.2, pool.z]}>
            <mesh castShadow receiveShadow material={mats.stone} position-y={0.12}>
              <cylinderGeometry args={[1.25, 1.25, 0.5, 40]} />
            </mesh>
            <mesh position-y={0.38} rotation-x={-Math.PI / 2} material={mats.water}>
              <circleGeometry args={[1.05, 40]} />
            </mesh>
          </group>
        </Part>
      )}

      {tech.has('firepit') && <FireLounge order={6} buildId={buildId} mats={mats} position={[deck.w / 2 - 2.4, BASE_H + 0.2, deck.z + 0.2]} glow={glow} />}

      <Totem key={`totem-${buildId}`} buildId={buildId} name={brandName} color={brandColor} mats={mats} position={[-lay.lotW / 2 + 1.4, 0, lay.lotD / 2 - 1.4]} />

      <Landscape lotW={lay.lotW} lotD={lay.lotD} width={lay.width} kind={landscape} buildId={buildId} />
    </BuildCtx.Provider>
  )
}

function FireLounge({ order, buildId, mats, position, glow }: { order: number; buildId: number; mats: Mats; position: [number, number, number]; glow: number }) {
  const light = useRef<THREE.PointLight>(null)
  const flame = useRef<THREE.Mesh>(null)
  useFrame((s) => {
    const t = s.clock.elapsedTime
    const f = 0.8 + Math.sin(t * 13) * 0.08 + Math.sin(t * 7.3) * 0.1 + Math.sin(t * 23) * 0.05
    if (light.current) light.current.intensity = (4 + glow * 4) * f
    if (flame.current) flame.current.scale.set(1, f * 1.1, 1)
  })
  return (
    <Part key={`${buildId}-fire`} order={order} drop={5}>
      <group position={position}>
        <mesh castShadow receiveShadow material={mats.stone} position-y={0.18}>
          <cylinderGeometry args={[0.65, 0.7, 0.36, 32]} />
        </mesh>
        <mesh ref={flame} position-y={0.5} material={mats.flame}>
          <coneGeometry args={[0.32, 0.6, 12]} />
        </mesh>
        <pointLight ref={light} position={[0, 0.9, 0]} color="#FF8A3D" distance={7} decay={2} />
        {/* sofá em L */}
        <B s={[2.6, 0.42, 0.8]} p={[0, 0.21, -1.4]} m={mats.fabric} />
        <B s={[0.8, 0.42, 2.2]} p={[-1.5, 0.21, -0.7]} m={mats.fabric} />
      </group>
    </Part>
  )
}

function Totem({ name, color, mats, position, buildId }: { name: string; color: string; mats: Mats; position: [number, number, number]; buildId: number }) {
  const tex = useMemo(() => brandTexture(name || 'Modular Swiss', monogram(name), color), [name, color])
  useEffect(() => () => tex.dispose(), [tex])
  return (
    <Part key={`${buildId}-totem`} order={7} drop={5}>
      <group position={position} rotation-y={0.35}>
        <B s={[1.3, 2.05, 0.3]} p={[0, 1.02, 0]} m={mats.dark} />
        <mesh position={[0, 1.02, 0.152]}>
          <planeGeometry args={[1.2, 1.8]} />
          <meshStandardMaterial map={tex} roughness={0.5} emissive="#ffffff" emissiveMap={tex} emissiveIntensity={0.18} />
        </mesh>
        <B s={[1.3, 0.05, 0.32]} p={[0, 2.06, 0]} m={mats.accent} />
        <B s={[1.6, 0.14, 0.6]} p={[0, 0.07, 0]} m={mats.stone} />
      </group>
    </Part>
  )
}

/* ------------------------------------------------------------------ */
/* Paisagismo procedural (determinístico)                             */
/* ------------------------------------------------------------------ */

function Landscape({ lotW, lotD, width, kind, buildId }: { lotW: number; lotD: number; width: number; kind: string; buildId: number }) {
  const hd = lotD / 2
  const items = useMemo(() => {
    let seed = 42
    const r = () => {
      seed = (seed * 16807) % 2147483647
      return (seed - 1) / 2147483646
    }
    const out: { x: number; z: number; s: number; t: 'tree' | 'bush' | 'flower' }[] = []
    // fundo do lote e laterais
    for (let i = 0; i < 26; i++) {
      const x = -lotW / 2 - 6 + r() * (lotW + 12)
      const z = -hd - 0.5 - r() * 9
      out.push({ x, z, s: 0.8 + r() * 0.8, t: 'tree' })
    }
    for (let i = 0; i < 10; i++) {
      const side = i % 2 ? 1 : -1
      out.push({ x: side * (lotW / 2 + 4 + r() * 8), z: -hd + 1 + r() * (lotD * 0.45), s: 0.7 + r() * 0.7, t: 'tree' })
    }
    // canteiros ao longo da frente
    for (let i = 0; i < Math.round(lotW / 1.6); i++) {
      const x = -lotW / 2 + 0.8 + i * 1.6 + r() * 0.4
      if (Math.abs(x) > width / 2 + 0.5 || r() > 0.5) out.push({ x, z: hd - 1.2 + r() * 0.6, s: 0.5 + r() * 0.4, t: r() > 0.4 ? 'bush' : 'flower' })
    }
    for (let i = 0; i < 12; i++) out.push({ x: -lotW / 2 + r() * lotW, z: -hd + 0.7 + r() * 1, s: 0.6 + r() * 0.5, t: 'bush' })
    return out
  }, [lotW, lotD, hd, width])

  const tropical = kind === 'tropical'
  const leaf = useMemo(() => new THREE.MeshStandardMaterial({ color: tropical ? '#3E6B2E' : '#25402F', roughness: 0.9, flatShading: true }), [tropical])
  const bushM = useMemo(() => new THREE.MeshStandardMaterial({ color: tropical ? '#4F7A35' : '#3A5A3C', roughness: 0.95, flatShading: true }), [tropical])
  const flowerM = useMemo(() => new THREE.MeshStandardMaterial({ color: tropical ? '#D2387A' : '#7D8FD6', roughness: 0.8, flatShading: true }), [tropical])
  const trunk = useMemo(() => new THREE.MeshStandardMaterial({ color: '#4A3626', roughness: 1 }), [])
  useEffect(() => () => [leaf, bushM, flowerM, trunk].forEach((m) => m.dispose()), [leaf, bushM, flowerM, trunk])

  return (
    <Part key={`${buildId}-land`} order={3} drop={0.001}>
      {items.map((it, i) => {
        if (it.t === 'tree') {
          return tropical ? (
            <group key={i} position={[it.x, 0, it.z]} scale={it.s}>
              <mesh material={trunk} position-y={2.6} castShadow>
                <cylinderGeometry args={[0.12, 0.18, 5.2, 6]} />
              </mesh>
              {[0, 1, 2, 3, 4, 5].map((k) => (
                <mesh key={k} material={leaf} position={[Math.cos(k) * 0.9, 5.1, Math.sin(k) * 0.9]} rotation={[Math.sin(k) * 0.9, k, Math.cos(k) * 0.9]} castShadow>
                  <coneGeometry args={[0.45, 2.2, 4]} />
                </mesh>
              ))}
            </group>
          ) : (
            <group key={i} position={[it.x, 0, it.z]} scale={it.s}>
              <mesh material={trunk} position-y={0.6} castShadow>
                <cylinderGeometry args={[0.12, 0.16, 1.2, 6]} />
              </mesh>
              {[0, 1, 2].map((k) => (
                <mesh key={k} material={leaf} position-y={1.9 + k * 1.3} castShadow>
                  <coneGeometry args={[1.6 - k * 0.42, 2.4, 7]} />
                </mesh>
              ))}
            </group>
          )
        }
        return (
          <mesh key={i} material={it.t === 'flower' ? flowerM : bushM} position={[it.x, it.s * 0.35, it.z]} scale={[it.s, it.s * 0.75, it.s]} castShadow>
            <icosahedronGeometry args={[0.6, 0]} />
          </mesh>
        )
      })}
    </Part>
  )
}

/** etiqueta em sprite com fade — substitui portais DOM dentro do canvas */
export function Label({
  title, sub, position, visible = true, height = 0.8, align = 'center',
}: { title: string; sub?: string; position: [number, number, number]; visible?: boolean; height?: number; align?: 'left' | 'right' | 'center' }) {
  const { texture, aspect } = useMemo(() => labelTexture(title, sub, align), [title, sub, align])
  useEffect(() => () => texture.dispose(), [texture])
  const mat = useRef<THREE.SpriteMaterial>(null)
  useFrame((_, dt) => {
    if (mat.current) mat.current.opacity = THREE.MathUtils.damp(mat.current.opacity, visible ? 1 : 0, 6, dt)
  })
  return (
    <sprite position={position} scale={[height * aspect, height, 1]} renderOrder={10}>
      <spriteMaterial ref={mat} map={texture} transparent opacity={0} depthTest={false} toneMapped={false} />
    </sprite>
  )
}
