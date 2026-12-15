import { Suspense, lazy, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { ContactShadows, Grid, OrthographicCamera, PerformanceMonitor } from '@react-three/drei'
import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { ATMOSPHERES, type Atmosphere, type AtmosphereId } from './atmosphere'
import { MaterialsContext, type StageMaterials } from './stageMaterials'

/** pós-processamento em chunk próprio: a cena aparece antes, o acabamento cinematográfico chega em seguida.
 * Se o chunk falhar (rede), a cena segue com o tonemapping padrão do renderer. */
const PostFX = lazy(() => import('./PostFX').catch(() => ({ default: () => null })))

type Quality = 'high' | 'low'

/** GPUs móveis começam no perfil econômico; o PerformanceMonitor ajusta dali. */
const initialQuality = (): Quality =>
  typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches ? 'low' : 'high'

/**
 * Palco compartilhado: câmera isométrica ortográfica, iluminação por ambiência
 * (dia · entardecer · noite), reflexos de estúdio, oclusão ambiente,
 * bloom HDR nas janelas acesas e tonemapping fílmico.
 */
export default function Stage({
  children,
  extent,
  interactive = true,
  autoRotate = false,
  tone = 'paper',
  atmosphere = 'dia',
}: {
  children: ReactNode
  extent: number
  interactive?: boolean
  autoRotate?: boolean
  tone?: 'paper' | 'ink'
  atmosphere?: AtmosphereId
}) {
  const ink = tone === 'ink'
  const atm = ATMOSPHERES[atmosphere]
  const [quality, setQuality] = useState<Quality>(initialQuality)
  const high = quality === 'high'

  const materials = useMemo<StageMaterials>(
    () => ({
      glass: new THREE.MeshPhysicalMaterial({
        color: '#6F8794',
        roughness: 0.06,
        metalness: 0.2,
        transparent: true,
        opacity: 0.42,
        clearcoat: 1,
        clearcoatRoughness: 0.05,
        envMapIntensity: 0.55,
      }),
      interior: new THREE.MeshStandardMaterial({
        color: '#F3E3C6',
        emissive: '#FFD49C',
        emissiveIntensity: atm.interior,
      }),
    }),
    // o valor inicial vem da ambiência; as mudanças seguintes são interpoladas
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  )
  useEffect(() => () => Object.values(materials).forEach((m) => m.dispose()), [materials])

  return (
    <Canvas
      shadows={{ type: THREE.PCFShadowMap }}
      dpr={high ? [1, 2] : [1, 1.5]}
      gl={{ antialias: false, alpha: true, powerPreference: 'high-performance', stencil: false }}
      style={{ touchAction: 'pan-y' }}
    >
      <PerformanceMonitor onDecline={() => setQuality('low')} flipflops={2} onFallback={() => setQuality('low')} />
      <OrthographicCamera makeDefault position={[22, 17, 22]} zoom={30} near={-100} far={200} onUpdate={(c) => c.lookAt(0, 2.2, 0)} />

      <Lights atm={atm} ink={ink} materials={materials} />

      <StudioEnvironment />

      <MaterialsContext.Provider value={materials}>
        <Rig extent={extent} interactive={interactive} autoRotate={autoRotate}>
          {children}
        </Rig>
      </MaterialsContext.Provider>

      <mesh rotation-x={-Math.PI / 2} position-y={-0.01} receiveShadow>
        <planeGeometry args={[200, 200]} />
        <shadowMaterial opacity={(ink ? 0.45 : 0.16) * atm.shadow} />
      </mesh>
      <Grid
        position-y={-0.005}
        args={[60, 60]}
        cellSize={1.5}
        cellThickness={0.6}
        cellColor={ink ? '#2a2a2a' : '#d6d1c8'}
        sectionSize={6}
        sectionThickness={1}
        sectionColor={ink ? '#3c3c3c' : '#c4bdb1'}
        fadeDistance={60}
        fadeStrength={2.2}
        infiniteGrid
      />
      <ContactShadows position-y={0} opacity={(ink ? 0.7 : 0.45) * atm.shadow} scale={50} blur={2.4} far={8} resolution={high ? 512 : 256} />

      {/* AO só no perfil alto: é o passe mais caro em GPU integrada/móvel */}
      <Suspense fallback={null}>
        <PostFX ao={high} bloom={atm.bloom.intensity} threshold={atm.bloom.threshold} vignette={ink ? atm.vignette : atm.vignette * 0.5} />
      </Suspense>
    </Canvas>
  )
}

/** Estúdio de reflexos procedural (PMREM): sem download de HDRI, ~1 ms na montagem. */
function StudioEnvironment() {
  const { gl, scene } = useThree()
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl)
    const room = new RoomEnvironment()
    const rt = pmrem.fromScene(room, 0.04)
    scene.environment = rt.texture
    return () => {
      scene.environment = null
      rt.dispose()
      pmrem.dispose()
      room.dispose()
    }
  }, [gl, scene])
  return null
}

/**
 * Luz-chave quente + preenchimento frio + ambiente em gradiente.
 * Ao trocar de ambiência, tudo é interpolado (≈0,6 s), como um blend de Volume.
 */
function Lights({ atm, ink, materials }: { atm: Atmosphere; ink: boolean; materials: StageMaterials }) {
  const key = useRef<THREE.DirectionalLight>(null)
  const fill = useRef<THREE.DirectionalLight>(null)
  const hemi = useRef<THREE.HemisphereLight>(null)
  const scene = useThree((s) => s.scene)

  const target = useMemo(
    () => ({
      key: new THREE.Color(atm.key.color),
      keyPos: new THREE.Vector3(...atm.key.position),
      fill: new THREE.Color(atm.fill.color),
      sky: new THREE.Color(atm.hemi[0]),
      ground: new THREE.Color(ink ? '#1a1a1a' : atm.hemi[1]),
    }),
    [atm, ink],
  )

  useFrame((_, dt) => {
    const k = 1 - Math.exp(-5 * dt)
    const d = (a: number, b: number) => THREE.MathUtils.damp(a, b, 5, dt)
    if (key.current) {
      key.current.color.lerp(target.key, k)
      key.current.position.lerp(target.keyPos, k)
      key.current.intensity = d(key.current.intensity, atm.key.intensity * (ink ? 0.85 : 1))
    }
    if (fill.current) {
      fill.current.color.lerp(target.fill, k)
      fill.current.intensity = d(fill.current.intensity, atm.fill.intensity)
    }
    if (hemi.current) {
      hemi.current.color.lerp(target.sky, k)
      hemi.current.groundColor.lerp(target.ground, k)
      hemi.current.intensity = d(hemi.current.intensity, atm.hemi[2] * (ink ? 0.8 : 1.2))
    }
    materials.interior.emissiveIntensity = d(materials.interior.emissiveIntensity, atm.interior)
    scene.environmentIntensity = d(scene.environmentIntensity, atm.env)
  })

  return (
    <>
      <hemisphereLight ref={hemi} args={[atm.hemi[0], ink ? '#1a1a1a' : atm.hemi[1], atm.hemi[2]]} />
      <directionalLight
        ref={key}
        position={atm.key.position}
        intensity={atm.key.intensity}
        color={atm.key.color}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-25}
        shadow-camera-right={25}
        shadow-camera-top={25}
        shadow-camera-bottom={-25}
        shadow-bias={-0.0004}
        shadow-normalBias={0.02}
      />
      <directionalLight ref={fill} position={[-10, 8, -6]} intensity={atm.fill.intensity} color={atm.fill.color} />
    </>
  )
}

function Rig({
  children, extent, interactive, autoRotate,
}: { children: ReactNode; extent: number; interactive: boolean; autoRotate: boolean }) {
  const group = useRef<THREE.Group>(null)
  const { size, camera, pointer, gl } = useThree()
  const drag = useRef({ active: false, lastX: 0, yaw: 0 })

  // arrastar horizontalmente gira o conjunto (mouse e toque)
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
    return () => {
      el.removeEventListener('pointerdown', down)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
    }
  }, [gl, interactive])

  useFrame((state, dt) => {
    const g = group.current
    if (!g) return
    // zoom proporcional à extensão e ao tamanho do canvas
    const target = Math.min(size.width / (extent * 1.75 + 10), size.height / 16)
    const cam = camera as THREE.OrthographicCamera
    cam.zoom = THREE.MathUtils.damp(cam.zoom, target, 3, dt)
    cam.updateProjectionMatrix()

    const auto = autoRotate ? Math.sin(state.clock.elapsedTime * 0.18) * 0.35 : 0
    const px = interactive && !drag.current.active ? pointer.x * 0.2 : 0
    g.rotation.y = THREE.MathUtils.damp(g.rotation.y, drag.current.yaw + auto + px, 4, dt)
  })

  return <group ref={group}>{children}</group>
}
