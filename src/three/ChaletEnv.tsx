import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { Environment } from '@react-three/drei'
import { Label } from './ChaletModel'
import { asphaltMaterial, concreteMaterial, grassMaterial, worldBox } from './chaletMaterials'
import type { MoodCfg } from './chaletMoods'
import type { ChaletLayout } from '../lib/chaletLayout'
import type { SiteEdge } from '../lib/siteGeo'

const NOISE = /* glsl */ `
  float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
  float fbm(vec2 p) { float a = .5, s = 0.; for (int i = 0; i < OCT; i++) { s += a * vn(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p; a *= .5; } return s; }
`

/**
 * Céu em faixa dinâmica alta: atmosfera, brilho do sol e nuvens calculados por pixel. Nada é baixado,
 * fica nítido em qualquer zoom e o sol do céu é o mesmo que projeta as sombras.
 * Desenhado depois dos opacos: só custa nos pixels em que o céu aparece.
 */
export function SkyDome({ mood, octaves = 5, disc = true }: { mood: MoodCfg; octaves?: number; disc?: boolean }) {
  const mat = useMemo(() => {
    const k = mood.sky
    const c = (x: string) => ({ value: new THREE.Color(x) })
    return new THREE.ShaderMaterial({
      name: 'sky',
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      defines: { OCT: octaves },
      uniforms: {
        zenith: c(k.zenith), horizon: c(k.horizon), glow: c(k.glow), lit: c(k.cloudLit), shade: c(k.cloudShade),
        sun: { value: new THREE.Vector3(...mood.sun.pos).normalize() },
        glowK: { value: k.glowK }, gain: { value: k.gain }, disc: { value: disc ? k.disc : 0 }, cover: { value: k.cover }, fall: { value: k.fall },
      },
      vertexShader: 'varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.); gl_Position = p.xyww; }',
      fragmentShader: /* glsl */ `
        varying vec3 vD;
        uniform vec3 zenith, horizon, glow, lit, shade, sun;
        uniform float glowK, gain, disc, cover, fall;
        ${NOISE}
        void main() {
          vec3 d = normalize(vD);
          float h = max(d.y, 0.);
          float m = max(dot(d, sun), 0.);
          vec3 c = mix(horizon, zenith, pow(smoothstep(0., .7, h), fall));
          // dispersão: mais clara e quente do lado do sol, sobretudo perto do horizonte
          float side = pow(.5 + .5 * dot(normalize(d.xz + 1e-4), normalize(sun.xz + 1e-4)), 3.);
          c = mix(c, glow, .38 * glowK * side * pow(1. - h, 7.));
          c += glow * glowK * (.16 * pow(m, 6.) + .45 * pow(m, 48.) + 1.6 * pow(m, 700.));
          float a = 0.;
          if (d.y > .015) {
            vec2 p = d.xz / (d.y + .16) * 1.15 + 7.3;
            float n = fbm(p + .6 * vn(p * .7));
            a = smoothstep(1. - cover - .06, 1. - cover + .3, n);
            // luz lateral: densidade em direção ao sol escurece a base da nuvem
            float n2 = fbm(p + normalize(sun.xz) * .22);
            float l = clamp(.55 + 1.9 * (n - n2), 0., 1.);
            vec3 cl = mix(shade, lit, l) * (1. + .9 * pow(m, 5.) * glowK);
            a *= smoothstep(.02, .15, d.y) * .9;
            c = mix(c, cl, a);
          }
          c *= gain;
          c += glow * disc * smoothstep(.99988, .99995, m) * (1. - .85 * a);
          gl_FragColor = vec4(c, 1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `,
    })
  }, [mood, octaves, disc])
  useEffect(() => () => mat.dispose(), [mat])
  return (
    <mesh material={mat} renderOrder={5} frustumCulled={false} name="ceu">
      <sphereGeometry args={[400, 32, 16]} />
    </mesh>
  )
}

/** serras em três planos, em volta de toda a cena, clareando com a distância (perspectiva aérea do Agreste) */
export function Mountains({ mood }: { mood: MoodCfg }) {
  const ridges = useMemo(() => {
    const noise = (a: number, f: number, s: number) =>
      Math.sin(a * f + s) * 0.5 + Math.sin(a * f * 2.3 + s * 2.1) * 0.28 + Math.sin(a * f * 5.1 + s * 3.7) * 0.13 + Math.sin(a * f * 11.7 + s * 1.3) * 0.06 + Math.sin(a * f * 27.3 + s) * 0.025
    const base = new THREE.Color(mood.mountains)
    const mist = new THREE.Color(mood.horizon)
    const haze = new THREE.Color(mood.sky.horizon).multiplyScalar(mood.sky.gain * 0.92)
    return [
      { r: 300, h: 40, f: 5, s: 1.2, k: 0.66, foot: 0.45, tree: 0 },
      { r: 255, h: 26, f: 7, s: 4.4, k: 0.42, foot: 0.3, tree: 0.5 },
      { r: 215, h: 13, f: 9, s: 2.6, k: 0.2, foot: 0.3, tree: 1 },
      // orla de mata no fim do gramado
      { r: 165, h: 6.5, f: 11, s: 0.7, k: 0.06, foot: 0.8, tree: 2.2 },
    ].map((l, i) => {
      const n = 1100
      const pos: number[] = []
      const col: number[] = []
      const idx: number[] = []
      for (let j = 0; j <= n; j++) {
        const a = (j / n) * Math.PI * 2
        const crown = Math.abs(Math.sin(a * 173 + l.s)) * 0.6 + Math.abs(Math.sin(a * 311)) * 0.4 + Math.abs(Math.sin(a * 67)) * 0.5
        const top = Math.max(1.5, l.h * (0.62 + 0.62 * noise(a, l.f, l.s))) + l.tree * crown
        const c = base.clone().lerp(haze, l.k)
        // bruma proporcional à altura (linear em y, igual em todas as colunas: sem listras)
        const at = (y: number) => mist.clone().lerp(c, l.foot + ((1 - l.foot) * y) / (l.h * 1.35 + l.tree * 1.5))
        const crest = at(top)
        const foot = at(-4)
        pos.push(Math.sin(a) * l.r, -4, Math.cos(a) * l.r, Math.sin(a) * l.r, top, Math.cos(a) * l.r)
        col.push(foot.r, foot.g, foot.b, crest.r, crest.g, crest.b)
        if (j < n) idx.push(j * 2, j * 2 + 1, j * 2 + 2, j * 2 + 1, j * 2 + 3, j * 2 + 2)
      }
      const g = new THREE.BufferGeometry()
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
      g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
      g.setIndex(idx)
      return { g, order: i }
    })
  }, [mood])
  useEffect(() => () => ridges.forEach((r) => r.g.dispose()), [ridges])
  return (
    <group name="serras">
      {ridges.map((r) => (
        <mesh key={r.order} geometry={r.g} frustumCulled={false}>
          <meshBasicMaterial vertexColors side={THREE.DoubleSide} fog={false} />
        </mesh>
      ))}
    </group>
  )
}

/** luz ambiente e reflexos difusos vindos do próprio céu, das serras e do chão; refeitos a cada troca de luz */
export function SkyLight({ mood, moodId, size }: { mood: MoodCfg; moodId: string; size: number }) {
  const ground = useMemo(() => new THREE.Color(mood.ground).multiplyScalar(Math.min(1.1, 0.25 + mood.sun.intensity * 0.18)), [mood])
  return (
    <Environment key={`${moodId}-${size}`} resolution={size} frames={1} environmentIntensity={mood.ambient}>
      {/* sem o disco do sol: a luz direta já é a do directionalLight */}
      <SkyDome mood={mood} octaves={4} disc={false} />
      <Mountains mood={mood} />
      <mesh rotation-x={-Math.PI / 2} position-y={-1.6}>
        <circleGeometry args={[300, 32]} />
        <meshBasicMaterial color={ground} />
      </mesh>
    </Environment>
  )
}

/** gramado até as serras */
export function Ground({ color }: { color: string }) {
  const mat = useMemo(() => grassMaterial(color), [color])
  useEffect(() => () => mat.dispose(), [mat])
  const geo = useMemo(() => {
    const g = new THREE.CircleGeometry(320, 64)
    const p = g.attributes.position
    const uv = g.attributes.uv as THREE.BufferAttribute
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i), p.getY(i))
    return g
  }, [])
  useEffect(() => () => geo.dispose(), [geo])
  return <mesh geometry={geo} material={mat} rotation-x={-Math.PI / 2} position-y={-0.01} receiveShadow name="gramado" />
}

type P2 = [number, number]

/** textura em metros: calçada e rua não esticam com o comprimento */
function Slab({ len, w, mat, position, rot }: { len: number; w: number; mat: THREE.Material; position: [number, number, number]; rot: number }) {
  const geo = useMemo(() => worldBox(len, 0.01, w), [len, w])
  useEffect(() => () => geo.dispose(), [geo])
  return <mesh geometry={geo} material={mat} position={position} rotation-y={rot} receiveShadow />
}

/** faixa plana no chão entre dois pontos (x, z): divisas e guias com espessura constante */
function Strip({ a, b, w, y, mat, dash }: { a: P2; b: P2; w: number; y: number; mat: THREE.Material; dash?: number }) {
  const dx = b[0] - a[0]
  const dz = b[1] - a[1]
  const len = Math.hypot(dx, dz)
  const rot = -Math.atan2(dz, dx)
  if (len < 0.05) return null
  if (!dash) return <Slab len={len} w={w} mat={mat} position={[(a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2]} rot={rot} />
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
  const walk = useMemo(() => concreteMaterial(gated ? '#77726A' : '#8E8A82'), [gated])
  const road = useMemo(() => asphaltMaterial(), [])
  const kerb = useMemo(() => new THREE.MeshStandardMaterial({ color: '#A9A59C', roughness: 0.9 }), [])
  useEffect(() => () => [line, thin, guideM, walk, road, kerb].forEach((m) => m.dispose()), [line, thin, guideM, walk, road, kerb])

  const plan = dims === 'planta'
  const lawn = useMemo(() => grassMaterial(plan ? `#${new THREE.Color(color).lerp(new THREE.Color('#ffffff'), 0.22).getHexString()}` : color), [color, plan])
  useEffect(() => () => lawn.dispose(), [lawn])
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
          <primitive object={lawn} attach="material" />
        </mesh>
      ))}
      {walks.map((e, i) => {
        const dx = (e.b[0] - e.a[0]) / (e.len || 1)
        const dz = (e.b[1] - e.a[1]) / (e.len || 1)
        // normal externa de aresta anti-horária: (dz, -dx)
        const ext = 150
        const strip = (off: number, w: number, y: number, mat: THREE.Material, key: string) => (
          <Strip key={key} a={[e.a[0] - dx * ext + dz * off, e.a[1] - dz * ext - dx * off]} b={[e.b[0] + dx * ext + dz * off, e.b[1] + dz * ext - dx * off]} w={w} y={y} mat={mat} />
        )
        // calçada, meio-fio e rua
        return (
          <group key={i}>
            {strip(1.25, 2.4, 0.004, walk, 'calcada')}
            {strip(2.55, 0.16, 0.03, kerb, 'guia')}
            {strip(6.2, 7.1, -0.002, road, 'rua')}
          </group>
        )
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
