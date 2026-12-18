import { useMemo, useRef, useState } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { Edges, Grid, OrbitControls, PerspectiveCamera } from '@react-three/drei'
import * as THREE from 'three'
import { MODULES, STATUS_META, fabProgress, moduleStatus, type TwinModule } from './data'

const H = 3.1
const TMP = new THREE.Color()
/** centraliza o conjunto na origem */
const OX = -2.5
const OZ = 3

interface Props {
  day: number
  selected: string | null
  onSelect: (id: string | null) => void
  still?: boolean
}

/**
 * Gêmeo digital da residência: cada módulo assume a aparência do estado em que está no dia escolhido.
 * Em projeto = contorno; na fábrica = volume translúcido que se preenche; em transporte = suspenso;
 * montado = sólido com aresta luminosa.
 */
export default function TwinScene({ day, selected, onSelect, still = false }: Props) {
  return (
    <Canvas dpr={[1, 2]} gl={{ antialias: true, alpha: true }} onPointerMissed={() => onSelect(null)}>
      <PerspectiveCamera makeDefault position={[30, 23, 32]} fov={30} />
      <OrbitControls
        enablePan={false}
        minDistance={24}
        maxDistance={70}
        minPolarAngle={0.35}
        maxPolarAngle={1.35}
        autoRotate={!still && !selected}
        autoRotateSpeed={0.35}
        target={[0, 3.6, -1]}
      />
      <ambientLight intensity={0.35} />
      <directionalLight position={[12, 20, 8]} intensity={1.6} color="#FFF1DE" />
      <directionalLight position={[-14, 10, -10]} intensity={0.5} color="#9FD3B4" />

      <group position={[OX, 0, OZ]}>
        {MODULES.map((m) => (
          <ModuleBlock key={m.id} m={m} day={day} selected={selected === m.id} onSelect={onSelect} still={still} />
        ))}
      </group>

      <Lot />
      {!still && <ScanPlane />}
      <Grid
        position-y={-0.01}
        args={[80, 80]}
        cellSize={1}
        cellThickness={0.5}
        cellColor="#1F2A27"
        sectionSize={5}
        sectionThickness={0.9}
        sectionColor="#2C3C37"
        fadeDistance={55}
        fadeStrength={2}
        infiniteGrid
      />
    </Canvas>
  )
}

function ModuleBlock({
  m, day, selected, onSelect, still,
}: { m: TwinModule; day: number; selected: boolean; onSelect: (id: string) => void; still: boolean }) {
  const group = useRef<THREE.Group>(null)
  const fill = useRef<THREE.Mesh>(null)
  const [hover, setHover] = useState(false)
  const status = moduleStatus(m, day)
  const color = STATUS_META[status].color
  const progress = fabProgress(m, day)
  const baseY = m.level * H + H / 2
  const targetY = status === 'transit' ? baseY + 4.2 : baseY

  const mat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#4B5356', roughness: 0.55, metalness: 0.35, transparent: true }),
    [],
  )

  useFrame((state, dt) => {
    const g = group.current
    if (!g) return
    if (still) {
      g.position.y = targetY
    } else {
      const bob = status === 'transit' ? Math.sin(state.clock.elapsedTime * 1.6 + m.x) * 0.25 : 0
      g.position.y = THREE.MathUtils.damp(g.position.y, targetY + bob, 4, dt)
    }
    const want =
      status === 'installed' ? 1 : status === 'transit' ? 0.55 : status === 'factory' ? 0.12 + progress * 0.25 : 0.02
    mat.opacity = THREE.MathUtils.damp(mat.opacity, want, 6, dt)
    mat.color.lerp(TMP.set(status === 'installed' ? '#59676A' : color), 0.08)
    mat.emissive.set(selected || hover ? color : '#000000')
    mat.emissiveIntensity = selected ? 0.35 : hover ? 0.2 : 0
    // barra interna de fabricação cresce com o avanço
    if (fill.current) {
      const s = status === 'factory' ? Math.max(0.02, progress) : 0
      fill.current.scale.y = THREE.MathUtils.damp(fill.current.scale.y, s, 5, dt)
      fill.current.position.y = -H / 2 + (fill.current.scale.y * (H - 0.2)) / 2 + 0.1
    }
  })

  return (
    <group ref={group} position={[m.x, targetY, m.z]}>
      <mesh
        material={mat}
        onClick={(e) => {
          e.stopPropagation()
          onSelect(m.id)
        }}
        onPointerOver={(e) => {
          e.stopPropagation()
          setHover(true)
          document.body.style.cursor = 'pointer'
        }}
        onPointerOut={() => {
          setHover(false)
          document.body.style.cursor = ''
        }}
      >
        <boxGeometry args={[m.w - 0.12, H - 0.08, m.d - 0.12]} />
        <Edges threshold={15} color={selected ? '#FFFFFF' : color} lineWidth={selected ? 2 : 1} />
      </mesh>
      <mesh ref={fill} scale={[1, 0.001, 1]}>
        <boxGeometry args={[m.w - 0.5, H - 0.2, m.d - 0.5]} />
        <meshBasicMaterial color={color} transparent opacity={0.28} depthWrite={false} />
      </mesh>
      {status === 'transit' && (
        // cabo do guindaste
        <mesh position={[0, H / 2 + 4, 0]}>
          <cylinderGeometry args={[0.02, 0.02, 8, 6]} />
          <meshBasicMaterial color="#7DB7E8" transparent opacity={0.5} />
        </mesh>
      )}
    </group>
  )
}

/** contorno do terreno (lotes 14 e 15) */
function Lot() {
  const geo = useMemo(() => {
    const w = 30, d = 22
    const pts = [
      [-w / 2, 0, -d / 2], [w / 2, 0, -d / 2], [w / 2, 0, d / 2], [-w / 2, 0, d / 2], [-w / 2, 0, -d / 2],
    ].map(([x, y, z]) => new THREE.Vector3(x, y + 0.02, z))
    return new THREE.BufferGeometry().setFromPoints(pts)
  }, [])
  const line = useMemo(() => new THREE.Line(geo, new THREE.LineDashedMaterial({ color: '#9FD3B4', dashSize: 0.6, gapSize: 0.4, transparent: true, opacity: 0.55 })), [geo])
  line.computeLineDistances()
  return (
    <group>
      <primitive object={line} />
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.005, 0]}>
        <planeGeometry args={[30, 22]} />
        <meshBasicMaterial color="#9FD3B4" transparent opacity={0.035} />
      </mesh>
    </group>
  )
}

/** plano de varredura: leitura contínua dos sensores do canteiro */
function ScanPlane() {
  const ref = useRef<THREE.Mesh>(null)
  useFrame((state) => {
    if (!ref.current) return
    const t = (state.clock.elapsedTime * 0.22) % 1
    ref.current.position.y = t * 7.5
    ;(ref.current.material as THREE.MeshBasicMaterial).opacity = 0.09 * Math.sin(t * Math.PI)
  })
  return (
    <mesh ref={ref} rotation-x={-Math.PI / 2}>
      <planeGeometry args={[30, 22]} />
      <meshBasicMaterial color="#9FD3B4" transparent opacity={0.08} side={THREE.DoubleSide} depthWrite={false} />
    </mesh>
  )
}
