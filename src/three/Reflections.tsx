import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { Reflector } from 'three/examples/jsm/objects/Reflector.js'
import { planarWaterShader, useFx, type Fx } from './fx'

const SIZE: Record<Fx['quality'], number> = { high: 512, medium: 256, low: 128, software: 64 }

/**
 * Sonda de reflexo diante da fachada. Fotografa o entorno em seis direções quando algo muda e de novo
 * quando a montagem termina; fora isso não custa nada por quadro.
 */
export function FacadeProbe({ position, stageKey, settle }: { position: [number, number, number]; stageKey: string; settle: number }) {
  const fx = useFx()
  const { gl, scene, invalidate } = useThree()
  const [x, y, z] = position
  const cam = useMemo(() => {
    const target = new THREE.WebGLCubeRenderTarget(SIZE[fx.quality], { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter })
    return new THREE.CubeCamera(0.2, 500, target)
  }, [fx.quality])
  useEffect(() => () => {
    fx.u.fxProbeOn.value = 0
    fx.u.fxProbe.value = null
    cam.renderTarget.dispose()
  }, [cam, fx])

  // instantes em que a captura é refeita: logo (céu e chão), no meio da montagem e com a casa pronta
  const plan = useRef<{ at: number[]; t: number }>({ at: [], t: 0 })
  useEffect(() => {
    plan.current = { at: fx.quality === 'software' ? [settle] : [0.05, settle * 0.5, settle], t: 0 }
    fx.busyUntil = performance.now() + settle * 1000 + 1500
  }, [settle, fx, x, y, z, stageKey])

  useFrame((_, dt) => {
    fx.u.fxTime.value += Math.min(dt, 0.1)
    const q = plan.current
    if (!q.at.length) return
    q.t += Math.min(dt, 0.25)
    if (q.t < q.at[0]) return
    while (q.at.length && q.t >= q.at[0]) q.at.shift()
    cam.position.set(x, y, z)
    cam.updateMatrixWorld(true)
    // vidro, espelho, água e etiquetas não entram na própria foto
    const hidden: THREE.Object3D[] = []
    scene.traverse((o) => {
      if (!o.visible) return
      const m = (o as THREE.Mesh).material as THREE.Material | undefined
      if ((o as THREE.Sprite).isSprite || (m && !Array.isArray(m) && /^(glass|mirror)$/.test(m.name))) {
        o.visible = false
        hidden.push(o)
      }
    })
    const auto = gl.shadowMap.autoUpdate
    gl.shadowMap.autoUpdate = false
    fx.capturing = true
    // a sonda anterior não pode ser lida enquanto é reescrita
    fx.u.fxProbe.value = null
    fx.u.fxProbeOn.value = 0
    cam.update(gl, scene)
    fx.capturing = false
    gl.shadowMap.autoUpdate = auto
    hidden.forEach((o) => (o.visible = true))
    fx.u.fxProbe.value = cam.renderTarget.texture
    fx.u.fxProbePos.value.copy(cam.position)
    fx.u.fxProbeOn.value = 1
    invalidate()
  })
  return null
}

/** Piscina com reflexo plano da casa e do céu; só redesenha o reflexo quando a câmera ou a cena se movem. */
export function PlanarWater({ w, d, light, glow, position }: { w: number; d: number; light: number; glow: number; position: [number, number, number] }) {
  const fx = useFx()
  const mirror = useMemo(() => {
    const px = fx.quality === 'high' ? 1024 : 512
    const r = new Reflector(new THREE.PlaneGeometry(w, d), {
      textureWidth: px, textureHeight: px, multisample: fx.quality === 'high' ? 4 : 0, clipBias: 0.003, shader: planarWaterShader(fx, light, glow),
    })
    // o Reflector clona os uniforms: religa os compartilhados do palco
    Object.assign((r.material as THREE.ShaderMaterial).uniforms, fx.u)
    const render = r.onBeforeRender
    const last = new THREE.Matrix4()
    const lastP = new THREE.Matrix4()
    r.onBeforeRender = function (this: THREE.Object3D, gl, scene, camera, ...rest) {
      if (fx.capturing) return
      const still = last.equals(camera.matrixWorld) && lastP.equals(camera.projectionMatrix)
      if (still && performance.now() > fx.busyUntil) return
      last.copy(camera.matrixWorld)
      lastP.copy(camera.projectionMatrix)
      render.call(this, gl, scene, camera, ...rest)
    }
    return r
  }, [fx, w, d, light, glow])
  useEffect(() => () => {
    mirror.geometry.dispose()
    mirror.dispose()
  }, [mirror])
  return <primitive object={mirror} position={position} rotation-x={-Math.PI / 2} />
}
