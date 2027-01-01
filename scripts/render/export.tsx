/**
 * Página de exportação (fora do site, só no servidor de desenvolvimento): monta a casa com o mesmo
 * modelo paramétrico do configurador e devolve um GLB em metros, com os materiais nomeados.
 * Uso: node scripts/render/export.mjs
 */
import { Canvas, useThree } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import { createRoot } from 'react-dom/client'
import * as THREE from 'three'
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js'
import { CHALET_DEFAULT, activeTech, chaletEstimate, type ChaletState } from '../../src/lib/chalet'
import { chaletLayout } from '../../src/lib/chaletLayout'
import { ALL_MODELS, SILHOUETTES } from '../../src/data/chalets'
import ChaletModel from '../../src/three/ChaletModel'
import { FxCtx, createFx } from '../../src/three/fx'

const q = new URLSearchParams(location.search)
const model = ALL_MODELS.find((m) => m.id === q.get('modelo')) ?? ALL_MODELS[0]
const state: ChaletState = {
  ...CHALET_DEFAULT,
  line: model.line,
  model: model.id,
  silhouette: SILHOUETTES.find((s) => s.line === model.line)!.id,
  tech: ['solar', 'piscina', 'firepit'],
}

/** o exportador só conhece materiais padrão: vidro, espelho e água viram marcadores pelo nome */
function bake(scene: THREE.Scene) {
  const out = new THREE.Scene()
  scene.updateMatrixWorld(true)
  const swap = new Map<string, THREE.Material>()
  const plain = (m: THREE.Material) => {
    if (!(m instanceof THREE.ShaderMaterial) && !(m instanceof THREE.MeshBasicMaterial)) return m
    if (!swap.has(m.name)) swap.set(m.name, new THREE.MeshStandardMaterial({ name: m.name, side: m.side }))
    return swap.get(m.name)!
  }
  scene.traverse((o) => {
    const mesh = o as THREE.Mesh
    if (!mesh.isMesh || !mesh.visible || Array.isArray(mesh.material)) return
    if (mesh.name === 'capim') return // o gramado é semeado no Blender
    const add = (matrix: THREE.Matrix4) => {
      const c = new THREE.Mesh(mesh.geometry, plain(mesh.material as THREE.Material))
      c.name = mesh.name || (mesh.material as THREE.Material).name
      matrix.decompose(c.position, c.quaternion, c.scale)
      out.add(c)
    }
    if (mesh instanceof THREE.InstancedMesh) {
      const m = new THREE.Matrix4()
      for (let i = 0; i < mesh.count; i++) {
        mesh.getMatrixAt(i, m)
        add(m.premultiply(mesh.matrixWorld))
      }
    } else add(mesh.matrixWorld)
  })
  return out
}

function Export({ layout }: { layout: unknown }) {
  const { scene } = useThree()
  useEffect(() => {
    const w = window as unknown as { exportar: () => Promise<{ glb: string; layout: unknown }> }
    w.exportar = async () => {
      const buf = (await new GLTFExporter().parseAsync(bake(scene), { binary: true })) as ArrayBuffer
      const bytes = new Uint8Array(buf)
      let s = ''
      for (let i = 0; i < bytes.length; i += 32768) s += String.fromCharCode(...bytes.subarray(i, i + 32768))
      return { glb: btoa(s), layout }
    }
  }, [scene, layout])
  return null
}

function App() {
  const e = useMemo(() => chaletEstimate(state), [])
  const tech = useMemo(() => activeTech(state), [])
  const layout = useMemo(() => chaletLayout(e, tech), [e, tech])
  const fx = useMemo(() => createFx('high', '#88aacc', '#ffffff', '#556644'), [])
  return (
    <Canvas>
      <FxCtx.Provider value={fx}>
        <ChaletModel e={e} tech={tech} mood="golden" brandName="Modular Swiss" brandColor="#2E4B3F" buildId={1} exploded={false} still landscape={model.line === 'chale' ? 'altitude' : 'tropical'} labels={false} />
        <Export layout={layout} />
      </FxCtx.Provider>
    </Canvas>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
