import { Suspense, lazy, useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Environment, Lightformer, PerformanceMonitor, PerspectiveCamera } from '@react-three/drei'
import * as THREE from 'three'
import { ATMOSPHERES, PAPER_LIGHTING, type AtmosphereId, type Lighting } from './atmosphere'
import { INTERIOR_WALL, LED } from './materials'
import StudioControls, { type StudioFocus } from './StudioControls'

/**
 * Pós-processamento em chunk próprio: a cena aparece antes e o acabamento cinematográfico
 * chega em seguida. Se o chunk falhar (rede), segue o tonemapping do renderer.
 */
const PostFX = lazy(() => import('./PostFX').catch(() => ({ default: () => null })))

type Quality = 'high' | 'low' | 'software'

/**
 * WebGL rasterizado na CPU (SwiftShader, llvmpipe, Microsoft Basic Render): aceleração de hardware
 * desligada, VM sem GPU ou navegador headless. Ali sombras, DPR alto e pós-processamento travam a
 * thread principal antes que o PerformanceMonitor consiga rebaixar a qualidade.
 */
let softwareGL: boolean | undefined
function isSoftwareGL(): boolean {
  if (softwareGL !== undefined) return softwareGL
  softwareGL = false
  try {
    const gl = document.createElement('canvas').getContext('webgl')
    if (gl) {
      const ext = gl.getExtension('WEBGL_debug_renderer_info')
      const name = String(gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER))
      softwareGL = /swiftshader|llvmpipe|softpipe|software|basic render/i.test(name)
      gl.getExtension('WEBGL_lose_context')?.loseContext()
    }
  } catch {
    /* sem WebGL: o Canvas trata o erro */
  }
  return softwareGL
}

/** Software começa no perfil mínimo; toque, no econômico; o PerformanceMonitor rebaixa as demais se preciso. */
const initialQuality = (): Quality => {
  if (typeof window === 'undefined') return 'high'
  if (isSoftwareGL()) return 'software'
  return window.matchMedia('(pointer: coarse)').matches ? 'low' : 'high'
}

function isSoftwareRenderer(gl: THREE.WebGLRenderer) {
  const ctx = gl.getContext()
  const info = ctx.getExtension('WEBGL_debug_renderer_info')
  const name = String(info ? ctx.getParameter(info.UNMASKED_RENDERER_WEBGL) : ctx.getParameter(ctx.RENDERER))
  return /swiftshader|llvmpipe|software|basic render/i.test(name)
}

/** emissivos base dos materiais compartilhados (cada palco aplica o seu multiplicador) */
const BASE_EMISSIVE = { interior: INTERIOR_WALL.emissiveIntensity, led: LED.emissiveIntensity }

/**
 * Palco fotográfico: câmera em perspectiva com enquadramento automático,
 * sol de fim de tarde (como nas perspectivas do Bougainville), reflexos procedurais
 * para o vidro e névoa atmosférica. Sem HDRs externos.
 * Por cima: ambiências (dia · entardecer · noite), AO, bloom HDR, ACES, vinheta e SMAA,
 * com qualidade adaptativa à GPU.
 */
export default function Stage({
  children,
  radius,
  height = 1,
  interactive = true,
  autoRotate = false,
  tone = 'paper',
  atmosphere = 'entardecer',
  controls = 'rig',
  focus,
}: {
  children: ReactNode
  /** raio do conjunto (m) — define a distância da câmera */
  radius: number
  /** pavimentos — ajusta o ponto de mira */
  height?: number
  interactive?: boolean
  autoRotate?: boolean
  tone?: 'paper' | 'ink'
  /** só no palco escuro (configurador); o hero mantém a luz calibrada do palco claro */
  atmosphere?: AtmosphereId
  /** rig: giro sutil (vitrine do hero); studio: órbita, zoom, vistas prontas e tela cheia (configurador) */
  controls?: 'rig' | 'studio'
  focus?: Pick<StudioFocus, 'garden'>
}) {
  const ink = tone === 'ink'
  const lighting: Lighting = ink ? ATMOSPHERES[atmosphere] : PAPER_LIGHTING
  const [quality, setQuality] = useState<Quality>(initialQuality)
  const high = quality === 'high'
  const software = quality === 'software'
  // valor inicial do Environment; as trocas de ambiência são interpoladas em <Lights>
  const [envStart] = useState(lighting.env)
  const bg = ink ? '#1d2124' : '#e9e9e6'
  const host = useRef<HTMLDivElement>(null)
  const visible = useOnScreen(host)
  return (
    <div ref={host} style={{ width: '100%', height: '100%' }}>
    <Canvas
      frameloop={visible ? 'always' : 'never'}
      shadows={software ? false : { type: THREE.PCFShadowMap }}
      dpr={high ? [1, 2] : software ? 1 : [1, 1.5]}
      // antialias pelo SMAA do pós-processamento: MSAA no canvas seria memória desperdiçada
      gl={{ antialias: false, alpha: true, stencil: false, powerPreference: 'high-performance', toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: ink ? 1.25 : 1.05 }}
      style={{ touchAction: 'pan-y' }}
      // renderizador por software (SwiftShader/llvmpipe: CI, VMs, GPU bloqueada) começa no perfil econômico
      onCreated={({ gl }) => isSoftwareRenderer(gl) && setQuality('low')}
    >
      <PerspectiveCamera makeDefault fov={30} near={0.5} far={500} position={[40, 26, 44]} />
      <fog attach="fog" args={[bg, radius * 4.5, radius * 11]} />

      {!software && <PerformanceMonitor flipflops={2} onDecline={() => setQuality('low')} onFallback={() => setQuality('low')} />}
      <Lights lighting={lighting} />

      {/* reflexos: céu de fim de tarde em lightformers (procedural) */}
      <Environment resolution={256} frames={1} environmentIntensity={envStart}>
        <color attach="background" args={[ink ? '#27303b' : '#c9d6e3']} />
        <Lightformer form="rect" intensity={ink ? 3 : 2} color="#ffb070" position={[20, 6, 10]} scale={[30, 6, 1]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={1.4} color="#9fc0ff" position={[0, 22, 0]} rotation-x={Math.PI / 2} scale={[50, 50, 1]} />
        <Lightformer form="rect" intensity={0.8} color="#ffffff" position={[-20, 8, -10]} scale={[20, 8, 1]} target={[0, 0, 0]} />
      </Environment>

      {controls === 'studio' ? (
        <>
          <StudioControls radius={radius} height={height} garden={focus?.garden} />
          {children}
        </>
      ) : (
        <Rig radius={radius} height={height} interactive={interactive} autoRotate={autoRotate}>
          {children}
        </Rig>
      )}

      {!software && <Suspense fallback={null}>
        {/* AO: só no palco escuro (sobre o canvas transparente do hero ele acinzentaria o chão distante
            contra a página) e só no perfil alto, por ser o passe mais caro em GPU integrada/móvel */}
        <PostFX ao={high && ink} bloom={lighting.bloom.intensity} threshold={lighting.bloom.threshold} vignette={lighting.vignette} />
      </Suspense>}
    </Canvas>
    </div>
  )
}

/**
 * Luz-chave + preenchimento + ambiente em gradiente, interpolados a cada troca de ambiência
 * (≈0,6 s, como o blend de um Volume). Os emissivos compartilhados são escritos por quadro,
 * antes do render deste palco: hero e configurador não disputam o mesmo valor.
 */
function Lights({ lighting }: { lighting: Lighting }) {
  const key = useRef<THREE.DirectionalLight>(null)
  const fill = useRef<THREE.DirectionalLight>(null)
  const hemi = useRef<THREE.HemisphereLight>(null)
  const scene = useThree((st) => st.scene)
  const emissive = useRef({ interior: lighting.interior, led: lighting.led })

  const target = useMemo(
    () => ({
      key: new THREE.Color(lighting.key.color),
      keyPos: new THREE.Vector3(...lighting.key.position),
      fill: new THREE.Color(lighting.fill.color),
      sky: new THREE.Color(lighting.hemi[0]),
      ground: new THREE.Color(lighting.hemi[1]),
    }),
    [lighting],
  )

  useFrame((_, dt) => {
    const k = 1 - Math.exp(-5 * dt)
    const d = (a: number, b: number) => THREE.MathUtils.damp(a, b, 5, dt)
    if (key.current) {
      key.current.color.lerp(target.key, k)
      key.current.position.lerp(target.keyPos, k)
      key.current.intensity = d(key.current.intensity, lighting.key.intensity)
    }
    if (fill.current) {
      fill.current.color.lerp(target.fill, k)
      fill.current.intensity = d(fill.current.intensity, lighting.fill.intensity)
    }
    if (hemi.current) {
      hemi.current.color.lerp(target.sky, k)
      hemi.current.groundColor.lerp(target.ground, k)
      hemi.current.intensity = d(hemi.current.intensity, lighting.hemi[2])
    }
    scene.environmentIntensity = d(scene.environmentIntensity, lighting.env)
    const e = emissive.current
    e.interior = d(e.interior, lighting.interior)
    e.led = d(e.led, lighting.led)
    INTERIOR_WALL.emissiveIntensity = BASE_EMISSIVE.interior * e.interior
    LED.emissiveIntensity = BASE_EMISSIVE.led * e.led
  })

  return (
    <>
      <hemisphereLight ref={hemi} args={lighting.hemi} />
      <directionalLight
        ref={key}
        position={lighting.key.position}
        intensity={lighting.key.intensity}
        color={lighting.key.color}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-34}
        shadow-camera-right={34}
        shadow-camera-top={34}
        shadow-camera-bottom={-34}
        shadow-camera-far={120}
        shadow-bias={-0.0003}
        shadow-normalBias={0.02}
      />
      <directionalLight ref={fill} position={[-18, 10, -12]} intensity={lighting.fill.intensity} color={lighting.fill.color} />
    </>
  )
}

/**
 * Pausa o loop de renderização quando o palco sai da viewport ou a aba fica oculta:
 * duas cenas com sombras 2048² a 60 fps fora da tela drenam CPU e bateria no celular.
 */
function useOnScreen(ref: RefObject<HTMLElement | null>) {
  const [inView, setInView] = useState(true)
  const [tabVisible, setTabVisible] = useState(() => typeof document === 'undefined' || !document.hidden)
  useEffect(() => {
    const el = ref.current
    if (!el || typeof IntersectionObserver === 'undefined') return
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { rootMargin: '200px' })
    io.observe(el)
    const onVis = () => setTabVisible(!document.hidden)
    document.addEventListener('visibilitychange', onVis)
    return () => {
      io.disconnect()
      document.removeEventListener('visibilitychange', onVis)
    }
  }, [ref])
  return inView && tabVisible
}

const VIEW = new THREE.Vector3(0.75, 0.42, 1).normalize()

function Rig({
  children, radius, height, interactive, autoRotate,
}: { children: ReactNode; radius: number; height: number; interactive: boolean; autoRotate: boolean }) {
  const group = useRef<THREE.Group>(null)
  const { size, camera, pointer, gl } = useThree()
  const drag = useRef({ active: false, lastX: 0, yaw: 0 })
  const dist = useRef<number | null>(null)

  // arrastar horizontalmente gira o conjunto (mouse e toque; rolagem vertical preservada)
  useEffect(() => {
    if (!interactive) return
    const el = gl.domElement
    const down = (e: PointerEvent) => {
      drag.current.active = true
      drag.current.lastX = e.clientX
      el.style.cursor = 'grabbing'
    }
    const move = (e: PointerEvent) => {
      if (!drag.current.active) return
      drag.current.yaw += (e.clientX - drag.current.lastX) * 0.008
      drag.current.lastX = e.clientX
    }
    const up = () => {
      drag.current.active = false
      el.style.cursor = 'grab'
    }
    el.style.cursor = 'grab'
    el.addEventListener('pointerdown', down)
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
    return () => {
      el.removeEventListener('pointerdown', down)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
    }
  }, [gl, interactive])

  useFrame((state, dt) => {
    const g = group.current
    if (!g) return
    const cam = camera as THREE.PerspectiveCamera
    // enquadra a esfera do conjunto no menor dos campos de visão (retrato/paisagem)
    const aspect = size.width / Math.max(1, size.height)
    const vfov = THREE.MathUtils.degToRad(cam.fov)
    const hfov = 2 * Math.atan(Math.tan(vfov / 2) * aspect)
    const fit = (radius * 0.78) / Math.sin(Math.min(vfov, hfov) / 2)
    dist.current = dist.current === null ? fit : THREE.MathUtils.damp(dist.current, fit, 2.5, dt)
    const target = new THREE.Vector3(0, height * 1.1, 1)
    cam.position.copy(VIEW).multiplyScalar(dist.current).add(target)
    cam.lookAt(target)
    // em retrato (celular) sobe o enquadramento para não ficar sob o painel de métricas
    const lift = aspect < 0.9 ? Math.round(size.height * 0.1) : 0
    if (cam.view?.offsetY !== lift) {
      if (lift) cam.setViewOffset(size.width, size.height, 0, lift, size.width, size.height)
      else cam.clearViewOffset()
    }

    const auto = autoRotate ? Math.sin(state.clock.elapsedTime * 0.15) * 0.4 : 0
    const px = interactive && !drag.current.active ? pointer.x * 0.15 : 0
    g.rotation.y = THREE.MathUtils.damp(g.rotation.y, drag.current.yaw + auto + px, 4, dt)
  })

  return <group ref={group}>{children}</group>
}
