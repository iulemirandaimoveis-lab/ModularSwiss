import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { Label } from './ChaletModel'
import type { ChaletLayout } from '../lib/chaletLayout'
import type { SiteEdge } from '../lib/siteGeo'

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

type P2 = [number, number]

/** faixa plana no chão entre dois pontos (x, z): divisas e guias com espessura constante */
function Strip({ a, b, w, y, mat, dash }: { a: P2; b: P2; w: number; y: number; mat: THREE.Material; dash?: number }) {
  const dx = b[0] - a[0]
  const dz = b[1] - a[1]
  const len = Math.hypot(dx, dz)
  const rot = -Math.atan2(dz, dx)
  if (len < 0.05) return null
  if (!dash) {
    return (
      <mesh material={mat} position={[(a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2]} rotation-y={rot}>
        <boxGeometry args={[len, 0.01, w]} />
      </mesh>
    )
  }
  const n = Math.max(1, Math.floor(len / (dash * 2)))
  const step = len / n
  return (
    <group position={[a[0], y, a[1]]} rotation-y={rot}>
      {Array.from({ length: n }, (_, i) => (
        <mesh key={i} material={mat} position-x={step * i + step / 4}>
          <boxGeometry args={[step / 2, 0.01, w]} />
        </mesh>
      ))}
    </group>
  )
}

const area = (poly: P2[]) => Math.abs(poly.reduce((s, p, i) => s + p[0] * poly[(i + 1) % poly.length][1] - poly[(i + 1) % poly.length][0] * p[1], 0)) / 2
const centroid = (poly: P2[]): P2 => [poly.reduce((s, p) => s + p[0], 0) / poly.length, poly.reduce((s, p) => s + p[1], 0) / poly.length]
const fmt = (n: number) => n.toLocaleString('pt-BR', { maximumFractionDigits: 1 })
const KIND: Record<SiteEdge['kind'], string> = { frente: 'Frente', fundos: 'Fundos', lateral: 'Lateral' }

/**
 * Terreno em escala real: contorno de cada lote como na planta (ou das divisas informadas), divisas
 * internas tracejadas, faixa edificável dos recuos e cotas reais em cada lado. A casa fica na origem;
 * o terreno é deslocado para que ela caia onde a implantação a posicionou.
 */
export function Lot({ lay, units, color, dims, title, gated }: {
  lay: ChaletLayout
  units: { label: string }[]
  color: string
  /** 'resumo': etiqueta única na calçada; 'planta': cotas de cada divisa, recuos e área de cada lote */
  dims: 'off' | 'resumo' | 'planta'
  title: [string, string]
  gated: boolean
}) {
  const line = useMemo(() => new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.55, depthWrite: false }), [])
  const thin = useMemo(() => new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.3, depthWrite: false }), [])
  const guideM = useMemo(() => new THREE.MeshBasicMaterial({ color: '#E8C07A', transparent: true, opacity: 0.85, depthWrite: false }), [])
  const walk = useMemo(() => new THREE.MeshStandardMaterial({ color: gated ? '#6F6A62' : '#8E8A82', roughness: 0.95 }), [gated])
  useEffect(() => () => [line, thin, guideM, walk].forEach((m) => m.dispose()), [line, thin, guideM, walk])

  const { site, implant } = lay
  const [ax, az] = implant.at
  const shapes = useMemo(
    () =>
      site.parts.map((poly) => {
        // ShapeGeometry desenha em (x, y); girado -90° em x, y vira -z
        const sh = new THREE.Shape(poly.map(([x, z]) => new THREE.Vector2(x, -z)))
        return new THREE.ShapeGeometry(sh)
      }),
    [site.parts],
  )
  useEffect(() => () => shapes.forEach((g) => g.dispose()), [shapes])

  // calçada: faixa de 2,4 m do lado de fora de cada frente, estendida pela rua
  const walks = site.edges.filter((e) => e.kind === 'frente')
  const plan = dims === 'planta'
  const showGuide = plan && implant.guide
  // na planta a câmera se afasta com o tamanho do terreno: etiquetas e traços crescem junto para seguir legíveis
  // escala pelo que a câmera enquadra (terreno e casa): o texto da cota fica com ~4% da maior medida,
  // legível no celular; traços engrossam na mesma proporção
  const span = Math.max(site.w, site.d, lay.body.x1 - lay.body.x0, lay.body.z1 - lay.body.z0)
  const k = plan ? Math.min(40, Math.max(3, span / 5)) : 1
  const kw = plan ? Math.max(1.5, span / 14) : 1
  const mainFront = walks.length ? walks.reduce((a, b) => (a.len >= b.len ? a : b)) : null

  return (
    <group position={[-ax, 0, -az]}>
      {shapes.map((g, i) => (
        <mesh key={i} geometry={g} rotation-x={-Math.PI / 2} position-y={0.002} receiveShadow>
          {/* na planta o lote clareia para destacar do entorno */}
          <meshStandardMaterial color={plan ? new THREE.Color(color).lerp(new THREE.Color('#ffffff'), 0.22) : color} roughness={1} />
        </mesh>
      ))}
      {walks.map((e, i) => {
        const dx = (e.b[0] - e.a[0]) / (e.len || 1)
        const dz = (e.b[1] - e.a[1]) / (e.len || 1)
        // normal externa de aresta anti-horária: (dz, -dx)
        const o: P2 = [dz * 1.25, -dx * 1.25]
        const ext = 14
        return <Strip key={i} a={[e.a[0] - dx * ext + o[0], e.a[1] - dz * ext + o[1]]} b={[e.b[0] + dx * ext + o[0], e.b[1] + dz * ext + o[1]]} w={2.4} y={0.004} mat={walk} />
      })}
      {/* divisas internas (lotes somados) */}
      {site.parts.length > 1 && site.parts.flatMap((poly, pi) => poly.map((p, i) => <Strip key={`${pi}-${i}`} a={p} b={poly[(i + 1) % poly.length]} w={0.06 * kw} y={0.02} mat={thin} dash={0.5 * kw} />))}
      {/* contorno do terreno */}
      {site.hull.map((p, i) => <Strip key={i} a={p} b={site.hull[(i + 1) % site.hull.length]} w={0.1 * kw} y={0.025} mat={line} />)}
      {/* faixa edificável com os recuos de estudo */}
      {showGuide && implant.guide!.map((p, i) => <Strip key={i} a={p} b={implant.guide![(i + 1) % implant.guide!.length]} w={0.08 * kw} y={0.03} mat={guideM} dash={0.4 * kw} />)}
      {/* cotas reais de cada lado */}
      {site.edges.map((e, i) => {
        if (e.len < 2) return null
        const ux = (e.b[0] - e.a[0]) / e.len
        const uz = (e.b[1] - e.a[1]) / e.len
        // fora do lote, pela normal externa (a frente passa da calçada)
        const off = e.kind === 'frente' ? 2.4 + 0.5 * k : 0.6 * k
        const m: P2 = [(e.a[0] + e.b[0]) / 2 + uz * off, (e.a[1] + e.b[1]) / 2 - ux * off]
        return <Label key={`c${i}`} title={`${fmt(e.len)} m`} sub={KIND[e.kind]} visible={plan} height={0.9 * k} position={[m[0], 0.5, m[1]]} />
      })}
      {site.parts.length > 1 && site.parts.map((poly, i) => {
        // perto dos fundos de cada lote, onde a casa raramente chega: não cobre o telhado
        const c: P2 = [centroid(poly)[0], Math.min(...poly.map((p) => p[1])) + 0.18 * k]
        const name = units[i]?.label ?? `Lote ${i + 1}`
        return <Label key={`l${i}`} title={name} sub={`${fmt(Math.round(area(poly)))} m²${site.exact ? '' : ' (lote-padrão)'}`} visible={plan} height={0.75 * k} position={[c[0], 0.4, c[1]]} />
      })}
      {/* vista da casa: uma etiqueta só, na calçada, sem cobrir a fachada */}
      {mainFront && (
        <Label
          title={title[0]}
          sub={title[1]}
          visible={dims === 'resumo'}
          height={0.95}
          position={[(mainFront.a[0] + mainFront.b[0]) / 2 + ((mainFront.b[1] - mainFront.a[1]) / (mainFront.len || 1)) * 1.25, 0.5, (mainFront.a[1] + mainFront.b[1]) / 2 - ((mainFront.b[0] - mainFront.a[0]) / (mainFront.len || 1)) * 1.25]}
        />
      )}
    </group>
  )
}
