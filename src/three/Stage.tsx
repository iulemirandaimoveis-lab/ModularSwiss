import { useEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Environment, Lightformer, PerspectiveCamera } from '@react-three/drei'
import * as THREE from 'three'

/**
 * Palco fotográfico: câmera em perspectiva com enquadramento automático,
 * sol de fim de tarde (como nas perspectivas do Bougainville), reflexos procedurais
 * para o vidro e névoa atmosférica. Sem HDRs externos.
 */
export default function Stage({
  children,
  radius,
  height = 1,
  interactive = true,
  autoRotate = false,
  tone = 'paper',
}: {
  children: ReactNode
  /** raio do conjunto (m) — define a distância da câmera */
  radius: number
  /** pavimentos — ajusta o ponto de mira */
  height?: number
  interactive?: boolean
  autoRotate?: boolean
  tone?: 'paper' | 'ink'
}) {
  const ink = tone === 'ink'
  const bg = ink ? '#1d2124' : '#e9e9e6'
  const host = useRef<HTMLDivElement>(null)
  const visible = useOnScreen(host)
  return (
    <div ref={host} style={{ width: '100%', height: '100%' }}>
    <Canvas
      frameloop={visible ? 'always' : 'never'}
      shadows={{ type: THREE.PCFShadowMap }}
      dpr={[1, 2]}
      gl={{ antialias: true, alpha: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: ink ? 1.25 : 1.05 }}
      style={{ touchAction: 'pan-y' }}
    >
      <PerspectiveCamera makeDefault fov={30} near={0.5} far={500} position={[40, 26, 44]} />
      <fog attach="fog" args={[bg, radius * 4.5, radius * 11]} />

      <hemisphereLight args={[ink ? '#a4b6d4' : '#ffffff', ink ? '#3a362c' : '#cfc6b4', ink ? 0.9 : 1.05]} />
      <directionalLight
        position={[26, 20, 18]}
        intensity={ink ? 3.2 : 3}
        color={ink ? '#ffd4a8' : '#fff3e4'}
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
      <directionalLight position={[-18, 10, -12]} intensity={ink ? 0.4 : 0.55} color="#a9bde6" />

      {/* reflexos: céu de fim de tarde em lightformers (procedural) */}
      <Environment resolution={256} frames={1} environmentIntensity={ink ? 0.55 : 0.8}>
        <color attach="background" args={[ink ? '#27303b' : '#c9d6e3']} />
        <Lightformer form="rect" intensity={ink ? 3 : 2} color="#ffb070" position={[20, 6, 10]} scale={[30, 6, 1]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={1.4} color="#9fc0ff" position={[0, 22, 0]} rotation-x={Math.PI / 2} scale={[50, 50, 1]} />
        <Lightformer form="rect" intensity={0.8} color="#ffffff" position={[-20, 8, -10]} scale={[20, 8, 1]} target={[0, 0, 0]} />
      </Environment>

      <Rig radius={radius} height={height} interactive={interactive} autoRotate={autoRotate}>
        {children}
      </Rig>
    </Canvas>
    </div>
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
