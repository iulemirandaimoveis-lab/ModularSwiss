import { useMemo, useRef, type ReactNode } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { MODULE_DEPTH as D, MODULE_HEIGHT as H, type Finish } from '../data/content'
import type { PlacedModule } from '../lib/configurator'
import {
  DARK_WOOD, FABRIC, GLASS, INTERIOR_WALL, LED, LINEN, POT, FOLIAGE, RAILING, SOLAR, finishMats,
} from './materials'

interface Props {
  m: PlacedModule
  finish: Finish
  solar: boolean
  /** atraso (s) antes de "pousar" — coreografia de içamento */
  delay?: number
  still?: boolean
}

/* seção-tipo do módulo (m) */
const FLOOR = 0.3 // laje de piso
const ROOF = 0.42 // laje de cobertura + platibanda
const WALL_H = H - FLOOR - ROOF
const WALL_Y = FLOOR + WALL_H / 2
const OVERHANG = 0.6 // beiral frontal das coberturas
const POST = 0.3 // moldura de canto

function Box({
  size, position, material, cast = true, rotation,
}: {
  size: [number, number, number]
  position: [number, number, number]
  material: THREE.Material
  cast?: boolean
  rotation?: [number, number, number]
}) {
  return (
    <mesh position={position} rotation={rotation} material={material} castShadow={cast} receiveShadow>
      <boxGeometry args={size} />
    </mesh>
  )
}

export default function ModuleMesh({ m, finish, solar, delay = 0, still = false }: Props) {
  const group = useRef<THREE.Group>(null)
  const born = useRef<number | null>(null)
  const { kind, width: w, level, edgeL, edgeR, balcony, top, pilotis } = m
  const targetY = level * H
  const mats = finishMats(finish)

  useFrame((state, dt) => {
    const g = group.current
    if (!g) return
    if (born.current === null) born.current = state.clock.elapsedTime
    const t = state.clock.elapsedTime - born.current - delay
    if (still) {
      g.position.set(m.x, targetY, m.z)
      g.visible = true
      return
    }
    g.visible = t > 0
    if (t <= 0) {
      g.position.set(m.x, targetY + 10, m.z)
      return
    }
    g.position.x = THREE.MathUtils.damp(g.position.x, m.x, 6, dt)
    g.position.z = THREE.MathUtils.damp(g.position.z, m.z, 6, dt)
    g.position.y = THREE.MathUtils.damp(g.position.y, targetY, 6.5, dt)
    // leve inclinação no içamento, que se acomoda ao pousar
    g.rotation.z = Math.min(1, (g.position.y - targetY) / 10) * 0.06
  })

  const isDeck = kind === 'deck'
  const ov = top ? OVERHANG : 0
  // frente do vidro: recua nas suítes com varanda
  const frontZ = balcony ? D / 2 - 1.4 : D / 2 - 0.12
  const innerW = w - (edgeL ? POST : 0) - (edgeR ? POST : 0)
  const innerX = ((edgeL ? POST : 0) - (edgeR ? POST : 0)) / 2

  const mullions = useMemo(() => {
    const n = Math.max(1, Math.round(innerW / 1.6))
    return Array.from({ length: n + 1 }, (_, i) => innerX - innerW / 2 + (i * innerW) / n)
  }, [innerW, innerX])

  return (
    // implantação linear: módulo girado 90° (largura na profundidade, vidro voltado à lateral livre)
    <group ref={group} position={[m.x, targetY + (still ? 0 : 10), m.z]} rotation-y={m.rot ? Math.PI / 2 : 0}>
      {isDeck ? (
        <Deck w={w} finish={finish} edgeL={edgeL} edgeR={edgeR} />
      ) : (
        <>
          {/* laje de piso (moldura inferior) e forro sob balanços */}
          <Box size={[w, FLOOR, D]} position={[0, FLOOR / 2, 0]} material={mats.fascia} />
          {level === 1 && (
            <>
              <Box size={[w - 0.06, 0.02, D - 0.06]} position={[0, -0.011, 0]} material={mats.planks(w, D)} cast={false} />
              <Box size={[w - 0.4, 0.02, 0.05]} position={[0, -0.03, D / 2 - 0.25]} material={LED} cast={false} />
            </>
          )}

          {/* cobertura com beiral, forro de madeira e fita de LED */}
          <Box size={[w, ROOF, D + ov]} position={[0, H - ROOF / 2, ov / 2]} material={mats.fascia} />
          {ov > 0 && (
            <>
              <Box size={[w - 0.02, 0.02, ov]} position={[0, H - ROOF - 0.011, D / 2 + ov / 2]} material={mats.planks(w, ov)} cast={false} />
              <Box size={[w - 0.3, 0.02, 0.04]} position={[0, H - ROOF - 0.03, D / 2 + ov - 0.12]} material={LED} cast={false} />
            </>
          )}
          {top && solar && <SolarArray w={w} />}

          {/* forro interno em madeira + interior aquecido visível pelo vidro */}
          <Box size={[w - 0.2, 0.02, D - 0.3]} position={[0, H - ROOF - 0.011, 0]} material={mats.planks(w, D)} cast={false} />
          <Box size={[w - 0.4, 0.04, 0.06]} position={[0, H - ROOF - 0.04, -0.4]} material={LED} cast={false} />
          <Box size={[w - 0.2, 0.02, D - 0.3]} position={[0, FLOOR + 0.011, 0]} material={mats.planks(w, D)} cast={false} />
          <Box size={[w - 0.3, WALL_H, 0.02]} position={[0, WALL_Y, -D / 2 + 0.17]} material={INTERIOR_WALL} cast={false} />

          {/* parede de fundo e empenas revestidas */}
          <Box size={[w, WALL_H, 0.15]} position={[0, WALL_Y, -D / 2 + 0.075]} material={mats.cladding(w, WALL_H)} />
          {edgeL && <SideWall sx={-1} w={w} mats={mats} />}
          {edgeR && <SideWall sx={1} w={w} mats={mats} />}

          {/* fachada frontal por tipo de módulo */}
          {kind === 'core' && <CoreFront w={innerW} x={innerX} mats={mats} />}
          {kind !== 'core' && (
            <>
              <mesh position={[innerX, WALL_Y, frontZ]} material={GLASS} renderOrder={2}>
                <boxGeometry args={[innerW, WALL_H, 0.03]} />
              </mesh>
              {mullions.map((mx) => (
                <Box key={mx} size={[0.05, WALL_H, 0.08]} position={[mx, WALL_Y, frontZ]} material={mats.frame} cast={false} />
              ))}
              <Box size={[innerW, 0.06, 0.1]} position={[innerX, FLOOR + 0.03, frontZ]} material={mats.frame} cast={false} />
            </>
          )}
          {kind === 'suite' && (
            <>
              {/* painel ripado de privacidade sobre parte do vidro */}
              <Box size={[Math.min(1.6, innerW * 0.35), WALL_H, 0.05]} position={[innerX + innerW / 2 - Math.min(1.6, innerW * 0.35) / 2, WALL_Y, frontZ + 0.12]} material={mats.slats(Math.min(1.6, innerW * 0.35), WALL_H)} />
              <Bed x={-0.3} />
            </>
          )}
          {kind === 'studio' && (
            <>
              <Box size={[innerW, WALL_H, 0.05]} position={[innerX, WALL_Y, frontZ + 0.18]} material={mats.slats(innerW, WALL_H)} />
              <Box size={[1.6, 0.75, 0.7]} position={[0, FLOOR + 0.375, -D / 2 + 0.7]} material={DARK_WOOD} cast={false} />
            </>
          )}
          {kind === 'living' && <LivingFurniture w={w} />}
          {balcony && <Balcony w={innerW} x={innerX} />}

          {/* molduras de canto (o "quadro" grafite das perspectivas) */}
          {edgeL && <Box size={[POST, H, POST + ov]} position={[-w / 2 + POST / 2, H / 2, D / 2 - POST / 2 + ov / 2]} material={mats.fascia} />}
          {edgeR && <Box size={[POST, H, POST + ov]} position={[w / 2 - POST / 2, H / 2, D / 2 - POST / 2 + ov / 2]} material={mats.fascia} />}

          {pilotis && <Pilotis w={w} mats={mats} />}
        </>
      )}
    </group>
  )
}

type Mats = ReturnType<typeof finishMats>

function SideWall({ sx, w, mats }: { sx: 1 | -1; w: number; mats: Mats }) {
  return <Box size={[0.15, WALL_H, D]} position={[sx * (w / 2 - 0.075), WALL_Y, 0]} material={mats.cladding(D, WALL_H)} />
}

function CoreFront({ w, x, mats }: { w: number; x: number; mats: Mats }) {
  const z = D / 2 - 0.12
  const door = 1.2
  return (
    <>
      <Box size={[w, WALL_H, 0.15]} position={[x, WALL_Y, z]} material={mats.cladding(w, WALL_H)} />
      {/* porta pivotante em madeira, pé-direito cheio, com nicho iluminado */}
      <Box size={[door, WALL_H, 0.08]} position={[x + w / 2 - door / 2 - 0.35, WALL_Y, z + 0.08]} material={mats.planks(door, WALL_H)} />
      <Box size={[0.04, 1.2, 0.05]} position={[x + w / 2 - door - 0.2, WALL_Y, z + 0.14]} material={METAL_HANDLE} cast={false} />
      {/* janela alta horizontal */}
      <mesh position={[x - door / 2 - 0.1, FLOOR + WALL_H - 0.45, z + 0.08]} material={GLASS} renderOrder={2}>
        <boxGeometry args={[Math.max(0.6, w - door - 0.9), 0.5, 0.03]} />
      </mesh>
      <Box size={[Math.max(0.6, w - door - 0.9), 0.5, 0.02]} position={[x - door / 2 - 0.1, FLOOR + WALL_H - 0.45, z + 0.06]} material={INTERIOR_WALL} cast={false} />
    </>
  )
}

const METAL_HANDLE = new THREE.MeshStandardMaterial({ color: '#1a1a1a', metalness: 0.8, roughness: 0.3 })

function LivingFurniture({ w }: { w: number }) {
  return (
    <group position={[0, FLOOR, 0]}>
      {/* sofá */}
      <Box size={[2.4, 0.42, 0.95]} position={[-w / 4, 0.21, -D / 2 + 0.9]} material={FABRIC} cast={false} />
      <Box size={[2.4, 0.4, 0.2]} position={[-w / 4, 0.6, -D / 2 + 0.5]} material={FABRIC} cast={false} />
      <Box size={[2.8, 0.01, 2]} position={[-w / 4, 0.01, -D / 2 + 1.6]} material={LINEN} cast={false} />
      {/* jantar */}
      <Box size={[1.9, 0.06, 0.95]} position={[w / 4, 0.74, -0.2]} material={DARK_WOOD} cast={false} />
      <Box size={[1.5, 0.7, 0.12]} position={[w / 4, 0.36, -0.2]} material={DARK_WOOD} cast={false} />
      {/* pendente */}
      <Box size={[1.2, 0.05, 0.12]} position={[w / 4, 1.85, -0.2]} material={LED} cast={false} />
      {/* planta */}
      <mesh position={[w / 2 - 0.7, 0.25, D / 2 - 0.9]} material={POT}>
        <cylinderGeometry args={[0.25, 0.2, 0.5, 12]} />
      </mesh>
      <mesh position={[w / 2 - 0.7, 1, D / 2 - 0.9]} material={FOLIAGE}>
        <icosahedronGeometry args={[0.55, 0]} />
      </mesh>
    </group>
  )
}

function Bed({ x }: { x: number }) {
  return (
    <group position={[x, FLOOR, -D / 2 + 1.25]}>
      <Box size={[1.9, 0.5, 2.1]} position={[0, 0.25, 0]} material={LINEN} cast={false} />
      <Box size={[2.6, 1.1, 0.08]} position={[0, 0.55, -1.08]} material={DARK_WOOD} cast={false} />
    </group>
  )
}

function Balcony({ w, x }: { w: number; x: number }) {
  return (
    <>
      <mesh position={[x, FLOOR + 0.55, D / 2 - 0.05]} material={RAILING} renderOrder={3}>
        <boxGeometry args={[w, 1.1, 0.025]} />
      </mesh>
      <Box size={[w, 0.03, 0.05]} position={[x, FLOOR + 1.1, D / 2 - 0.05]} material={METAL_HANDLE} cast={false} />
      {/* poltronas + vaso */}
      <Box size={[0.75, 0.4, 0.75]} position={[x - w / 4, FLOOR + 0.2, D / 2 - 0.7]} material={LINEN} cast={false} />
      <mesh position={[x + w / 2 - 0.45, FLOOR + 0.3, D / 2 - 0.5]} material={POT}>
        <cylinderGeometry args={[0.22, 0.18, 0.6, 10]} />
      </mesh>
      <mesh position={[x + w / 2 - 0.45, FLOOR + 0.95, D / 2 - 0.5]} material={FOLIAGE}>
        <icosahedronGeometry args={[0.45, 0]} />
      </mesh>
    </>
  )
}

function Deck({ w, finish, edgeL, edgeR }: { w: number; finish: Finish; edgeL: boolean; edgeR: boolean }) {
  const mats = finishMats(finish)
  const slats = Math.max(6, Math.round(w / 0.3))
  const beams: ReactNode[] = []
  for (let i = 0; i < slats; i++) {
    beams.push(
      <Box key={i} size={[0.07, 0.2, D]} position={[-w / 2 + 0.15 + (i * (w - 0.3)) / (slats - 1), H - 0.2, 0]} material={mats.planks(0.2, D)} />,
    )
  }
  return (
    <>
      <Box size={[w, 0.22, D]} position={[0, 0.11, 0]} material={mats.planks(w, D)} />
      {beams}
      {/* vigas de borda da pérgola */}
      <Box size={[w, 0.32, 0.22]} position={[0, H - 0.16, D / 2 - 0.11]} material={mats.fascia} />
      {edgeR && <Box size={[0.22, 0.32, D]} position={[w / 2 - 0.11, H - 0.16, 0]} material={mats.fascia} />}
      {edgeL && <Box size={[0.22, 0.32, D]} position={[-w / 2 + 0.11, H - 0.16, 0]} material={mats.fascia} />}
      <Box size={[0.18, H, 0.18]} position={[w / 2 - 0.09, H / 2, D / 2 - 0.11]} material={mats.fascia} />
      {edgeL && <Box size={[0.18, H, 0.18]} position={[-w / 2 + 0.09, H / 2, D / 2 - 0.11]} material={mats.fascia} />}
      {/* espreguiçadeiras */}
      {[-0.6, 0.6].map((dx) => (
        <Box key={dx} size={[0.7, 0.3, 1.9]} position={[dx, 0.37, 0.6]} material={LINEN} cast={false} />
      ))}
    </>
  )
}

function SolarArray({ w }: { w: number }) {
  const cols = Math.max(1, Math.floor((w - 0.6) / 1.15))
  const rows = Math.max(1, Math.floor((D - 0.8) / 1.85))
  const panels: ReactNode[] = []
  for (let c = 0; c < cols; c++)
    for (let r = 0; r < rows; r++)
      panels.push(
        <mesh
          key={`${c}-${r}`}
          position={[-((cols - 1) * 1.15) / 2 + c * 1.15, H + 0.16, -((rows - 1) * 1.85) / 2 + r * 1.85]}
          rotation={[0.17, 0, 0]}
          material={SOLAR}
          castShadow
        >
          <boxGeometry args={[1.05, 0.04, 1.7]} />
        </mesh>,
      )
  return <>{panels}</>
}

function Pilotis({ w, mats }: { w: number; mats: Mats }) {
  return (
    <>
      {[-1, 1].map((sx) => (
        <Box key={sx} size={[0.22, H, 0.22]} position={[sx * (w / 2 - 0.3), -H / 2, D / 2 - 0.6]} material={mats.fascia} />
      ))}
    </>
  )
}
