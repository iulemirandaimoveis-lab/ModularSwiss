import { useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { ContactShadows, Environment, Lightformer, PerspectiveCamera, Stars } from '@react-three/drei'
import * as THREE from 'three'
import ChaletModel, { chaletLayout } from './ChaletModel'
import { Lot, Mountains, SkyDome } from './ChaletEnv'
import { MOODS } from './chaletMoods'
import { activeTech, CHALET_DEFAULT, chaletEstimate, type ChaletState } from '../lib/chalet'
import type { HeroAct } from '../lib/heroShow'
import { HERO_PACE } from '../lib/heroShow'
import { useOnScreen } from './useOnScreen'
import { initialQuality } from './quality'
import { Settle } from './Settle'

export interface HeroStageProps {
  act: HeroAct
  buildId: number
  exploded: boolean
  /** movimento reduzido: casa montada e câmera parada */
  still: boolean
  /** ciclo pausado pelo usuário: a câmera para de orbitar */
  paused: boolean
  onReady?: () => void
}

/**
 * Palco do hero: o chalé real da Linha Chalés (mesmo motor do configurador) se monta peça a peça
 * sob uma câmera de cinema. Sem OrbitControls: no celular o dedo continua rolando a página.
 * Estado local, isolado do configurador (não toca no chaletStore).
 */
export default function HeroStage({ act, buildId, exploded, still, paused, onReady }: HeroStageProps) {
  const host = useRef<HTMLDivElement>(null)
  const visible = useOnScreen(host)
  const [quality] = useState(initialQuality)
  const software = quality === 'software'
  const high = quality === 'high'
  // WebGL na CPU não sustenta a coreografia: mostra o chalé montado, parado
  const frozen = still || software

  const s: ChaletState = useMemo(
    () => ({ ...CHALET_DEFAULT, model: act.model, silhouette: act.silhouette, cladding: act.cladding, tech: ['solar', 'piscina', 'firepit'] }),
    [act.model, act.silhouette, act.cladding],
  )
  const e = useMemo(() => chaletEstimate(s), [s])
  const tech = useMemo(() => activeTech(s), [s])
  const lay = useMemo(() => chaletLayout(e, tech), [e, tech])
  const mood = MOODS[act.mood]

  return (
    <div ref={host} style={{ width: '100%', height: '100%' }}>
      <Canvas
        frameloop={!visible ? 'never' : software ? 'demand' : 'always'}
        shadows={software ? false : { type: THREE.PCFShadowMap }}
        dpr={software ? 1 : high ? [1, 1.75] : [1, 1.5]}
        gl={{ antialias: !software, alpha: false, powerPreference: 'high-performance' }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping
          gl.toneMappingExposure = 1.08
          onReady?.()
        }}
        style={{ touchAction: 'pan-y' }}
        aria-hidden
      >
        <color attach="background" args={[mood.horizon]} />
        <fog attach="fog" args={[mood.horizon, mood.fog[0], mood.fog[1]]} />
        <PerspectiveCamera makeDefault fov={32} near={0.5} far={600} position={[60, 26, 70]} />
        <CinemaCamera span={lay.width} top={lay.top} exploded={exploded} frozen={frozen} paused={paused} fog={mood.fog} />

        <SkyDome top={mood.top} horizon={mood.horizon} />
        {mood.stars && <Stars radius={260} depth={40} count={software ? 600 : 2200} factor={5} fade speed={frozen ? 0 : 0.4} />}
        <Mountains color={mood.mountains} />

        <hemisphereLight args={mood.hemi} />
        <directionalLight
          position={mood.sun.pos}
          color={mood.sun.color}
          intensity={mood.sun.intensity}
          castShadow={!software}
          shadow-mapSize={high ? [2048, 2048] : [1024, 1024]}
          shadow-camera-left={-32}
          shadow-camera-right={32}
          shadow-camera-top={32}
          shadow-camera-bottom={-32}
          shadow-camera-far={160}
          shadow-bias={-0.0004}
          shadow-normalBias={0.03}
        />
        <Environment resolution={128} frames={1}>
          <Lightformer form="rect" intensity={act.mood === 'night' ? 0.4 : 2} color={mood.horizon} position={[0, 4, -12]} scale={[40, 6, 1]} />
          <Lightformer form="rect" intensity={act.mood === 'night' ? 0.2 : 1.2} color={mood.top} position={[0, 16, 0]} rotation-x={Math.PI / 2} scale={[40, 40, 1]} />
          <Lightformer form="ring" intensity={1.5} color="#FFC38A" position={[-10, 3, 10]} scale={4} />
        </Environment>

        <mesh rotation-x={-Math.PI / 2} position-y={-0.01} receiveShadow>
          <circleGeometry args={[240, 64]} />
          <meshStandardMaterial color={mood.ground} roughness={1} />
        </mesh>
        <Lot w={lay.lotW} d={lay.lotD} unitW={e.lot.unit.w} color={mood.lot} lots={e.model.lots} showDims={false} gated={false} />
        <ContactShadows position-y={0.01} opacity={0.55} scale={lay.lotW + 20} blur={2.6} far={10} resolution={high ? 512 : 256} frames={frozen ? 1 : Infinity} />

        {software && <Settle deps={[act.model, act.mood, buildId, exploded]} />}
        <ChaletModel
          e={e}
          tech={tech}
          mood={act.mood}
          brandName={e.development.name}
          brandColor="#2E4B3F"
          buildId={buildId}
          exploded={exploded && !frozen}
          still={frozen}
          landscape={s.landscape}
          pace={HERO_PACE}
        />
      </Canvas>
    </div>
  )
}

/**
 * Câmera de cinema: órbita lenta em torno do chalé, recua e sobe na vista explodida
 * e acompanha levemente o ponteiro (parallax). Distância calculada pelo vão da casa e pela proporção da tela.
 */
function CinemaCamera({ span, top, exploded, frozen, paused, fog }: { span: number; top: number; exploded: boolean; frozen: boolean; paused: boolean; fog: [number, number] }) {
  const { camera, size, scene } = useThree()
  const pointer = useRef({ x: 0, y: 0 })
  const az = useRef(0.55)
  const target = useRef(new THREE.Vector3(0, 2.6, 0))
  const placed = useRef(false)

  useEffect(() => {
    if (frozen) return
    const move = (ev: PointerEvent) => {
      if (ev.pointerType !== 'mouse') return
      pointer.current.x = (ev.clientX / window.innerWidth) * 2 - 1
      pointer.current.y = (ev.clientY / window.innerHeight) * 2 - 1
    }
    window.addEventListener('pointermove', move, { passive: true })
    return () => window.removeEventListener('pointermove', move)
  }, [frozen])

  const base = useMemo(() => {
    const aspect = Math.max(0.5, size.width / Math.max(1, size.height))
    return (span * 1.45 + 14) * (aspect < 1.2 ? Math.min(2, 1.25 / aspect) : 1)
  }, [span, size.width, size.height])

  useFrame((_, dt) => {
    const step = Math.min(dt, 0.1)
    if (!frozen && !paused) az.current += step * 0.07
    const p = pointer.current
    const k = exploded ? 1.55 : 1
    const a = az.current + p.x * 0.12
    const el = (exploded ? 0.3 : 0.2) + p.y * -0.04
    const d = base * k
    const goal = new THREE.Vector3(Math.sin(a) * Math.cos(el) * d, Math.sin(el) * d + 1.4, Math.cos(a) * Math.cos(el) * d)
    const goalT = new THREE.Vector3(0, exploded ? top * 1.15 : 2.4, -1)
    if (!placed.current || frozen) {
      camera.position.copy(goal)
      target.current.copy(goalT)
      placed.current = true
    } else {
      const f = 1 - Math.exp(-step * 1.6)
      camera.position.lerp(goal, f)
      target.current.lerp(goalT, f)
    }
    camera.lookAt(target.current)
    if (scene.fog instanceof THREE.Fog) {
      const dist = camera.position.length()
      scene.fog.near = Math.max(fog[0], dist * 1.05)
      scene.fog.far = Math.max(fog[1], dist * 2.6)
    }
  })
  return null
}
