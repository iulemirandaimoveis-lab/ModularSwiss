import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { OrbitControls, PerformanceMonitor, PerspectiveCamera, Stars } from '@react-three/drei'
import * as THREE from 'three'
import './tone'
import type { OrbitControls as OrbitImpl } from 'three-stdlib'
import ChaletModel from './ChaletModel'
import { chaletLayout } from '../lib/chaletLayout'
import type { Box } from '../lib/siteGeo'
import { Ground, Lot, Mountains, SkyDome, SkyLight } from './ChaletEnv'
import { MOODS } from './chaletMoods'
import { activeTech, chaletEstimate, useChalet } from '../lib/chalet'
import type { ChaletStepId } from '../data/chalets'
import { useOnScreen } from './useOnScreen'
import { DPR, SHADOW_MAP, initialQuality, isSoftwareGL, stepDown } from './quality'
import { FxCtx, createFx } from './fx'
import { FacadeProbe } from './Reflections'
import { Settle } from './Settle'
import { CaptureBridge } from './CaptureBridge'

// pós-processamento só no perfil alto: o tablet não baixa nem executa
const Effects = lazy(() => import('./Effects'))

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

export default function ChaletScene({ still = false, immersive = false }: { still?: boolean; immersive?: boolean }) {
  const s = useChalet()
  const e = useMemo(() => chaletEstimate(s), [s])
  const tech = useMemo(() => activeTech(s), [s])
  const mood = MOODS[s.mood]
  const lay = useMemo(() => chaletLayout(e, tech), [e, tech])
  // vista de implantação: enquadra o terreno e a casa (que pode passar das divisas)
  const planBox = useMemo(() => {
    const b = lay.lotBox
    const h = lay.body
    return { x0: Math.min(b.x0, h.x0), x1: Math.max(b.x1, h.x1), z0: Math.min(b.z0, h.z0), z1: Math.max(b.z1, h.z1) + 5 }
  }, [lay])
  const host = useRef<HTMLDivElement>(null)
  const visible = useOnScreen(host)
  // WebGL na CPU (SwiftShader/llvmpipe: aceleração desligada, VM, CI) rodava esta cena a ~4 fps com quadros
  // de ~270 ms, travando cliques e formulário; mesmo perfil mínimo do Stage (e66d657)
  const [quality, setQuality] = useState(initialQuality)
  const software = quality === 'software'
  const high = quality === 'high'
  // perfil forçado (?qualidade=) numa máquina sem GPU: imagem completa, mas só sob demanda
  const cpu = software || isSoftwareGL()
  const fx = useMemo(() => createFx(quality, mood.sky.zenith, mood.sky.horizon, mood.ground), [quality, mood])
  // tempo até a casa terminar de se montar (ver `pace` e Part em ChaletModel)
  const settle = still ? 0.3 : 4.6
  const facade: [number, number, number] = [lay.deck.x, 2.1, lay.deck.z + lay.deck.d / 2 - 0.5]
  // tudo o que muda o que o vidro reflete
  const stageKey = JSON.stringify([s.model, s.silhouette, s.tech, s.terrain, s.site?.q, s.site?.ns, s.site?.w, s.buildId, s.exploded, s.mood, s.landscape, s.cladding, s.stone])

  return (
    <div ref={host} style={{ width: '100%', height: '100%' }}>
    <Canvas
      // na CPU, render sob demanda: quadros só após uma mudança (Settle) ou interação (OrbitControls invalida)
      frameloop={!visible ? 'never' : cpu ? 'demand' : 'always'}
      shadows={software ? false : { type: THREE.PCFShadowMap }}
      dpr={DPR[quality]}
      gl={{ antialias: !software, alpha: false, powerPreference: 'high-performance' }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.AgXToneMapping
      }}
      style={{ touchAction: immersive ? 'none' : 'pan-y' }}
    >
      <FxCtx.Provider value={fx}>
      {!cpu && <PerformanceMonitor onDecline={() => setQuality(stepDown)} flipflops={3} />}
      <Exposure value={mood.exposure} />
      <color attach="background" args={[mood.horizon]} />
      <CaptureBridge bg={mood.horizon} exposure={mood.exposure} />
      <fog attach="fog" args={[mood.horizon, mood.fog[0], mood.fog[1]]} />
      <PerspectiveCamera makeDefault fov={34} near={0.5} far={600} position={[80, 60, 90]} />
      <Director step={s.exploded ? 'exploded' : s.step} span={lay.width} plan={s.plan ? planBox : null} still={still} model={s.model} fog={mood.fog} immersive={immersive} />

      <SkyDome mood={mood} octaves={software ? 3 : high ? 6 : 5} />
      {mood.stars && <Stars radius={260} depth={40} count={software ? 600 : 2500} factor={5} fade speed={software ? 0 : 0.4} />}
      <Mountains mood={mood} />
      <SkyLight mood={mood} moodId={s.mood} size={high ? 256 : 128} />
      <FacadeProbe position={facade} stageKey={stageKey} settle={settle} />

      <hemisphereLight args={mood.hemi} />
      <directionalLight
        position={mood.sun.pos}
        color={mood.sun.color}
        intensity={mood.sun.intensity}
        castShadow={!software}
        key={quality}
        shadow-mapSize={[SHADOW_MAP[quality], SHADOW_MAP[quality]]}
        shadow-camera-left={-32}
        shadow-camera-right={32}
        shadow-camera-top={32}
        shadow-camera-bottom={-32}
        shadow-camera-far={160}
        shadow-bias={-0.0004}
        shadow-normalBias={0.03}
      />

      <Ground color={mood.ground} />
      <Lot
        lay={lay}
        units={e.lot.units}
        color={mood.lot}
        dims={s.plan ? 'planta' : s.step === 'modelo' && !s.exploded ? 'resumo' : 'off'}
        title={[e.lot.real ? e.lot.label : `${e.terrain.name}, ${e.lot.label}`, `${e.lot.size}, ${e.lot.area.toLocaleString('pt-BR')} m²`]}
        gated={e.terrain.gated}
      />

      {cpu && <Settle deps={[s, lay, still, quality]} />}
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
      {high && <Suspense fallback={null}><Effects night={s.mood === 'night' || s.mood === 'blue'} /></Suspense>}
      </FxCtx.Provider>
    </Canvas>
    </div>
  )
}

function Exposure({ value }: { value: number }) {
  const { gl, invalidate } = useThree()
  useEffect(() => {
    gl.toneMappingExposure = value
    invalidate()
  }, [gl, value, invalidate])
  return null
}

/**
 * Diretor de câmera: cada etapa tem um enquadramento cinematográfico.
 * A câmera voa até ele; se o usuário girar, a transição cede o controle.
 */
function Director({ step, span, plan, still, model, fog, immersive }: { step: ChaletStepId | 'exploded'; span: number; plan: Box | null; still: boolean; model: string; fog: [number, number]; immersive: boolean }) {
  const controls = useRef<OrbitImpl>(null)

  // OrbitControls força touch-action: none no elemento de eventos; no celular a página precisa
  // continuar rolando com o dedo sobre o palco (gesto vertical rola, horizontal gira a casa)
  const events = useThree((st) => st.events)
  const gl = useThree((st) => st.gl)
  // no modo Apresentar nada rola por trás do palco: o dedo gira a casa em qualquer direção
  const gesture = immersive ? 'none' : 'pan-y'
  useEffect(() => {
    const targets = [events.connected, gl.domElement].filter((x): x is HTMLElement => x instanceof HTMLElement)
    const apply = () => targets.forEach((el) => { if (el.style.touchAction !== gesture) el.style.touchAction = gesture })
    apply()
    const mo = new MutationObserver(apply)
    targets.forEach((el) => mo.observe(el, { attributes: true, attributeFilter: ['style'] }))
    return () => mo.disconnect()
  }, [events.connected, gl, gesture])
  const { camera, size, scene } = useThree()
  // celular/tablet: pinça para aproximar; no desktop a roda continua rolando a página (zoom só em tela cheia)
  const coarse = useMemo(() => typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches, [])
  const full = typeof document !== 'undefined' && !!document.fullscreenElement
  const zoomable = coarse || full
  const flight = useRef({ active: true, t: 0, from: new THREE.Vector3(), fromT: new THREE.Vector3() })
  const autoIdle = useRef(0)

  const goal = useMemo(() => {
    if (plan) {
      // implantação: de cima, levemente inclinada para a rua, enquadrando o terreno inteiro (até 140 m)
      const cx = (plan.x0 + plan.x1) / 2
      const cz = (plan.z0 + plan.z1) / 2
      const aspect = Math.max(0.5, size.width / Math.max(1, size.height))
      const w = Math.min(140, plan.x1 - plan.x0 + 10)
      const dd = Math.min(140, plan.z1 - plan.z0 + 12)
      // fov vertical 34°: distância para caber a profundidade (altura) e a largura (pela proporção da tela)
      const t = Math.tan((34 * Math.PI) / 360)
      // margem para os painéis sobre a cena (título no alto, métricas e etapas embaixo): o terreno sobe
      // um pouco na tela e fica com folga em volta
      const dist = Math.max(dd / (2 * t), w / (2 * t * aspect)) * 1.32
      const tz = cz + dd * 0.1
      return { pos: new THREE.Vector3(cx, dist * 0.96, tz + dist * 0.28), target: new THREE.Vector3(cx, 0, tz) }
    }
    const sh = SHOTS[step]
    const aspect = Math.max(0.6, size.width / Math.max(1, size.height))
    // retrato: afasta só o necessário para a largura caber (antes afastava demais e a névoa apagava a casa)
    const base = (span * 1.25 + 14) * (aspect < 1 ? Math.min(1.9, 1.15 / aspect) : 1)
    const d = base * sh.d
    const pos = new THREE.Vector3(Math.sin(sh.az) * Math.cos(sh.el) * d, Math.sin(sh.el) * d + 1.2, Math.cos(sh.az) * Math.cos(sh.el) * d + sh.tz)
    return { pos, target: new THREE.Vector3(0, sh.ty, sh.tz - 1.5) }
  }, [step, span, plan, size.width, size.height])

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
    if (size.width >= 1024 && !immersive) cam.setViewOffset(size.width, size.height, 210, 0, size.width, size.height)
    else cam.clearViewOffset()
    return () => cam.clearViewOffset()
  }, [camera, size.width, size.height, immersive])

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
    c.autoRotate = step === 'ficha' && !plan && !f.active && autoIdle.current > 1.5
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
      maxDistance={Math.max((span * 1.25 + 14) * 3.2, plan ? goal.pos.distanceTo(goal.target) * 1.4 : 0)}
      enableDamping
      dampingFactor={0.08}
      rotateSpeed={0.55}
      autoRotateSpeed={0.5}
      minPolarAngle={plan ? 0 : 0.15}
      maxPolarAngle={1.48}
    />
  )
}
