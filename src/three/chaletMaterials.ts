import * as THREE from 'three'

/**
 * Texturas procedurais (canvas) — nada é baixado da rede.
 * Todas as geometrias usam UV em METROS (ver worldBox), então 1 repetição = 1 m.
 */

function rng(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647
    return (seed - 1) / 2147483646
  }
}

function shade(hex: string, k: number) {
  const c = new THREE.Color(hex)
  c.offsetHSL(0, 0, k)
  return `#${c.getHexString()}`
}

function finish(canvas: HTMLCanvasElement) {
  const t = new THREE.CanvasTexture(canvas)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  return t
}

/* ------------------------------------------------------------------ */
/* Relevo: normal e rugosidade derivados de um mapa de altura          */
/* ------------------------------------------------------------------ */

/** lado da textura em metros: 2 m por repetição esconde o padrão que se repetia a cada metro */
const SPAN = 2
const PX = 512

export interface Relief { normalMap: THREE.Texture; roughnessMap: THREE.Texture }
const reliefs = new Map<string, Relief>()

/**
 * Relevos não dependem da cor escolhida: são calculados uma vez por desenho e ficam na memória
 * (trocar a madeira não refaz nada). Por isso nunca são descartados com o material.
 */
function relief(key: string, strength: number, rough: [number, number], draw: (g: CanvasRenderingContext2D) => void): Relief {
  const hit = reliefs.get(key)
  if (hit) return hit
  const c = document.createElement('canvas')
  c.width = c.height = PX
  const g = c.getContext('2d', { willReadFrequently: true })!
  draw(g)
  const src = g.getImageData(0, 0, PX, PX).data
  const at = (x: number, y: number) => src[(((y + PX) % PX) * PX + ((x + PX) % PX)) * 4] / 255
  const n = g.createImageData(PX, PX)
  const ro = g.createImageData(PX, PX)
  for (let y = 0; y < PX; y++) {
    for (let x = 0; x < PX; x++) {
      const dx = (at(x - 1, y) - at(x + 1, y)) * strength
      const dy = (at(x, y + 1) - at(x, y - 1)) * strength
      const k = 1 / Math.hypot(dx, dy, 1)
      const i = (y * PX + x) * 4
      n.data[i] = (dx * k * 0.5 + 0.5) * 255
      n.data[i + 1] = (dy * k * 0.5 + 0.5) * 255
      n.data[i + 2] = (k * 0.5 + 0.5) * 255
      n.data[i + 3] = 255
      // partes altas mais polidas, juntas foscas (canal verde)
      const v = (rough[0] + (rough[1] - rough[0]) * at(x, y)) * 255
      ro.data[i] = ro.data[i + 1] = ro.data[i + 2] = v
      ro.data[i + 3] = 255
    }
  }
  const make = (d: ImageData) => {
    const o = document.createElement('canvas')
    o.width = o.height = PX
    o.getContext('2d')!.putImageData(d, 0, 0)
    const t = finish(o)
    t.colorSpace = THREE.NoColorSpace
    t.repeat.setScalar(1 / SPAN)
    return t
  }
  const out = { normalMap: make(n), roughnessMap: make(ro) }
  reliefs.set(key, out)
  return out
}

/** pinta a mesma junta/régua no mapa de cor e no de altura: as duas camadas sempre coincidem */
function planksLayout(planks: number, seed: number) {
  const r = rng(seed)
  const n = planks * SPAN
  const step = PX / n
  return Array.from({ length: n }, (_, i) => ({
    o: i * step, step, tone: (r() - 0.5) * 0.13,
    // emenda de topo entre réguas, em alturas diferentes
    joint: r() * PX,
    veins: Array.from({ length: 9 }, () => ({ o: 2 + r() * (step - 4), w: 0.5 + r() * 1.3, a: r() * 5 - 2.5, b: r() * 5 - 2.5 })),
    knot: r() > 0.72 ? { o: step * (0.3 + r() * 0.4), y: r() * PX, s: 2 + r() * 3 } : null,
  }))
}

function drawPlanks(g: CanvasRenderingContext2D, planks: number, vertical: boolean, seed: number, fill: (tone: number) => string, vein: string, gap: string, alpha: number) {
  g.save()
  if (!vertical) {
    g.translate(0, PX)
    g.rotate(-Math.PI / 2)
  }
  for (const p of planksLayout(planks, seed)) {
    g.fillStyle = fill(p.tone)
    g.fillRect(p.o, 0, p.step + 0.5, PX)
    g.strokeStyle = vein
    g.globalAlpha = alpha
    for (const v of p.veins) {
      g.lineWidth = v.w
      g.beginPath()
      g.moveTo(p.o + v.o, 0)
      g.bezierCurveTo(p.o + v.o + v.a, PX * 0.3, p.o + v.o + v.b, PX * 0.65, p.o + v.o, PX)
      g.stroke()
    }
    if (p.knot) {
      g.beginPath()
      g.ellipse(p.o + p.knot.o, p.knot.y, p.knot.s * 0.7, p.knot.s * 1.5, 0, 0, Math.PI * 2)
      g.lineWidth = 1.4
      g.stroke()
    }
    g.globalAlpha = 1
    g.fillStyle = gap
    g.fillRect(p.o, 0, 2.6, PX)
    g.fillRect(p.o, p.joint, p.step, 1.8)
  }
  g.restore()
}

function paint(draw: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas')
  c.width = c.height = PX
  draw(c.getContext('2d')!)
  const t = finish(c)
  t.repeat.setScalar(1 / SPAN)
  return t
}

/** ripado de madeira: `planks` réguas por metro; vertical = réguas em pé */
export function woodTexture(base: string, grain: string, planks = 7, vertical = true, seed = 7) {
  return paint((g) => drawPlanks(g, planks, vertical, seed, (t) => shade(base, t), grain, 'rgba(12,8,5,0.8)', 0.3))
}
export const woodRelief = (planks = 7, vertical = true, seed = 7) =>
  relief(`wood-${planks}-${vertical}-${seed}`, 2.4, [1, 0.72], (g) =>
    drawPlanks(g, planks, vertical, seed, (t) => `hsl(0 0% ${78 + t * 60}%)`, '#8a8a8a', '#101010', 0.5))

function drawSeams(g: CanvasRenderingContext2D, seams: number, flat: string, top: string, side: string) {
  g.fillStyle = flat
  g.fillRect(0, 0, PX, PX)
  const n = seams * SPAN
  for (let i = 0; i < n; i++) {
    const y = (i * PX) / n
    g.fillStyle = side
    g.fillRect(0, y, PX, 11)
    g.fillStyle = top
    g.fillRect(0, y + 3, PX, 5)
  }
}

/** telha stand-seam: nervuras a cada 50 cm (linhas horizontais no espaço UV) */
export const seamTexture = (base: string, seams = 2) => paint((g) => drawSeams(g, seams, base, shade(base, 0.07), shade(base, -0.05)))
export const seamRelief = (seams = 2) => relief(`seam-${seams}`, 3.2, [0.95, 0.8], (g) => drawSeams(g, seams, '#555', '#fff', '#999'))

function drawStones(g: CanvasRenderingContext2D, seed: number, mortar: string, fill: (k: number) => string, grit: number) {
  const r = rng(seed)
  g.fillStyle = mortar
  g.fillRect(0, 0, PX, PX)
  // fiadas irregulares que fecham nas bordas da textura
  const rows: number[] = []
  let sum = 0
  while (sum < PX) {
    const h = Math.min(PX - sum, 30 + r() * 34)
    rows.push(PX - sum - h < 24 ? PX - sum : h)
    sum += rows[rows.length - 1]
  }
  let y = 0
  for (const h of rows) {
    const off = r() * 60
    let x = 0
    while (x < PX) {
      let w = 44 + r() * 74
      if (PX - x - w < 40) w = PX - x
      const k = r() - 0.5
      for (const wrap of [0, -PX]) {
        g.fillStyle = fill(k)
        g.beginPath()
        g.roundRect(x + off + wrap + 2.5, y + 2.5, w - 5, h - 5, [7 + r() * 5, 6, 8 + r() * 5, 6])
        g.fill()
      }
      x += w
    }
    y += h
  }
  for (let i = 0; i < 5200; i++) {
    const v = r()
    g.fillStyle = v > 0.5 ? `rgba(255,255,255,${grit * r()})` : `rgba(0,0,0,${grit * r()})`
    const s = 1 + r() * 3
    g.fillRect(r() * PX, r() * PX, s, s)
  }
}

/** pedra em placas assentadas em fiadas irregulares */
export const stoneTexture = (base: string, dark: string, seed = 3) => paint((g) => drawStones(g, seed, dark, (k) => shade(base, k * 0.2), 0.16))
export const stoneRelief = (seed = 3) => relief(`stone-${seed}`, 3.4, [1, 0.82], (g) => drawStones(g, seed, '#0c0c0c', (k) => `hsl(0 0% ${70 + k * 34}%)`, 0.3))

export function brushedTexture(base: string) {
  const c = document.createElement('canvas')
  c.width = c.height = 64
  const g = c.getContext('2d')!
  g.fillStyle = base
  g.fillRect(0, 0, 64, 64)
  const r = rng(11)
  for (let i = 0; i < 64; i++) {
    g.fillStyle = `rgba(255,255,255,${r() * 0.05})`
    g.fillRect(0, i, 64, 1)
  }
  return finish(c)
}

/* ------------------------------------------------------------------ */
/* Chão: gramado e asfalto                                            */
/* ------------------------------------------------------------------ */

const shared = new Map<string, THREE.Texture>()
function once(key: string, make: () => THREE.Texture) {
  let t = shared.get(key)
  if (!t) shared.set(key, (t = make()))
  return t
}

/** folhas de grama em tons de cinza: a cor vem do material, a textura só modula */
const grassMap = () =>
  once('grass', () => {
    const c = document.createElement('canvas')
    c.width = c.height = PX
    const g = c.getContext('2d')!
    const r = rng(21)
    g.fillStyle = '#b4b4b4'
    g.fillRect(0, 0, PX, PX)
    for (let i = 0; i < 9000; i++) {
      const x = r() * PX
      const y = r() * PX
      const v = 110 + r() * 145
      g.strokeStyle = `rgba(${v},${v},${v * 0.92},0.55)`
      g.lineWidth = 0.8 + r()
      for (const [ox, oy] of [[0, 0], [x > PX - 12 ? -PX : 0, y > PX - 12 ? -PX : 0]]) {
        g.beginPath()
        g.moveTo(x + ox, y + oy)
        g.lineTo(x + ox + r() * 9 - 4.5, y + oy + 4 + r() * 8)
        g.stroke()
      }
    }
    const t = finish(c)
    t.repeat.setScalar(1 / 1.6)
    return t
  })

/** variação em larga escala pela posição no mundo: quebra a repetição do gramado visto de cima */
function macroVary(m: THREE.MeshStandardMaterial, k: number) {
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vMacro;').replace('#include <project_vertex>', '#include <project_vertex>\nvMacro = (modelMatrix * vec4(transformed, 1.)).xyz;')
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vMacro;
        float mh(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
        float mn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mh(i), mh(i + vec2(1, 0)), f.x), mix(mh(i + vec2(0, 1)), mh(i + vec2(1, 1)), f.x), f.y); }`)
      .replace('#include <map_fragment>', `#include <map_fragment>
        float mv = mn(vMacro.xz * .13) * .5 + mn(vMacro.xz * .47 + 9.) * .3 + mn(vMacro.xz * 1.9) * .2;
        diffuseColor.rgb *= 1. + ${k.toFixed(2)} * (mv - .5);
        diffuseColor.r *= 1. + ${(k * 0.35).toFixed(2)} * (mn(vMacro.xz * .21 + 31.) - .5);`)
  }
  m.customProgramCacheKey = () => `macro-${k}`
  return m
}

export const grassMaterial = (color: string) =>
  macroVary(new THREE.MeshStandardMaterial({ name: 'grass', color: new THREE.Color(color).multiplyScalar(2.3), map: grassMap(), roughness: 1, envMapIntensity: 0.9 }), 0.75)

const asphaltMap = () =>
  once('asphalt', () =>
    paint((g) => {
      const r = rng(5)
      g.fillStyle = '#8c8c8c'
      g.fillRect(0, 0, PX, PX)
      for (let i = 0; i < 16000; i++) {
        const v = 70 + r() * 150
        g.fillStyle = `rgba(${v},${v},${v},0.5)`
        g.fillRect(r() * PX, r() * PX, 1 + r() * 1.6, 1 + r() * 1.6)
      }
    }))
/** piso intertravado da calçada, em placas de 1 m */
const pavingMap = () =>
  once('paving', () =>
    paint((g) => {
      const r = rng(17)
      const n = 2 * SPAN
      const k = PX / n
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        const v = 196 + r() * 34
        g.fillStyle = `rgb(${v},${v},${v})`
        g.fillRect(x * k, y * k, k, k)
      }
      for (let i = 0; i < 9000; i++) {
        const v = 130 + r() * 125
        g.fillStyle = `rgba(${v},${v},${v},.35)`
        g.fillRect(r() * PX, r() * PX, 2, 2)
      }
      g.fillStyle = 'rgba(50,50,50,.55)'
      for (let i = 0; i < n; i++) {
        g.fillRect(i * k, 0, 2.5, PX)
        g.fillRect(0, i * k, PX, 2.5)
      }
    }))
export const concreteMaterial = (color: string) => macroVary(new THREE.MeshStandardMaterial({ name: 'paving', color, map: pavingMap(), roughness: 0.92 }), 0.25)

export const asphaltMaterial = () => macroVary(new THREE.MeshStandardMaterial({ name: 'asphalt', color: '#4B4C4E', map: asphaltMap(), roughness: 0.94 }), 0.3)

/* ------------------------------------------------------------------ */
/* Folhagem: recortes com transparência                               */
/* ------------------------------------------------------------------ */

function leafCanvas(draw: (g: CanvasRenderingContext2D, r: () => number) => void, seed: number) {
  const c = document.createElement('canvas')
  c.width = c.height = 256
  draw(c.getContext('2d')!, rng(seed))
  const t = finish(c)
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping
  return t
}

/** tufo de folhas largas (árvores, arbustos); `petals` pinta as flores entre as folhas */
export const leafTexture = (petals?: string) =>
  once(`leaf-${petals ?? ''}`, () =>
    leafCanvas((g, r) => {
      for (let i = 0; i < 90; i++) {
        const a = r() * Math.PI * 2
        const d = Math.sqrt(r()) * 104
        g.save()
        g.translate(128 + Math.cos(a) * d, 128 + Math.sin(a) * d)
        g.rotate(r() * Math.PI * 2)
        const v = 120 + (i / 90) * 110 + r() * 25
        g.fillStyle = `rgb(${v * 0.95},${v},${v * 0.8})`
        g.beginPath()
        g.ellipse(0, 0, 6 + r() * 4, 14 + r() * 8, 0, 0, Math.PI * 2)
        g.fill()
        g.strokeStyle = 'rgba(30,40,20,.35)'
        g.beginPath()
        g.moveTo(0, -14)
        g.lineTo(0, 14)
        g.stroke()
        g.restore()
      }
      if (petals) {
        for (let i = 0; i < 9; i++) {
          const a = r() * Math.PI * 2
          const d = Math.sqrt(r()) * 90
          const [x, y] = [128 + Math.cos(a) * d, 128 + Math.sin(a) * d]
          for (let k = 0; k < 16; k++) {
            g.fillStyle = shade(petals, r() * 0.24 - 0.08)
            g.beginPath()
            g.arc(x + r() * 30 - 15, y + r() * 30 - 15, 6, 0, Math.PI * 2)
            g.fill()
          }
        }
      }
    }, 33))

/** ramo de pinheiro: agulhas dos dois lados de um galho (base em v = 0) */
export const needleTexture = () =>
  once('needle', () =>
    leafCanvas((g, r) => {
      g.lineCap = 'round'
      g.strokeStyle = 'rgb(120,92,66)'
      g.lineWidth = 5
      g.beginPath()
      g.moveTo(128, 256)
      g.lineTo(128, 16)
      g.stroke()
      for (let y = 250; y > 8; y -= 3) {
        const w = 18 + 96 * Math.sin(Math.PI * Math.min(1, (y + 30) / 300) ** 0.9)
        for (const s of [-1, 1]) {
          const v = 120 + r() * 110
          g.strokeStyle = `rgb(${v * 0.88},${v},${v * 0.86})`
          g.lineWidth = 3
          g.beginPath()
          g.moveTo(128, y)
          g.quadraticCurveTo(128 + s * w * 0.6, y - 12 - r() * 8, 128 + s * w * (0.8 + r() * 0.25), y - 26 - r() * 16)
          g.stroke()
        }
      }
    }, 8))

/** folha de palmeira: nervura central e folíolos (base em v = 0) */
export const frondTexture = () =>
  once('frond', () =>
    leafCanvas((g, r) => {
      for (let y = 244; y > 10; y -= 5) {
        const w = 112 * Math.sin(Math.PI * (0.12 + 0.82 * (y / 256))) ** 0.7
        for (const s of [-1, 1]) {
          const v = 125 + r() * 100
          g.fillStyle = `rgb(${v * 0.92},${v},${v * 0.72})`
          g.beginPath()
          g.moveTo(128, y + 3)
          g.quadraticCurveTo(128 + s * w * 0.5, y - 12, 128 + s * w, y - 30 - r() * 10)
          g.quadraticCurveTo(128 + s * w * 0.45, y - 4, 128, y - 3)
          g.fill()
        }
      }
      g.strokeStyle = 'rgb(205,205,140)'
      g.lineWidth = 5
      g.beginPath()
      g.moveTo(128, 256)
      g.lineTo(128, 8)
      g.stroke()
    }, 12))

/** Caixa com UV em metros: texturas mantêm escala real em qualquer dimensão */
export function worldBox(w: number, h: number, d: number) {
  const geo = new THREE.BoxGeometry(w, h, d)
  const uv = geo.attributes.uv as THREE.BufferAttribute
  // ordem das faces: +x, -x, +y, -y, +z, -z (4 vértices cada)
  const dims: [number, number][] = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]]
  for (let f = 0; f < 6; f++) {
    for (let v = 0; v < 4; v++) {
      const i = f * 4 + v
      uv.setXY(i, uv.getX(i) * dims[f][0], uv.getY(i) * dims[f][1])
    }
  }
  uv.needsUpdate = true
  return geo
}

/** placa da identidade do projeto, desenhada em canvas */
export function brandTexture(name: string, mono: string, accent: string) {
  const c = document.createElement('canvas')
  c.width = 512
  c.height = 768
  const g = c.getContext('2d')!
  const grad = g.createLinearGradient(0, 0, 0, 768)
  grad.addColorStop(0, '#202326')
  grad.addColorStop(1, '#141618')
  g.fillStyle = grad
  g.fillRect(0, 0, 512, 768)
  g.fillStyle = accent
  g.fillRect(0, 0, 512, 10)
  g.fillRect(56, 600, 72, 4)

  g.strokeStyle = 'rgba(255,255,255,0.85)'
  g.lineWidth = 3
  g.strokeRect(156, 150, 200, 200)
  g.fillStyle = '#F2F2F0'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.font = '600 96px "Inter Tight Variable", system-ui, sans-serif'
  g.fillText(mono, 256, 256)

  g.font = '600 46px "Inter Tight Variable", system-ui, sans-serif'
  const words = name.toUpperCase()
  const fit = Math.min(46, 900 / Math.max(6, words.length))
  g.font = `600 ${fit}px "Inter Tight Variable", system-ui, sans-serif`
  if ('letterSpacing' in g) (g as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = '6px'
  g.fillText(words, 256, 450)

  g.textAlign = 'left'
  g.font = '500 20px "JetBrains Mono Variable", monospace'
  g.fillStyle = 'rgba(242,242,240,0.6)'
  g.fillText('LINHA CHALÉS', 56, 650)
  g.fillText('MODULAR SWISS', 56, 690)
  // cruz suíça
  g.fillStyle = '#B71C1C'
  g.fillRect(420, 664, 36, 36)
  g.fillStyle = '#fff'
  g.fillRect(434, 670, 8, 24)
  g.fillRect(426, 678, 24, 8)

  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  return t
}

/** etiqueta técnica em sprite (sem DOM dentro da cena) */
export function labelTexture(title: string, sub = '', align: 'left' | 'right' | 'center' = 'center') {
  const c = document.createElement('canvas')
  c.width = 1024
  c.height = sub ? 200 : 110
  const g = c.getContext('2d')!
  g.font = '500 44px "JetBrains Mono Variable", monospace'
  const tw = Math.max(g.measureText(title.toUpperCase()).width, sub ? (g.font = '400 36px "Inter Tight Variable", sans-serif', g.measureText(sub).width) : 0)
  const pad = 34
  const w = Math.min(1024, tw + pad * 2)
  const x0 = align === 'right' ? 1024 - w : align === 'left' ? 0 : (1024 - w) / 2
  g.fillStyle = 'rgba(14,16,18,0.72)'
  g.beginPath()
  g.roundRect(x0, 0, w, c.height, 26)
  g.fill()
  g.fillStyle = '#F2F2F0'
  g.font = '500 44px "JetBrains Mono Variable", monospace'
  g.textBaseline = 'middle'
  g.fillText(title.toUpperCase(), x0 + pad, sub ? 62 : 56)
  if (sub) {
    g.font = '400 36px "Inter Tight Variable", sans-serif'
    g.fillStyle = 'rgba(242,242,240,0.62)'
    g.fillText(sub, x0 + pad, 140)
  }
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return { texture: t, aspect: c.width / c.height }
}
