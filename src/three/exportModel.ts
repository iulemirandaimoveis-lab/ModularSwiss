import type * as THREE from 'three'

/**
 * Ponte entre o palco 3D (dentro do <Canvas>) e a interface: o configurador registra
 * o grupo da casa e o botão "Baixar modelo 3D" exporta exatamente o que está na tela.
 * O GLB serve de entrada para Unreal (Interchange/glTF), Unity (glTFast), Blender
 * e serviços de retextura, sem refazer a modelagem.
 */
let current: THREE.Object3D | null = null

export function registerExportTarget(obj: THREE.Object3D | null) {
  current = obj
}

export function canExportModel() {
  return current !== null
}

export async function exportModelGlb(): Promise<Blob> {
  if (!current) throw new Error('Palco 3D ainda não carregou')
  // carregado sob demanda: o exportador só entra no bundle quando alguém baixa
  const { GLTFExporter } = await import('three/examples/jsm/exporters/GLTFExporter.js')
  const exporter = new GLTFExporter()
  const result = await exporter.parseAsync(current, { binary: true, onlyVisible: true, maxTextureSize: 2048 })
  return new Blob([result as ArrayBuffer], { type: 'model/gltf-binary' })
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
