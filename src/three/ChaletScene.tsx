import { useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { ContactShadows, Environment, Lightformer, OrbitControls, PerspectiveCamera, Stars } from '@react-three/drei'
import * as THREE from 'three'
import type { OrbitControls as OrbitImpl } from 'three-stdlib'
import ChaletModel, { Label, chaletLayout } from './ChaletModel'
import { activeTech, chaletEstimate, useChalet } from '../lib/chalet'
import type { ChaletStepId, MoodId } from '../data/chalets'
import { useOnScreen } from './useOnScreen'
import { initialQuality } from './quality'

interface MoodCfg {
  top: string
  horizon: string
  ground: string
  lot: string
  sun: { pos: [number, number, number]; color: string; intensity: number }
  hemi: [string, string, number]
  fog: [number, number]
  stars: boolean
  mountains: string
}

const MOODS: Record<MoodId, MoodCfg> = {
  golden: {
    top: '#5E7FA8', horizon: '#F2B47E', ground: '#3C4A2E', lot: '#5A6B3A',
    sun: { pos: [-40, 22, 30], color: '#FFC285', intensity: 3.1 },
    hemi: ['#FFD9B5', '#3A2E22', 0.65], fog: [70, 230], stars: false, mountains: '#7B7A8E',
  },
  blue: {
    top: '#16264A', horizon: '#C98B76', ground: '#1E2A22', lot: '#2E3B29',
    sun: { pos: [-30, 9, -40], color: '#A9B9FF', intensity: 0.9 },
    hemi: ['#5D74A8', '#141519', 0.55], fog: [60, 210], stars: false, mountains: '#3A3E5A',
  },
  night: {
    top: '#04060C', horizon: '#18203A', ground: '#0D120F', lot: '#141C15',
    sun: { pos: [30, 40, -20], color: '#8FA3D6', intensity: 0.35 },
    hemi: ['#3A4870', '#07080A', 0.25], fog: [50, 190], stars: true, mountains: '#141A2C',
  },
}

/** enquadramentos por etapa: azimute, elevação, distância relativa, alvo */
const SHOTS: Record<ChaletStepId | 'exploded', { az: number; el: number; d: number; ty: number; tz: number }> = {
  modelo: { az: 0.62, el: 0.3, d: 1, ty: 2.6, tz: 0 },
  silhueta: { az: 1.05, el: 0.14, d: 0.95, ty: 3.2, tz: -2 },
  envelope: { az: 0.85, el: 0.2, d: 0.68, ty: 3, tz: -1 },
  esquadrias: { az: 0.08, el: 0.13, d: 0.6, ty: 3.4, tz: 0 },
  tecnologia: { az: 0.75, el: 0.82, d: 1.08, ty: 0, tz: 1 },
  identidade: { az: -0.42, el: 0.16, d: 0.72, ty: 2.2, tz: 3 },
  ficha: { az: 0.45, el: 0.28, d: 1.04, ty: 2.6, tz: 0 },
  exploded: { az: 0.7, el: 0.2, d: 1.45, ty: 6.5, tz: -2 },
}

export default function ChaletScene({ still = false }: { still?: boolean }) {
  const s = useChalet()
  const e = useMemo(() => chaletEstimate(s), [s])
  const tech = useMemo(() => activeTech(s), [s])
  const mood = MOODS[s.mood]
  const lay = useMemo(() => chaletLayout(e, tech), [e, tech])
  const host = useRef<HTMLDivElement>(null)
  const visible = useOnScreen(host)
  // WebGL na CPU (SwiftShader/llvmpipe: aceleração desligada, VM, CI) rodava esta cena a ~4 fps com quadros
  // de ~270 ms, travando cliques e formulário; mesmo perfil mínimo do Stage (e66d657)
  const [quality] = useState(initialQuality)
  const software = quality === 'software'
  const high = quality === 'high'

  return (
    <div ref={host} style={{ width: '100%', height: '100%' }}>
    <Canvas
      // na CPU, render sob demanda: quadros só após uma mudança (Settle) ou interação (OrbitControls invalida)
      frameloop={!visible ? 'never' : software ? 'demand' : 'always'}
      shadows={software ? false : { type: THREE.PCFShadowMap }}
      dpr={software ? 1 : high ? [1, 1.75] : [1, 1.5]}
      gl={{ antialias: !software, alpha: false, powerPreference: 'high-performance' }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping
        gl.toneMappingExposure = 1.05
      }}
      style={{ touchAction: 'pan-y' }}
    >
      <color attach="background" args={[mood.horizon]} />
      <fog attach="fog" args={[mood.horizon, mood.fog[0], mood.fog[1]]} />
      <PerspectiveCamera makeDefault fov={34} near={0.5} far={600} position={[80, 60, 90]} />
      <Director step={s.exploded ? 'exploded' : s.step} span={lay.width} still={still} model={s.model} fog={mood.fog} />

      <SkyDome top={mood.top} horizon={mood.horizon} />
      {mood.stars && <Stars radius={260} depth={40} count={software ? 600 : 2500} factor={5} fade speed={software ? 0 : 0.4} />}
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

      {/* reflexos locais para vidro e metal — sem HDR externo */}
      <Environment resolution={128} frames={1}>
        <Lightformer form="rect" intensity={s.mood === 'night' ? 0.4 : 2} color={mood.horizon} position={[0, 4, -12]} scale={[40, 6, 1]} />
        <Lightformer form="rect" intensity={s.mood === 'night' ? 0.2 : 1.2} color={mood.top} position={[0, 16, 0]} rotation-x={Math.PI / 2} scale={[40, 40, 1]} />
        <Lightformer form="ring" intensity={1.5} color="#FFC38A" position={[-10, 3, 10]} scale={4} />
      </Environment>

      {/* terreno + lote */}
      <mesh rotation-x={-Math.PI / 2} position-y={-0.01} receiveShadow>
        <circleGeometry args={[240, 64]} />
        <meshStandardMaterial color={mood.ground} roughness={1} />
      </mesh>
      <Lot w={lay.lotW} d={lay.lotD} unitW={e.lot.unit.w} color={mood.lot} lots={e.model.lots} showDims={s.step === 'modelo' && !s.exploded} gated={e.development.id === 'alto-bellevue'} />
      <ContactShadows position-y={0.01} opacity={0.55} scale={lay.lotW + 20} blur={2.6} far={10} resolution={512} frames={still || software ? 1 : Infinity} />

      {software && <Settle deps={[s, lay, still]} />}
      <ChaletModel
        e={e}
        tech={tech}
        mood={s.mood}
        brandName={s.brandName}
        brandColor={s.brandColor}
        buildId={s.buildId}
        exploded={s.exploded}
        still={still}
        landscape={s.landscape}
      />
    </Canvas>
    </div>
  )
}

function SkyDome({ top, horizon }: { top: string; horizon: string }) {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: { top: { value: new THREE.Color(top) }, horizon: { value: new THREE.Color(horizon) } },
        vertexShader: 'varying vec3 vP; void main(){ vP = (modelMatrix*vec4(position,1.)).xyz; gl_Position = projectionMatrix*viewMatrix*vec4(vP,1.); }',
        fragmentShader:
          'uniform vec3 top; uniform vec3 horizon; varying vec3 vP; void main(){ float h = normalize(vP).y; float k = smoothstep(-0.02, 0.55, h); gl_FragColor = vec4(mix(horizon, top, pow(k, 0.7)), 1.); }',
      }),
    [top, horizon],
  )
  useEffect(() => () => mat.dispose(), [mat])
  return (
    <mesh material={mat} renderOrder={-1}>
      <sphereGeometry args={[400, 32, 16]} />
    </mesh>
  )
}

/** serras ao fundo — referência ao relevo do Agreste */
function Mountains({ color }: { color: string }) {
  const peaks = useMemo(() => {
    let seed = 9
    const r = () => {
      seed = (seed * 16807) % 2147483647
      return (seed - 1) / 2147483646
    }
    return Array.from({ length: 14 }, (_, i) => ({
      x: -300 + i * 46 + r() * 20,
      z: -200 - r() * 40,
      h: 14 + r() * 22,
      w: 110 + r() * 70,
    }))
  }, [])
  return (
    <group>
      {peaks.map((p, i) => (
        <mesh key={i} position={[p.x, p.h / 2 - 3, p.z]} scale={[1, 1, 0.5]}>
          <coneGeometry args={[p.w / 2, p.h, 7]} />
          <meshStandardMaterial color={color} roughness={1} flatShading />
        </mesh>
      ))}
    </group>
  )
}

function Lot({ w, d, unitW, color, lots, showDims, gated }: { w: number; d: number; unitW: number; color: string; lots: number; showDims: boolean; gated: boolean }) {
  const line = useMemo(() => new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.35 }), [])
  useEffect(() => () => line.dispose(), [line])
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position-y={0} receiveShadow>
        <planeGeometry args={[w, d]} />
        <meshStandardMaterial color={color} roughness={1} />
      </mesh>
      {/* calçada */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.005, d / 2 + 1.2]} receiveShadow>
        <planeGeometry args={[w + 30, 2.4]} />
        <meshStandardMaterial color={gated ? '#6F6A62' : '#8E8A82'} roughness={0.95} />
      </mesh>
      {/* divisas dos lotes */}
      {Array.from({ length: lots + 1 }, (_, i) => (
        <mesh key={i} material={line} position={[-w / 2 + i * unitW, 0.02, 0]}>
          <boxGeometry args={[0.05, 0.01, d]} />
        </mesh>
      ))}
      {[-d / 2, d / 2].map((z) => (
        <mesh key={z} material={line} position={[0, 0.02, z]}>
          <boxGeometry args={[w, 0.01, 0.05]} />
        </mesh>
      ))}
      {Array.from({ length: lots }, (_, i) => (
        <Label key={i} title={`Lote ${i + 1} · ${unitW} × ${d} m`} visible={showDims} height={0.75} position={[-w / 2 + unitW / 2 + i * unitW, 0.6, d / 2 + 0.4]} />
      ))}
    </group>
  )
}

/**
 * Diretor de câmera: cada etapa tem um enquadramento cinematográfico.
 * A câmera voa até ele; se o usuário girar, a transição cede o controle.
 */
/**
 * Com frameloop="demand", mantém quadros por alguns segundos depois de cada mudança de estado para o voo
 * da câmera e as animações do modelo (todas por dt) chegarem ao destino; depois o palco fica parado.
 */
function Settle({ deps, ms = 3000 }: { deps: unknown[]; ms?: number }) {
  const invalidate = useThree((st) => st.invalidate)
  const until = useRef(0)
  useEffect(() => {
    until.current = performance.now() + ms
    invalidate()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, invalidate, ms])
  useFrame(() => {
    if (performance.now() < until.current) invalidate()
  })
  return null
}

function Director({ step, span, still, model, fog }: { step: ChaletStepId | 'exploded'; span: number; still: boolean; model: string; fog: [number, number] }) {
  const controls = useRef<OrbitImpl>(null)

  // OrbitControls força touch-action: none no elemento de eventos; no celular a página precisa
  // continuar rolando com o dedo sobre o palco (gesto vertical rola, horizontal gira a casa)
  const events = useThree((st) => st.events)
  const gl = useThree((st) => st.gl)
  useEffect(() => {
    const targets = [events.connected, gl.domElement].filter((x): x is HTMLElement => x instanceof HTMLElement)
    const apply = () => targets.forEach((el) => { if (el.style.touchAction !== 'pan-y') el.style.touchAction = 'pan-y' })
    apply()
    const mo = new MutationObserver(apply)
    targets.forEach((el) => mo.observe(el, { attributes: true, attributeFilter: ['style'] }))
    return () => mo.disconnect()
  }, [events.connected, gl])
  const { camera, size, scene } = useThree()
  // celular/tablet: pinça para aproximar; no desktop a roda continua rolando a página (zoom só em tela cheia)
  const coarse = useMemo(() => typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches, [])
  const full = typeof document !== 'undefined' && !!document.fullscreenElement
  const zoomable = coarse || full
  const flight = useRef({ active: true, t: 0, from: new THREE.Vector3(), fromT: new THREE.Vector3() })
  const autoIdle = useRef(0)

  const goal = useMemo(() => {
    const sh = SHOTS[step]
    const aspect = Math.max(0.6, size.width / Math.max(1, size.height))
    // retrato: afasta só o necessário para a largura caber (antes afastava demais e a névoa apagava a casa)
    const base = (span * 1.25 + 14) * (aspect < 1 ? Math.min(1.9, 1.15 / aspect) : 1)
    const d = base * sh.d
    const pos = new THREE.Vector3(Math.sin(sh.az) * Math.cos(sh.el) * d, Math.sin(sh.el) * d + 1.2, Math.cos(sh.az) * Math.cos(sh.el) * d + sh.tz)
    return { pos, target: new THREE.Vector3(0, sh.ty, sh.tz - 1.5) }
  }, [step, span, size.width, size.height])

  useEffect(() => {
    flight.current.active = true
    flight.current.t = 0
    flight.current.from.copy(camera.position)
    flight.current.fromT.copy(controls.current?.target ?? new THREE.Vector3(0, 2, 0))
  }, [goal, camera, model])

  useEffect(() => {
    const c = controls.current
    if (!c) return
    const stop = () => {
      flight.current.active = false
      autoIdle.current = 0
    }
    c.addEventListener('start', stop)
    return () => c.removeEventListener('start', stop)
  }, [])

  // no desktop o painel cobre ~420 px à direita: desloca o eixo óptico para centralizar a casa na área livre
  useEffect(() => {
    const cam = camera as THREE.PerspectiveCamera
    if (size.width >= 1024) cam.setViewOffset(size.width, size.height, 210, 0, size.width, size.height)
    else cam.clearViewOffset()
    return () => cam.clearViewOffset()
  }, [camera, size.width, size.height])

  useFrame((_, dt) => {
    const c = controls.current
    if (!c) return
    // a névoa acompanha a distância da câmera: a casa nunca some, só o horizonte esmaece
    if (scene.fog instanceof THREE.Fog) {
      const dist = camera.position.distanceTo(c.target)
      scene.fog.near = Math.max(fog[0], dist * 1.05)
      scene.fog.far = Math.max(fog[1], dist * 2.6)
    }
    const f = flight.current
    if (still) {
      camera.position.copy(goal.pos)
      c.target.copy(goal.target)
      c.update()
      return
    }
    if (f.active) {
      f.t = Math.min(1, f.t + dt / 2.1)
      // easeInOutCubic com arco: a câmera sobe levemente no meio do voo
      const k = f.t < 0.5 ? 4 * f.t ** 3 : 1 - (-2 * f.t + 2) ** 3 / 2
      camera.position.lerpVectors(f.from, goal.pos, k)
      camera.position.y += Math.sin(Math.PI * k) * span * 0.08
      c.target.lerpVectors(f.fromT, goal.target, k)
      if (f.t >= 1) f.active = false
    }
    // na ficha, giro lento contínuo (showroom)
    autoIdle.current += dt
    c.autoRotate = step === 'ficha' && !f.active && autoIdle.current > 1.5
    c.update()
  })

  return (
    <OrbitControls
      ref={controls}
      makeDefault
      enablePan={false}
      enableZoom={zoomable}
      zoomSpeed={0.8}
      minDistance={span * 0.45 + 8}
      maxDistance={(span * 1.25 + 14) * 3.2}
      enableDamping
      dampingFactor={0.08}
      rotateSpeed={0.55}
      autoRotateSpeed={0.5}
      minPolarAngle={0.15}
      maxPolarAngle={1.48}
    />
  )
}
