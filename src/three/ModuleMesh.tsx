import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { useStageMaterials } from './stageMaterials'
import { MODULE_DEPTH as D, MODULE_HEIGHT as H, type Finish, type ModuleKind } from '../data/content'

interface Props {
  kind: ModuleKind
  width: number
  x: number
  level: number
  finish: Finish
  /** atraso (s) antes de "cair" na posição — coreografia de montagem */
  delay?: number
  /** desliga a animação de queda (prefers-reduced-motion) */
  still?: boolean
}

const WOOD_DECK = new THREE.MeshStandardMaterial({ color: '#A57B55', roughness: 0.85 })

function Box({
  size, position, material, cast = true,
}: {
  size: [number, number, number]
  position: [number, number, number]
  material: THREE.Material
  cast?: boolean
}) {
  return (
    <mesh position={position} material={material} castShadow={cast} receiveShadow>
      <boxGeometry args={size} />
    </mesh>
  )
}

export default function ModuleMesh({ kind, width: w, x, level, finish, delay = 0, still = false }: Props) {
  const group = useRef<THREE.Group>(null)
  const born = useRef<number | null>(null)
  const targetY = level * H
  // vidro e interior são do palco: reagem juntos à ambiência (dia/entardecer/noite)
  const { glass: GLASS, interior: INTERIOR } = useStageMaterials()

  const mats = useMemo(
    () => ({
      panel: new THREE.MeshStandardMaterial({ color: finish.panel, roughness: 0.72, envMapIntensity: 0.6 }),
      frame: new THREE.MeshStandardMaterial({ color: finish.frame, roughness: 0.32, metalness: 0.75 }),
      accent: new THREE.MeshStandardMaterial({ color: finish.accent, roughness: 0.45, metalness: 0.1 }),
      slab: new THREE.MeshStandardMaterial({ color: '#EDEAE4', roughness: 0.9, envMapIntensity: 0.5 }),
    }),
    [finish],
  )
  useEffect(() => () => Object.values(mats).forEach((m) => m.dispose()), [mats])

  useFrame((state, dt) => {
    const g = group.current
    if (!g) return
    if (born.current === null) born.current = state.clock.elapsedTime
    const t = state.clock.elapsedTime - born.current - delay
    if (still) {
      g.position.set(x, targetY, 0)
      g.visible = true
      return
    }
    g.visible = t > 0
    if (t <= 0) {
      g.position.set(x, targetY + 9, 0)
      return
    }
    g.position.x = THREE.MathUtils.damp(g.position.x, x, 6, dt)
    g.position.y = THREE.MathUtils.damp(g.position.y, targetY, 7, dt)
    // leve inclinação durante o içamento, que se acomoda ao pousar
    const lift = Math.min(1, (g.position.y - targetY) / 9)
    g.rotation.z = lift * 0.08
  })

  const isDeck = kind === 'deck'
  const glassFront = kind === 'living' || kind === 'suite' || kind === 'studio'
  const wallH = H - 0.55
  const wallY = 0.25 + wallH / 2

  const mullions = useMemo(() => {
    const n = Math.max(1, Math.round(w / 1.5))
    return Array.from({ length: n + 1 }, (_, i) => -w / 2 + (i * w) / n)
  }, [w])

  const battens = useMemo(() => {
    if (finish.id !== 'alpine') return []
    const n = Math.floor(w / 0.35)
    return Array.from({ length: n }, (_, i) => -w / 2 + 0.2 + i * 0.35)
  }, [w, finish.id])

  return (
    <group ref={group} position={[x, targetY + (still ? 0 : 9), 0]}>
      {/* laje de piso */}
      <Box size={[w, 0.25, D]} position={[0, 0.125, 0]} material={isDeck ? WOOD_DECK : mats.slab} />
      {/* cobertura */}
      {isDeck ? (
        Array.from({ length: 9 }, (_, i) => (
          <Box key={i} size={[0.09, 0.22, D]} position={[-w / 2 + 0.15 + (i * (w - 0.3)) / 8, H - 0.11, 0]} material={mats.frame} />
        ))
      ) : (
        <Box size={[w, 0.3, D + 0.24]} position={[0, H - 0.15, 0.06]} material={mats.frame} />
      )}
      {/* pilares de canto */}
      {[-1, 1].flatMap((sx) =>
        [-1, 1].map((sz) => (
          <Box
            key={`${sx}${sz}`}
            size={[0.16, H, 0.16]}
            position={[sx * (w / 2 - 0.08), H / 2, sz * (D / 2 - 0.08)]}
            material={mats.frame}
          />
        )),
      )}

      {!isDeck && (
        <>
          {/* interior quente visível pelo vidro */}
          <Box size={[w - 0.4, 0.02, D - 0.6]} position={[0, 0.27, 0]} material={INTERIOR} cast={false} />
          {/* parede de fundo */}
          <Box size={[w - 0.16, wallH, 0.14]} position={[0, wallY, -D / 2 + 0.1]} material={mats.panel} />
          {/* empenas laterais */}
          {[-1, 1].map((s) => (
            <Box key={s} size={[0.12, wallH, D - 0.2]} position={[s * (w / 2 - 0.07), wallY, 0]} material={mats.panel} />
          ))}
          {battens.map((bx) => (
            <Box key={bx} size={[0.05, wallH, 0.04]} position={[bx, wallY, -D / 2 + 0.01]} material={mats.frame} cast={false} />
          ))}

          {/* fachada frontal */}
          {glassFront ? (
            <>
              <mesh position={[0, wallY, D / 2 - 0.12]} material={GLASS}>
                <boxGeometry args={[w - 0.2, wallH, 0.04]} />
              </mesh>
              {mullions.map((mx) => (
                <Box key={mx} size={[0.06, wallH, 0.08]} position={[mx * 0.98, wallY, D / 2 - 0.12]} material={mats.frame} />
              ))}
            </>
          ) : (
            <>
              <Box size={[w - 0.16, wallH, 0.14]} position={[0, wallY, D / 2 - 0.12]} material={mats.panel} />
              {/* janela horizontal + porta em cor de destaque */}
              <mesh position={[-w / 4 + 0.1, wallY + 0.45, D / 2 - 0.04]} material={GLASS}>
                <boxGeometry args={[w / 2 - 0.4, 0.9, 0.04]} />
              </mesh>
              <Box size={[0.95, 2.15, 0.06]} position={[w / 4, 0.25 + 1.075, D / 2 - 0.03]} material={mats.accent} />
            </>
          )}
        </>
      )}
    </group>
  )
}
