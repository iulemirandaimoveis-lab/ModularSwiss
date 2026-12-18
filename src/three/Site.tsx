import { useMemo, type ReactNode } from 'react'
import * as THREE from 'three'
import { MODULE_DEPTH as D, MODULE_HEIGHT as H, type Finish } from '../data/content'
import type { Massing } from '../lib/configurator'
import { useFrame } from '@react-three/fiber'
import {
  CONCRETE, LAMP, LEAVES, LEAVES_BLOOM, LED, METAL_DARK, PALM_LEAF, TRUNK, finishMats, flat, siteMat,
} from './materials'

/**
 * Implantação: lote gramado, calçada e rua, carport com veículos, piscina com borda de pedra,
 * muros de divisa e paisagismo tropical (palmeiras, árvores, buganvílias e balizadores).
 */
export default function Site({ massing, finish, tone }: { massing: Massing; finish: Finish; tone: 'ink' | 'paper' }) {
  const { lot, carport, pool } = massing
  const mats = finishMats(finish)
  const front = lot.z + lot.d / 2
  const back = lot.z - lot.d / 2
  const left = lot.x - lot.w / 2
  const right = lot.x + lot.w / 2

  const plants = useMemo(() => planting(massing), [massing])

  return (
    <group>
      {/* entorno */}
      <mesh rotation-x={-Math.PI / 2} position-y={-0.02} receiveShadow>
        <circleGeometry args={[600, 64]} />
        <meshStandardMaterial color={tone === 'ink' ? '#22262a' : '#dcdcd8'} roughness={1} />
      </mesh>
      {/* rua e calçada */}
      <mesh rotation-x={-Math.PI / 2} position={[lot.x, -0.01, front + 2 + 4]} receiveShadow material={flat('#2b2d30', 0.95)}>
        <planeGeometry args={[lot.w + 60, 8]} />
      </mesh>
      {Array.from({ length: Math.ceil((lot.w + 60) / 4) }, (_, i) => (
        <mesh key={i} rotation-x={-Math.PI / 2} position={[lot.x - (lot.w + 60) / 2 + i * 4 + 1, 0, front + 6]} material={flat('#e9e3cf', 0.6)}>
          <planeGeometry args={[2, 0.12]} />
        </mesh>
      ))}
      <mesh position={[lot.x, 0.07, front + 1]} receiveShadow material={siteMat('paving', lot.w + 60, 2)}>
        <boxGeometry args={[lot.w + 60, 0.14, 2]} />
      </mesh>

      {/* lote gramado */}
      <mesh rotation-x={-Math.PI / 2} position={[lot.x, 0.005, lot.z]} receiveShadow material={siteMat('grass', lot.w, lot.d)}>
        <planeGeometry args={[lot.w, lot.d]} />
      </mesh>

      {/* meio-fio entre calçada e rua */}
      <mesh position={[lot.x, 0.07, front + 2.05]} castShadow receiveShadow material={CONCRETE}>
        <boxGeometry args={[lot.w + 60, 0.16, 0.16]} />
      </mesh>
      {/* vizinhança: lotes laterais e de fundos em massa neutra (contexto de condomínio) */}
      {tone === 'ink' && (
        <>
          <Neighbor x={left - lot.w / 2 - 1.5} z={lot.z} w={lot.w} d={lot.d} two seed={11} />
          <Neighbor x={right + lot.w / 2 + 1.5} z={lot.z} w={lot.w} d={lot.d} two={false} seed={12} />
        </>
      )}

      {/* faixa edificável (recuos) no lote real */}
      {massing.envelope && <Envelope r={massing.envelope} ok={massing.fit.fits} />}

      {/* acesso de pedestres e acesso de veículos */}
      <mesh rotation-x={-Math.PI / 2} position={[pathX(massing), 0.02, front - 2.2]} receiveShadow material={siteMat('paving', 1.6, 4.4)}>
        <planeGeometry args={[1.6, 4.4]} />
      </mesh>
      {carport && (
        <>
          <mesh rotation-x={-Math.PI / 2} position={[carport.x, 0.02, (carport.z - D / 2 + front) / 2]} receiveShadow material={siteMat('paving', carport.w, front - carport.z + D / 2)}>
            <planeGeometry args={[carport.w, front - carport.z + D / 2]} />
          </mesh>
          <Carport c={carport} finish={finish} />
        </>
      )}

      {/* piscina */}
      {pool && (
        <group position={[pool.x, 0, pool.z]}>
          <mesh rotation-x={-Math.PI / 2} position-y={0.02} receiveShadow material={siteMat('paving', pool.w + 2.4, pool.d + 2.4)}>
            <planeGeometry args={[pool.w + 2.4, pool.d + 2.4]} />
          </mesh>
          <Water w={pool.w} d={pool.d} />
          {/* borda */}
          {([[0, pool.d / 2 + 0.15, pool.w + 0.6, 0.3], [0, -pool.d / 2 - 0.15, pool.w + 0.6, 0.3]] as const).map(([x, z, w, d], i) => (
            <mesh key={i} position={[x, 0.08, z]} castShadow receiveShadow material={flat('#cfcac0', 0.8)}>
              <boxGeometry args={[w, 0.1, d]} />
            </mesh>
          ))}
          {[-1, 1].map((s) => (
            <mesh key={s} position={[s * (pool.w / 2 + 0.15), 0.08, 0]} castShadow receiveShadow material={flat('#cfcac0', 0.8)}>
              <boxGeometry args={[0.3, 0.1, pool.d]} />
            </mesh>
          ))}
          <mesh position={[0, 0.05, pool.d / 2 - 0.1]} material={LED}>
            <boxGeometry args={[pool.w - 0.4, 0.02, 0.04]} />
          </mesh>
        </group>
      )}

      {/* muros de divisa: laterais e fundos */}
      <Wall x={lot.x} z={back + 0.1} w={lot.w} rot={0} mats={mats} />
      <Wall x={left + 0.1} z={lot.z - 1} w={lot.d - 2} rot={Math.PI / 2} mats={mats} />
      <Wall x={right - 0.1} z={lot.z - 1} w={lot.d - 2} rot={Math.PI / 2} mats={mats} />

      {/* totem de número */}
      <group position={[pathX(massing) - 1.4, 0, front - 0.6]}>
        <mesh position={[0, 1.1, 0]} castShadow material={mats.cladding(0.9, 2.2)}>
          <boxGeometry args={[0.9, 2.2, 0.35]} />
        </mesh>
        <mesh position={[0, 1.5, 0.18]} material={METAL_DARK}>
          <boxGeometry args={[0.5, 0.25, 0.02]} />
        </mesh>
      </group>

      {plants}
    </group>
  )
}

/** acesso social: alinhado ao core (porta) quando existe */
function pathX(m: Massing) {
  const core = m.modules.find((x) => x.kind === 'core' && x.level === 0)
  return core ? core.x + core.width / 2 - 0.95 : m.lot.x
}

function Envelope({ r, ok }: { r: NonNullable<Massing['envelope']>; ok: boolean }) {
  const m = flat(ok ? '#9fd3b4' : '#e0524a', 0.6)
  const t = 0.12
  const segs: [number, number, number, number][] = [
    [r.x, r.z - r.d / 2, r.w, t],
    [r.x, r.z + r.d / 2, r.w, t],
    [r.x - r.w / 2, r.z, t, r.d],
    [r.x + r.w / 2, r.z, t, r.d],
  ]
  return (
    <>
      {segs.map(([x, z, w, d], i) => (
        <mesh key={i} position={[x, 0.03, z]} rotation-x={-Math.PI / 2} material={m}>
          <planeGeometry args={[w, d]} />
        </mesh>
      ))}
    </>
  )
}

function Wall({ x, z, w, rot, mats }: { x: number; z: number; w: number; rot: number; mats: ReturnType<typeof finishMats> }) {
  return (
    <mesh position={[x, 0.8, z]} rotation-y={rot} castShadow receiveShadow material={mats.cladding(w, 1.6)}>
      <boxGeometry args={[w, 1.6, 0.2]} />
    </mesh>
  )
}

function Carport({ c, finish }: { c: NonNullable<Massing['carport']>; finish: Finish }) {
  const mats = finishMats(finish)
  const cars = Math.round(c.w / 3)
  return (
    <group position={[c.x, 0, c.z]}>
      {/* laje plana em balanço (como na Residência Padrão) quando não há pavimento superior */}
      {!c.covered && (
        <>
          <mesh position={[0, H - 0.18, 0.3]} castShadow receiveShadow material={mats.fascia}>
            <boxGeometry args={[c.w, 0.36, D + 0.6]} />
          </mesh>
          <mesh position={[0, H - 0.37, 0.3]} material={mats.planks(c.w, D + 0.6)}>
            <boxGeometry args={[c.w - 0.04, 0.02, D + 0.56]} />
          </mesh>
          <mesh position={[0, H - 0.39, D / 2 + 0.3]} material={LED}>
            <boxGeometry args={[c.w - 0.4, 0.02, 0.04]} />
          </mesh>
        </>
      )}
      <mesh position={[-c.w / 2 + 0.15, H / 2, D / 2 - 0.2]} castShadow material={mats.fascia}>
        <boxGeometry args={[0.25, H, 0.25]} />
      </mesh>
      {Array.from({ length: cars }, (_, i) => (
        <Car key={i} x={-c.w / 2 + 1.5 + i * 3} color={CAR_COLORS[i % CAR_COLORS.length]} />
      ))}
    </group>
  )
}

const CAR_COLORS = ['#141517', '#e8e8e6', '#3b3d40']

function Car({ x, color }: { x: number; color: string }) {
  const body = flat(color, 0.25, 0.6)
  const glass = flat('#0e1418', 0.1, 0.4)
  const tyre = flat('#0b0b0b', 0.9)
  return (
    <group position={[x, 0, 0.4]}>
      <mesh position={[0, 0.62, 0]} castShadow material={body}>
        <boxGeometry args={[1.85, 0.75, 4.6]} />
      </mesh>
      <mesh position={[0, 1.22, -0.15]} castShadow material={glass}>
        <boxGeometry args={[1.65, 0.5, 2.5]} />
      </mesh>
      <mesh position={[0, 1.49, -0.15]} castShadow material={body}>
        <boxGeometry args={[1.6, 0.06, 2.3]} />
      </mesh>
      {[-1, 1].flatMap((sx) =>
        [-1, 1].map((sz) => (
          <mesh key={`${sx}${sz}`} position={[sx * 0.88, 0.36, sz * 1.45]} rotation-z={Math.PI / 2} material={tyre}>
            <cylinderGeometry args={[0.36, 0.36, 0.26, 14]} />
          </mesh>
        )),
      )}
      {[-1, 1].map((sx) => (
        <mesh key={sx} position={[sx * 0.6, 0.78, 2.31]} material={LED}>
          <boxGeometry args={[0.4, 0.06, 0.02]} />
        </mesh>
      ))}
    </group>
  )
}

/* paisagismo determinístico */

function rng(seed: number) {
  let s = seed
  return () => {
    s = (s * 16807) % 2147483647
    return (s - 1) / 2147483646
  }
}

function Palm({ position, h, seed = 1 }: { position: [number, number, number]; h: number; seed?: number }) {
  const r = rng(seed * 97 + 13)
  const lean = (r() - 0.5) * 0.12
  const fronds = 11
  return (
    <group position={position} rotation-z={lean}>
      {/* tronco levemente cônico com anéis */}
      <mesh position={[0, h / 2, 0]} castShadow material={TRUNK}>
        <cylinderGeometry args={[0.11, 0.18, h, 10]} />
      </mesh>
      {Array.from({ length: Math.floor(h / 0.55) }, (_, i) => (
        <mesh key={i} position={[0, 0.4 + i * 0.55, 0]} material={TRUNK}>
          <torusGeometry args={[0.17 - (i * 0.05) / h, 0.025, 4, 10]} />
        </mesh>
      ))}
      {/* folhas arqueadas: cada folha em 4 segmentos que se curvam para baixo */}
      {Array.from({ length: fronds }, (_, i) => {
        const a = (i / fronds) * Math.PI * 2 + r() * 0.3
        const tilt = -0.15 - r() * 0.35
        return (
          <group key={i} position={[0, h, 0]} rotation={[0, a, 0]}>
            <Frond tilt={tilt} len={1.9 + r() * 0.5} />
          </group>
        )
      })}
    </group>
  )
}

function Frond({ tilt, len }: { tilt: number; len: number }) {
  const seg = len / 4
  // segmentos encadeados: cada um gira um pouco mais, formando o arco da folha
  let node: ReactNode = null
  for (let i = 3; i >= 0; i--) {
    const w = 0.55 - i * 0.1
    node = (
      <group position={[i === 0 ? 0 : seg, 0, 0]} rotation-z={i === 0 ? tilt : -0.32}>
        <mesh position={[seg / 2, 0, 0]} castShadow material={PALM_LEAF}>
          <boxGeometry args={[seg, 0.02, w]} />
        </mesh>
        {node}
      </group>
    )
  }
  return node
}

function Tree({ position, s, bloom = false, seed = 1 }: { position: [number, number, number]; s: number; bloom?: boolean; seed?: number }) {
  // copa em lóbulos (5–7 esferas suaves) com variação de tom — silhueta orgânica, não poliédrica
  const lobes = useMemo(() => {
    const r = rng(seed * 131 + 7)
    const n = 5 + Math.floor(r() * 3)
    return Array.from({ length: n }, (_, i) => {
      const a = (i / n) * Math.PI * 2 + r()
      const rad = i === 0 ? 0 : 0.55 + r() * 0.35
      return {
        p: [Math.cos(a) * rad * s, (2.6 + (i === 0 ? 0.5 : r() * 0.7)) * s, Math.sin(a) * rad * s] as [number, number, number],
        k: (i === 0 ? 1.05 : 0.65 + r() * 0.3) * s,
        m: Math.floor(r() * 5),
      }
    })
  }, [s, seed])
  const pal = bloom ? LEAVES_BLOOM : LEAVES
  return (
    <group position={position}>
      <mesh position={[0, 1.1 * s, 0]} castShadow material={TRUNK}>
        <cylinderGeometry args={[0.07 * s, 0.14 * s, 2.2 * s, 8]} />
      </mesh>
      {[-1, 1].map((d) => (
        <mesh key={d} position={[d * 0.25 * s, 2.15 * s, 0.05 * s]} rotation-z={-d * 0.7} castShadow material={TRUNK}>
          <cylinderGeometry args={[0.03 * s, 0.06 * s, 0.9 * s, 6]} />
        </mesh>
      ))}
      {lobes.map((l, i) => (
        <mesh key={i} position={l.p} scale={[l.k, l.k * 0.82, l.k]} castShadow receiveShadow material={pal[l.m % pal.length]}>
          <icosahedronGeometry args={[1, 2]} />
        </mesh>
      ))}
    </group>
  )
}

function Shrub({ position, s, seed = 1 }: { position: [number, number, number]; s: number; seed?: number }) {
  const r = rng(seed * 31 + 3)
  return (
    <group position={position}>
      {[0, 1, 2].map((i) => (
        <mesh
          key={i}
          position={[(r() - 0.5) * 0.4 * s, (r() * 0.1 - 0.05) * s, (r() - 0.5) * 0.3 * s]}
          scale={[0.42 * s, 0.34 * s, 0.42 * s]}
          castShadow
          material={LEAVES[(((seed + i) % LEAVES.length) + LEAVES.length) % LEAVES.length]}
        >
          <icosahedronGeometry args={[1, 1]} />
        </mesh>
      ))}
    </group>
  )
}

/** poste de iluminação pública com luminária quente (o bloom acende a lâmpada) */
function StreetLamp({ position, flip = false }: { position: [number, number, number]; flip?: boolean }) {
  const d = flip ? -1 : 1
  return (
    <group position={position}>
      <mesh position-y={2.6} castShadow material={METAL_DARK}>
        <cylinderGeometry args={[0.05, 0.08, 5.2, 8]} />
      </mesh>
      <mesh position={[0, 5.15, -d * 0.45]} material={METAL_DARK}>
        <boxGeometry args={[0.08, 0.06, 0.9]} />
      </mesh>
      <mesh position={[0, 5.08, -d * 0.85]} castShadow material={METAL_DARK}>
        <boxGeometry args={[0.28, 0.1, 0.5]} />
      </mesh>
      <mesh position={[0, 5.02, -d * 0.85]} material={LAMP}>
        <boxGeometry args={[0.22, 0.02, 0.42]} />
      </mesh>
    </group>
  )
}

/** casa vizinha em massa neutra: dá escala e contexto de condomínio sem competir com o projeto */
function Neighbor({ x, z, w, d, two, seed }: { x: number; z: number; w: number; d: number; two: boolean; seed: number }) {
  const r = rng(seed)
  const bw = w * (0.55 + r() * 0.15)
  const bd = Math.min(d * 0.45, 11)
  const wall = flat('#5f5d59', 0.95)
  const roof = flat('#2c2e31', 0.9)
  return (
    <group position={[x, 0, z]}>
      <mesh rotation-x={-Math.PI / 2} position-y={0.004} receiveShadow material={flat('#3f4a35', 1)}>
        <planeGeometry args={[w, d]} />
      </mesh>
      <mesh position={[0, 1.6, -d * 0.08]} castShadow receiveShadow material={wall}>
        <boxGeometry args={[bw, 3.2, bd]} />
      </mesh>
      <mesh position={[0, 3.28, -d * 0.08]} castShadow material={roof}>
        <boxGeometry args={[bw + 0.6, 0.16, bd + 0.6]} />
      </mesh>
      {two && (
        <>
          <mesh position={[bw * 0.15, 4.9, -d * 0.12]} castShadow receiveShadow material={wall}>
            <boxGeometry args={[bw * 0.6, 3.1, bd * 0.8]} />
          </mesh>
          <mesh position={[bw * 0.15, 6.52, -d * 0.12]} castShadow material={roof}>
            <boxGeometry args={[bw * 0.6 + 0.5, 0.14, bd * 0.8 + 0.5]} />
          </mesh>
        </>
      )}
      <mesh position={[0, 1.5, -d * 0.08 + bd / 2 + 0.01]} material={flat('#2a3138', 0.2, 0.3)}>
        <boxGeometry args={[bw * 0.55, 2.2, 0.02]} />
      </mesh>
    </group>
  )
}

function Bollard({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position-y={0.3} material={METAL_DARK}>
        <boxGeometry args={[0.1, 0.6, 0.1]} />
      </mesh>
      <mesh position-y={0.55} material={LED}>
        <boxGeometry args={[0.11, 0.06, 0.11]} />
      </mesh>
    </group>
  )
}

function planting(m: Massing): ReactNode[] {
  const r = rng(Math.round(m.lot.w * 13 + m.lot.d * 7))
  const { lot } = m
  const front = lot.z + lot.d / 2
  const back = lot.z - lot.d / 2
  const left = lot.x - lot.w / 2
  const right = lot.x + lot.w / 2
  const out: ReactNode[] = []
  // palmeiras e árvores nos fundos
  out.push(<Palm key="p1" position={[left + 1.2, 0, back + 1.2]} h={6.5} seed={1} />)
  out.push(<Palm key="p2" position={[right - 1.2, 0, back + 1.4]} h={7.5} seed={2} />)
  out.push(<Tree key="t1" position={[lot.x + lot.w * 0.15, 0, back - 2.5]} s={1.6} seed={3} />)
  out.push(<Tree key="t2" position={[left - 3, 0, lot.z]} s={1.4} seed={4} />)
  out.push(<Tree key="t3" position={[right + 3, 0, lot.z - 3]} s={1.5} seed={5} />)
  // calçada: árvores de alinhamento só nas extremidades, sem encobrir a fachada
  out.push(<Tree key="s1" position={[left - 1.5, 0, front + 1.2]} s={1 + r() * 0.2} seed={6} />)
  out.push(<Tree key="s2" position={[right + 1.5, 0, front + 1.2]} s={1 + r() * 0.2} seed={7} />)
  // canteiro frontal com arbustos e balizadores
  const carport = m.carport
  for (let x = left + 0.8; x < right - 0.5; x += 1.1) {
    if (carport && x > carport.x - carport.w / 2 - 0.4 && x < carport.x + carport.w / 2 + 0.4) continue
    const px = pathX(m)
    if (Math.abs(x - px) < 1.4) continue
    out.push(<Shrub key={`b${x}`} position={[x, 0.3, front - 0.6 - r() * 0.4]} s={0.8 + r() * 0.6} seed={Math.round(x * 10)} />)
  }
  const px = pathX(m)
  out.push(<Bollard key="l1" position={[px - 1, 0, front - 3]} />)
  out.push(<Bollard key="l2" position={[px + 1, 0, front - 3]} />)
  out.push(<Bollard key="l3" position={[px + 1, 0, front - 1]} />)
  // buganvília (o nome do empreendimento) junto ao muro lateral
  out.push(<Tree key="bg" position={[right - 1, 0, front - 2.5]} s={0.8} bloom seed={8} />)
  // iluminação pública na calçada, fora do eixo da fachada
  out.push(<StreetLamp key="sl1" position={[left - 4.5, 0, front + 1.7]} />)
  out.push(<StreetLamp key="sl2" position={[right + 4.5, 0, front + 1.7]} />)
  return out
}


/** espelho d'água com reflexo do céu e ondulação lenta (deslocamento da textura) */
function Water({ w, d }: { w: number; d: number }) {
  const mat = siteMat('water', w, d) as THREE.MeshPhysicalMaterial
  const still = useMemo(() => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches, [])
  useFrame((state) => {
    if (still) return
    const t = state.clock.elapsedTime
    if (mat.map) mat.map.offset.set(Math.sin(t * 0.15) * 0.04, t * 0.012)
  })
  return (
    <mesh rotation-x={-Math.PI / 2} position-y={0.06} material={mat}>
      <planeGeometry args={[w, d]} />
    </mesh>
  )
}
