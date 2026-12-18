import { useCallback, useEffect, useMemo, useRef } from 'react'
import { useThree } from '@react-three/fiber'
import { CameraControls, CameraControlsImpl } from '@react-three/drei'
import * as THREE from 'three'
import { useViewer, viewerStore, type ViewId } from '../lib/viewer'

const { ACTION } = CameraControlsImpl

export type StudioFocus = {
  /** raio do conjunto (m) */
  radius: number
  /** pavimentos */
  height: number
  /** centro da piscina/lazer, quando houver */
  garden?: { x: number; z: number } | null
}

/**
 * Câmera de estúdio no estilo dos configuradores automotivos: órbita com amortecimento,
 * zoom limitado ao conjunto, vistas prontas (3/4, fachada, lateral, lazer, aérea) e
 * gestos completos só em tela cheia. No palco embutido, o arrasto vertical continua
 * rolando a página (touch-action: pan-y) e a roda do mouse não sequestra a rolagem.
 */
export default function StudioControls({ radius, height, garden }: StudioFocus) {
  const ref = useRef<CameraControlsImpl>(null)
  const { size, camera, gl, invalidate } = useThree()
  const { expanded } = useViewer()
  const first = useRef(true)

  // distância que enquadra a esfera do conjunto no menor campo de visão (retrato/paisagem)
  const aspect = size.width / Math.max(1, size.height)
  const fit = useMemo(() => {
    const vfov = THREE.MathUtils.degToRad((camera as THREE.PerspectiveCamera).fov)
    const hfov = 2 * Math.atan(Math.tan(vfov / 2) * aspect)
    return (radius * 0.78) / Math.sin(Math.min(vfov, hfov) / 2)
  }, [camera, aspect, radius])

  const pose = useCallback(
    (view: ViewId) => {
      const y = height * 1.1
      const t = new THREE.Vector3(0, y, 1)
      let az = Math.atan2(0.75, 1)
      let polar = 1.25
      let d = fit
      // em retrato (celular) o conjunto já ocupa a largura toda: aproximações cortariam a casa
      const close = (k: number) => fit * (aspect < 1 ? Math.max(k, 1) : k)
      switch (view) {
        case 'front':
          az = 0
          polar = 1.36
          d = close(0.82)
          break
        case 'side':
          az = Math.PI / 2
          polar = 1.3
          d = close(0.85)
          break
        case 'garden': {
          // à altura dos olhos, do lado da piscina, olhando o deck e a casa
          const g = garden ?? { x: radius * 0.3, z: -radius * 0.4 }
          az = Math.atan2(g.x, g.z) + 0.45
          polar = 1.22
          d = close(0.6) * (aspect < 1 ? 0.85 : 1)
          t.set(g.x * 0.55, y * 0.7, g.z * 0.55)
          break
        }
        case 'aerial':
          az = 0.35
          polar = 0.18
          d = fit * 1.1
          t.y = 0
          break
      }
      const p = new THREE.Vector3().setFromSphericalCoords(d, polar, az).add(t)
      return { p, t }
    },
    [fit, height, garden, radius, aspect],
  )

  const apply = useCallback(
    (view: ViewId, smooth: boolean) => {
      const c = ref.current
      if (!c) return
      const { p, t } = pose(view)
      void c.setLookAt(p.x, p.y, p.z, t.x, t.y, t.z, smooth)
    },
    [pose],
  )

  // limites: nunca abaixo do solo, nem mais perto que um ambiente, nem longe do terreno
  useEffect(() => {
    const c = ref.current
    if (!c) return
    c.minDistance = Math.max(5, radius * 0.28)
    c.maxDistance = fit * 1.9
    c.minPolarAngle = 0.05
    c.maxPolarAngle = THREE.MathUtils.degToRad(84)
    c.smoothTime = 0.35
    c.draggingSmoothTime = 0.12
    c.dollySpeed = 0.6
    const r = radius * 1.1
    c.setBoundary(new THREE.Box3(new THREE.Vector3(-r, 0, -r), new THREE.Vector3(r, height * 4 + 2, r)))
  }, [fit, radius, height])

  // gestos: embutido (girar com 1 dedo, pinça para zoom, rolagem da página livre) × tela cheia (tudo)
  useEffect(() => {
    const c = ref.current
    if (!c) return
    c.mouseButtons.left = ACTION.ROTATE
    c.mouseButtons.right = ACTION.TRUCK
    c.mouseButtons.middle = ACTION.DOLLY
    c.mouseButtons.wheel = expanded ? ACTION.DOLLY : ACTION.NONE
    c.touches.one = ACTION.TOUCH_ROTATE
    c.touches.two = expanded ? ACTION.TOUCH_DOLLY_TRUCK : ACTION.TOUCH_DOLLY
    c.touches.three = expanded ? ACTION.TOUCH_TRUCK : ACTION.NONE
    c.dollyToCursor = expanded
    // camera-controls força touch-action: none ao conectar; no palco embutido a página precisa rolar
    const el = gl.domElement
    const ta = expanded ? 'none' : 'pan-y'
    el.style.touchAction = ta
    const id = requestAnimationFrame(() => {
      el.style.touchAction = ta
    })
    return () => cancelAnimationFrame(id)
  }, [expanded, gl])

  // enquadra ao montar e quando o conjunto muda; ao redimensionar (tela cheia), só refaz a vista
  // pronta escolhida — um ângulo livre do usuário é preservado
  const scale = useRef({ radius, height })
  useEffect(() => {
    const changed = scale.current.radius !== radius || scale.current.height !== height
    scale.current = { radius, height }
    const view = viewerStore.get().view
    if (first.current || changed || view) apply(view ?? 'hero', !first.current)
    first.current = false
  }, [apply, radius, height])

  // comandos dos botões (zoom e vistas)
  useEffect(
    () =>
      viewerStore.onCommand((cmd) => {
        const c = ref.current
        if (!c) return
        if (cmd.type === 'view') apply(cmd.view, true)
        else void c.dolly(cmd.dir * Math.max(2, c.distance * 0.28), true)
      }),
    [apply],
  )

  // retrato (celular): sobe o enquadramento para não ficar sob o painel de métricas
  useEffect(() => {
    const cam = camera as THREE.PerspectiveCamera
    const lift = aspect < 0.9 && !expanded ? Math.round(size.height * 0.1) : 0
    if (lift) cam.setViewOffset(size.width, size.height, 0, lift, size.width, size.height)
    else cam.clearViewOffset()
    cam.updateProjectionMatrix()
    invalidate()
  }, [camera, aspect, size, expanded, invalidate])

  return (
    <CameraControls
      ref={ref}
      makeDefault
      onControlStart={() => viewerStore.clearView()}
    />
  )
}
