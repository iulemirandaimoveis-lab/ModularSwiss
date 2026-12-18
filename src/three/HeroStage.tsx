import { useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { ContactShadows, Environment, Lightformer, PerspectiveCamera } from '@react-three/drei'
import * as THREE from 'three'
import ChaletModel from './ChaletModel'
import { chaletLayout } from '../lib/chaletLayout'
import { activeTech, CHALET_DEFAULT, chaletEstimate, type ChaletState } from '../lib/chalet'
import type { HeroAct } from '../lib/heroShow'
import { HERO_PACE } from '../lib/heroShow'
import { useOnScreen } from './useOnScreen'
import { SOFTWARE_DPR, initialQuality } from './quality'
import { Settle } from './Settle'

/** papel da marca (--color-paper): chão e névoa somem no fundo da página, como uma maquete em estúdio */
const PAPER = '#F2F2F0'

export interface HeroStageProps {
  act: HeroAct
  buildId: number
  exploded: boolean
  /** movimento reduzido: casa montada e câmera parada */
  still: boolean
  /** ciclo pausado pelo usuário: a câmera para */
  paused: boolean
  onReady?: () => void
}

/**
 * Palco do hero: o chalé real da Linha Chalés (mesmo motor do configurador) se monta peça a peça
 * sobre o papel da página. Canvas transparente, sem céu: a grade suíça aparece por trás.
 * Sem OrbitControls: no celular o dedo continua rolando a página.
 * Estado local, isolado do configurador (não toca no chaletStore).
 */
export default function HeroStage({ act, buildId, exploded, still, paused, onReady }: HeroStageProps) {
  const host = useRef<HTMLDivElement>(null)
  const visible = useOnScreen(host)
  const [quality] = useState(initialQuality)
  const software = quality === 'software'
  const high = quality === 'high'
  const frozen = still || software

  const s: ChaletState = useMemo(
    () => ({ ...CHALET_DEFAULT, model: act.model, silhouette: act.silhouette, cladding: act.cladding, tech: ['solar', 'piscina', 'firepit'] }),
    [act.model, act.silhouette, act.cladding],
  )
  const e = useMemo(() => chaletEstimate(s), [s])
  const tech = useMemo(() => activeTech(s), [s])
  const lay = useMemo(() => chaletLayout(e, tech), [e, tech])
  // caixa envolvente real (alas + pórtico + deck/piscina): a câmera enquadra isto, não a largura nominal
  const box = useMemo(() => {
    const xs = [...lay.volumes.flatMap((v) => [v.x - v.w / 2, v.x + v.w / 2]), -lay.deck.w / 2, lay.deck.w / 2]
    if (lay.frame) xs.push(-lay.frame.W / 2, lay.frame.W / 2)
    const zs = [...lay.volumes.flatMap((v) => [v.z - v.l / 2, v.z + v.l / 2]), lay.deck.z + lay.deck.d / 2]
    if (lay.frame) zs.push(lay.houseZ - lay.frame.L / 2, lay.houseZ + lay.frame.L / 2)
    const [x0, x1, z0, z1] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)]
    return { cx: (x0 + x1) / 2, cz: (z0 + z1) / 2, rx: (x1 - x0) / 2, rz: (z1 - z0) / 2 }
  }, [lay])

  return (
    <div ref={host} style={{ width: '100%', height: '100%' }}>
      <Canvas
        frameloop={!visible ? 'never' : software ? 'demand' : 'always'}
        shadows={software ? false : { type: THREE.PCFShadowMap }}
        dpr={software ? SOFTWARE_DPR : high ? [1, 1.75] : [1, 1.5]}
        gl={{ antialias: !software, alpha: true, powerPreference: 'high-performance' }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping
          gl.toneMappingExposure = 1.05
          gl.setClearColor(0x000000, 0)
          onReady?.()
        }}
        style={{ touchAction: 'pan-y' }}
        aria-hidden
      >
        <fog attach="fog" args={[PAPER, 60, 160]} />
        <PerspectiveCamera makeDefault fov={30} near={0.5} far={400} position={[40, 22, 60]} />
        <FrontCamera box={box} top={lay.top} exploded={exploded} frozen={frozen} paused={paused} />

        {/* luz de estúdio: céu branco, rebatimento quente do chão e sol de fim de tarde para a madeira */}
        <hemisphereLight args={['#FFFFFF', '#D8D2C6', 1.1]} />
        <directionalLight
          position={[-28, 38, 30]}
          color="#FFE9D2"
          intensity={2.6}
          castShadow={!software}
          shadow-mapSize={high ? [2048, 2048] : [1024, 1024]}
          shadow-camera-left={-34}
          shadow-camera-right={34}
          shadow-camera-top={34}
          shadow-camera-bottom={-34}
          shadow-camera-far={140}
          shadow-bias={-0.0004}
          shadow-normalBias={0.03}
        />
        <Environment resolution={128} frames={1}>
          <Lightformer form="rect" intensity={1.6} color="#FFFFFF" position={[0, 6, -14]} scale={[40, 8, 1]} />
          <Lightformer form="rect" intensity={1.2} color="#FFFFFF" position={[0, 18, 0]} rotation-x={Math.PI / 2} scale={[40, 40, 1]} />
          <Lightformer form="ring" intensity={1.2} color="#FFD3A3" position={[-10, 3, 10]} scale={4} />
        </Environment>

        {/* chão em papel: a névoa dissolve a borda no fundo da página */}
        <mesh rotation-x={-Math.PI / 2} position-y={-0.01} receiveShadow>
          <circleGeometry args={[200, 64]} />
          <meshStandardMaterial color={PAPER} roughness={1} />
        </mesh>
        <mesh rotation-x={-Math.PI / 2} position={[(lay.lotBox.x0 + lay.lotBox.x1) / 2, 0, (lay.lotBox.z0 + lay.lotBox.z1) / 2]} receiveShadow>
          <planeGeometry args={[lay.lotBox.x1 - lay.lotBox.x0, lay.lotBox.z1 - lay.lotBox.z0]} />
          <meshStandardMaterial color="#E2E3DF" roughness={1} />
        </mesh>
        <ContactShadows position-y={0.01} opacity={0.4} scale={Math.min(90, lay.width + 28)} blur={2.8} far={10} resolution={high ? 512 : 256} frames={frozen ? 1 : Infinity} color="#3A3A36" />

        {software && <Settle deps={[act.model, buildId, exploded]} />}
        <ChaletModel
          e={e}
          tech={tech}
          mood="golden"
          brandName={e.terrain.name}
          brandColor="#2E4B3F"
          buildId={buildId}
          exploded={exploded && !frozen}
          still={frozen}
          landscape={s.landscape}
          pace={HERO_PACE}
          labels={false}
        />
      </Canvas>
    </div>
  )
}

/**
 * Câmera de vitrine: oscila num arco frontal (três quartos ↔ fachada), nunca vai aos fundos
 * nem atrás das árvores, que ficam sempre atrás e ao lado da casa. Recua e sobe na vista explodida
 * e acompanha levemente o ponteiro do mouse.
 */
function FrontCamera({ box, top, exploded, frozen, paused }: { box: { cx: number; cz: number; rx: number; rz: number }; top: number; exploded: boolean; frozen: boolean; paused: boolean }) {
  const { camera, size, scene } = useThree()
  const pointer = useRef({ x: 0, y: 0 })
  const clock = useRef(0)
  const target = useRef(new THREE.Vector3(box.cx, 2.6, box.cz))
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

  // distância que garante o volume inteiro dentro da área útil do quadro (descontando as máscaras
  // de borda, ~22% da largura), em qualquer ângulo do arco: esfera envolvente vs. menor meio-FOV
  const base = useMemo(() => {
    const aspect = Math.max(0.4, size.width / Math.max(1, size.height))
    const half = (15 * Math.PI) / 180
    const tanH = Math.tan(half) * aspect * 0.76
    const tanV = Math.tan(half) * 0.8
    const fit = (r: number) => r / Math.sin(Math.atan(Math.min(tanH, tanV))) + 2
    // explodida: a pilha sobe ~1,4× a cumeeira; enquadra a altura real, não só um fator fixo
    return { built: fit(Math.hypot(box.rx, box.rz, top / 2)), exploded: fit(Math.hypot(box.rx, box.rz, top * 1.45)) }
  }, [box.rx, box.rz, top, size.width, size.height])

  useFrame((_, dt) => {
    const step = Math.min(dt, 0.1)
    if (!frozen && !paused) clock.current += step
    const p = pointer.current
    // arco frontal: de 0,95 rad (três quartos à direita) a −0,15 rad (quase de frente), ~26 s por ida e volta
    const a = 0.4 + Math.sin(clock.current * 0.24) * 0.55 + p.x * 0.08
    const el = (exploded ? 0.34 : 0.24) - p.y * 0.03
    // retrato: a pilha explodida é alta, recua mais para o telhado não encostar na borda
    const d = exploded ? Math.max(base.exploded, base.built * 1.3) : base.built
    // névoa acompanha a distância: o chalé nunca esmaece, só o chão ao fundo se funde ao papel
    if (scene.fog instanceof THREE.Fog) {
      scene.fog.near = d * 1.5
      scene.fog.far = d * 3.2
    }
    const goal = new THREE.Vector3(box.cx + Math.sin(a) * Math.cos(el) * d, Math.sin(el) * d + 1.4, box.cz + Math.cos(a) * Math.cos(el) * d)
    const goalT = new THREE.Vector3(box.cx, exploded ? top * 1.05 : top * 0.45, box.cz)
    if (!placed.current || frozen) {
      camera.position.copy(goal)
      target.current.copy(goalT)
      placed.current = true
    } else {
      const f = 1 - Math.exp(-step * 1.8)
      camera.position.lerp(goal, f)
      target.current.lerp(goalT, f)
    }
    camera.lookAt(target.current)
  })
  return null
}
