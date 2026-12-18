import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { Label } from './ChaletModel'

export function SkyDome({ top, horizon }: { top: string; horizon: string }) {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: { top: { value: new THREE.Color(top) }, horizon: { value: new THREE.Color(horizon) } },
        vertexShader: 'varying vec3 vP; void main(){ vP = (modelMatrix*vec4(position,1.)).xyz; gl_Position = projectionMatrix*viewMatrix*vec4(vP,1.); }',
        fragmentShader:
          'uniform vec3 top; uniform vec3 horizon; varying vec3 vP; void main(){ float h = normalize(vP).y; float k = smoothstep(-0.02, 0.55, h); gl_FragColor = vec4(mix(horizon, top, pow(k, 0.7)), 1.); }',
      }),
    [top, horizon],
  )
  useEffect(() => () => mat.dispose(), [mat])
  return (
    <mesh material={mat} renderOrder={-1}>
      <sphereGeometry args={[400, 32, 16]} />
    </mesh>
  )
}

/** serras ao fundo — referência ao relevo do Agreste */
export function Mountains({ color }: { color: string }) {
  const peaks = useMemo(() => {
    let seed = 9
    const r = () => {
      seed = (seed * 16807) % 2147483647
      return (seed - 1) / 2147483646
    }
    return Array.from({ length: 14 }, (_, i) => ({
      x: -300 + i * 46 + r() * 20,
      z: -200 - r() * 40,
      h: 14 + r() * 22,
      w: 110 + r() * 70,
    }))
  }, [])
  return (
    <group>
      {peaks.map((p, i) => (
        <mesh key={i} position={[p.x, p.h / 2 - 3, p.z]} scale={[1, 1, 0.5]}>
          <coneGeometry args={[p.w / 2, p.h, 7]} />
          <meshStandardMaterial color={color} roughness={1} flatShading />
        </mesh>
      ))}
    </group>
  )
}

export function Lot({ w, d, units, realW, realD, color, showDims, gated }: { w: number; d: number; units: { label: string; w: number }[]; realW: number; realD: number; color: string; showDims: boolean; gated: boolean }) {
  const line = useMemo(() => new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.35 }), [])
  useEffect(() => () => line.dispose(), [line])
  // divisas na escala da cena (o terreno pode estar enquadrado)
  const k = w / realW
  const xs = units.reduce<number[]>((acc, u) => [...acc, acc[acc.length - 1] + u.w * k], [-w / 2])
  const fmt = (n: number) => n.toLocaleString('pt-BR', { maximumFractionDigits: 1 })
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position-y={0} receiveShadow>
        <planeGeometry args={[w, d]} />
        <meshStandardMaterial color={color} roughness={1} />
      </mesh>
      {/* calçada */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.005, d / 2 + 1.2]} receiveShadow>
        <planeGeometry args={[w + 30, 2.4]} />
        <meshStandardMaterial color={gated ? '#6F6A62' : '#8E8A82'} roughness={0.95} />
      </mesh>
      {/* divisas dos lotes */}
      {xs.map((x, i) => (
        <mesh key={i} material={line} position={[x, 0.02, 0]}>
          <boxGeometry args={[0.05, 0.01, d]} />
        </mesh>
      ))}
      {[-d / 2, d / 2].map((z) => (
        <mesh key={z} material={line} position={[0, 0.02, z]}>
          <boxGeometry args={[w, 0.01, 0.05]} />
        </mesh>
      ))}
      {units.map((u, i) => (
        <Label key={i} title={`${u.label} · ${fmt(u.w)} × ${fmt(realD)} m`} visible={showDims} height={0.75} position={[(xs[i] + xs[i + 1]) / 2, 0.6, d / 2 + 0.4]} />
      ))}
    </group>
  )
}
