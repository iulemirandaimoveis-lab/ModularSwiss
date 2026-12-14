import { useMemo, type ReactNode } from 'react'
import { MODULE_DEPTH as D, MODULE_HEIGHT as H, type Finish } from '../data/content'
import type { Massing } from '../lib/configurator'
import {
  BLOOM, FOLIAGE, FOLIAGE_DARK, LED, METAL_DARK, TRUNK, finishMats, flat, siteMat,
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
        <circleGeometry args={[140, 48]} />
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
          <mesh rotation-x={-Math.PI / 2} position-y={0.06} material={siteMat('water', pool.w, pool.d)}>
            <planeGeometry args={[pool.w, pool.d]} />
          </mesh>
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

function Palm({ position, h }: { position: [number, number, number]; h: number }) {
  return (
    <group position={position}>
      <mesh position={[0, h / 2, 0]} castShadow material={TRUNK} rotation-z={0.05}>
        <cylinderGeometry args={[0.1, 0.16, h, 7]} />
      </mesh>
      {Array.from({ length: 8 }, (_, i) => {
        const a = (i / 8) * Math.PI * 2
        return (
          <mesh
            key={i}
            position={[Math.cos(a) * 0.9, h - 0.15, Math.sin(a) * 0.9]}
            rotation={[0, -a, -0.5]}
            castShadow
            material={i % 2 ? FOLIAGE : FOLIAGE_DARK}
          >
            <boxGeometry args={[2, 0.04, 0.45]} />
          </mesh>
        )
      })}
    </group>
  )
}

function Tree({ position, s, bloom = false }: { position: [number, number, number]; s: number; bloom?: boolean }) {
  return (
    <group position={position}>
      <mesh position={[0, 1.1 * s, 0]} castShadow material={TRUNK}>
        <cylinderGeometry args={[0.08 * s, 0.13 * s, 2.2 * s, 6]} />
      </mesh>
      <mesh position={[0, 2.8 * s, 0]} castShadow material={bloom ? BLOOM : FOLIAGE}>
        <icosahedronGeometry args={[1.3 * s, 1]} />
      </mesh>
      <mesh position={[0.6 * s, 2.3 * s, 0.3 * s]} castShadow material={FOLIAGE_DARK}>
        <icosahedronGeometry args={[0.8 * s, 0]} />
      </mesh>
    </group>
  )
}

function Shrub({ position, s }: { position: [number, number, number]; s: number }) {
  return (
    <mesh position={position} castShadow material={FOLIAGE_DARK} scale={[s, s * 0.7, s]}>
      <icosahedronGeometry args={[0.5, 0]} />
    </mesh>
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
  out.push(<Palm key="p1" position={[left + 1.2, 0, back + 1.2]} h={6.5} />)
  out.push(<Palm key="p2" position={[right - 1.2, 0, back + 1.4]} h={7.5} />)
  out.push(<Tree key="t1" position={[lot.x + lot.w * 0.15, 0, back - 2.5]} s={1.6} />)
  out.push(<Tree key="t2" position={[left - 3, 0, lot.z]} s={1.4} />)
  out.push(<Tree key="t3" position={[right + 3, 0, lot.z - 3]} s={1.5} />)
  // calçada: árvores de alinhamento só nas extremidades, sem encobrir a fachada
  out.push(<Tree key="s1" position={[left - 1.5, 0, front + 1.2]} s={1 + r() * 0.2} />)
  out.push(<Tree key="s2" position={[right + 1.5, 0, front + 1.2]} s={1 + r() * 0.2} />)
  // canteiro frontal com arbustos e balizadores
  const carport = m.carport
  for (let x = left + 0.8; x < right - 0.5; x += 1.1) {
    if (carport && x > carport.x - carport.w / 2 - 0.4 && x < carport.x + carport.w / 2 + 0.4) continue
    const px = pathX(m)
    if (Math.abs(x - px) < 1.4) continue
    out.push(<Shrub key={`b${x}`} position={[x, 0.3, front - 0.6 - r() * 0.4]} s={0.8 + r() * 0.6} />)
  }
  const px = pathX(m)
  out.push(<Bollard key="l1" position={[px - 1, 0, front - 3]} />)
  out.push(<Bollard key="l2" position={[px + 1, 0, front - 3]} />)
  out.push(<Bollard key="l3" position={[px + 1, 0, front - 1]} />)
  // buganvília (o nome do empreendimento) junto ao muro lateral
  out.push(<Tree key="bg" position={[right - 1, 0, front - 2.5]} s={0.8} bloom />)
  return out
}

