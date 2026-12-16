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

/** ripado de madeira: `planks` réguas por metro; vertical = réguas em pé */
export function woodTexture(base: string, grain: string, planks = 7, vertical = true, seed = 7) {
  const c = document.createElement('canvas')
  c.width = c.height = 256
  const g = c.getContext('2d')!
  const r = rng(seed)
  const step = 256 / planks
  for (let i = 0; i < planks; i++) {
    g.fillStyle = shade(base, (r() - 0.5) * 0.07)
    if (vertical) g.fillRect(i * step, 0, step, 256)
    else g.fillRect(0, i * step, 256, step)
    // veios
    g.globalAlpha = 0.18
    g.strokeStyle = grain
    for (let k = 0; k < 5; k++) {
      g.lineWidth = 0.6 + r() * 1.2
      g.beginPath()
      const o = i * step + 2 + r() * (step - 4)
      if (vertical) {
        g.moveTo(o, 0)
        g.bezierCurveTo(o + r() * 4 - 2, 80, o + r() * 4 - 2, 170, o, 256)
      } else {
        g.moveTo(0, o)
        g.bezierCurveTo(80, o + r() * 4 - 2, 170, o + r() * 4 - 2, 256, o)
      }
      g.stroke()
    }
    g.globalAlpha = 1
    // junta de sombra entre réguas
    g.fillStyle = 'rgba(0,0,0,0.55)'
    if (vertical) g.fillRect(i * step, 0, 2, 256)
    else g.fillRect(0, i * step, 256, 2)
  }
  return finish(c)
}

/** telha stand-seam: nervuras a cada 50 cm (linhas horizontais no espaço UV) */
export function seamTexture(base: string, seams = 2) {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const g = c.getContext('2d')!
  g.fillStyle = base
  g.fillRect(0, 0, 128, 128)
  const step = 128 / seams
  for (let i = 0; i < seams; i++) {
    g.fillStyle = shade(base, 0.12)
    g.fillRect(0, i * step, 128, 3)
    g.fillStyle = shade(base, -0.08)
    g.fillRect(0, i * step + 3, 128, 2)
  }
  return finish(c)
}

/** pedra em cacos / placas */
export function stoneTexture(base: string, dark: string, seed = 3) {
  const c = document.createElement('canvas')
  c.width = c.height = 256
  const g = c.getContext('2d')!
  const r = rng(seed)
  g.fillStyle = dark
  g.fillRect(0, 0, 256, 256)
  let y = 0
  while (y < 256) {
    const h = 26 + r() * 30
    let x = -r() * 40
    while (x < 256) {
      const w = 36 + r() * 54
      g.fillStyle = shade(base, (r() - 0.5) * 0.16)
      g.beginPath()
      g.roundRect(x + 2, y + 2, w - 4, h - 4, 6)
      g.fill()
      x += w
    }
    y += h
  }
  return finish(c)
}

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
