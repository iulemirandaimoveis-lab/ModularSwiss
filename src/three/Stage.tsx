import { useEffect, useRef, type ReactNode } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { ContactShadows, Grid, OrthographicCamera } from '@react-three/drei'
import * as THREE from 'three'

/**
 * Palco compartilhado: câmera isométrica ortográfica, luz de fim de tarde,
 * grade técnica e sombras de contato. O zoom acompanha a extensão do conjunto.
 */
export default function Stage({
  children,
  extent,
  interactive = true,
  autoRotate = false,
  tone = 'paper',
}: {
  children: ReactNode
  extent: number
  interactive?: boolean
  autoRotate?: boolean
  tone?: 'paper' | 'ink'
}) {
  const ink = tone === 'ink'
  return (
    <Canvas shadows={{ type: THREE.PCFShadowMap }} dpr={[1, 2]} gl={{ antialias: true, alpha: true }} style={{ touchAction: 'pan-y' }}>
      <OrthographicCamera makeDefault position={[22, 17, 22]} zoom={30} near={-100} far={200} onUpdate={(c) => c.lookAt(0, 2.2, 0)} />
      <hemisphereLight args={[ink ? '#9aa3b0' : '#ffffff', ink ? '#1a1a1a' : '#d9d2c6', ink ? 0.7 : 1.1]} />
      <directionalLight
        position={[14, 22, 9]}
        intensity={ink ? 2.2 : 2.6}
        color="#FFF1DE"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-25}
        shadow-camera-right={25}
        shadow-camera-top={25}
        shadow-camera-bottom={-25}
        shadow-bias={-0.0004}
      />
      <directionalLight position={[-10, 8, -6]} intensity={0.5} color="#C9D6FF" />
      <Rig extent={extent} interactive={interactive} autoRotate={autoRotate}>
        {children}
      </Rig>
      <mesh rotation-x={-Math.PI / 2} position-y={-0.01} receiveShadow>
        <planeGeometry args={[200, 200]} />
        <shadowMaterial opacity={ink ? 0.45 : 0.16} />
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
      <ContactShadows position-y={0} opacity={ink ? 0.7 : 0.45} scale={50} blur={2.4} far={8} resolution={512} />
    </Canvas>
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
