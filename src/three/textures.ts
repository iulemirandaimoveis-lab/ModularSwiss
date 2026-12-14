import * as THREE from 'three'

/**
 * Texturas procedurais (canvas) — sem download de assets.
 * São claras/neutras e recebem a cor do acabamento via `material.color`.
 * Cada textura cobre `size` metros; use `tiled()` para repetir conforme a peça.
 */

type Kind = 'stone' | 'board' | 'wood' | 'slats' | 'planks' | 'grass' | 'paving' | 'water'

const SIZE: Record<Kind, [number, number]> = {
  stone: [2.4, 2.4], // porcelanato 1,20 × 0,60
  board: [2.4, 3.0], // placa cimentícia 1,20 × 3,00 com fixações
  wood: [1.2, 2.4], // fachada ventilada em réguas horizontais
  slats: [1, 1], // ripado vertical com frestas
  planks: [2, 2], // deck / forro
  grass: [4, 4],
  paving: [2.4, 2.4],
  water: [4, 4],
}

let seed = 7
const rnd = () => {
  seed = (seed * 16807) % 2147483647
  return (seed - 1) / 2147483646
}

function noise(ctx: CanvasRenderingContext2D, w: number, h: number, amount: number, n = 2400) {
  for (let i = 0; i < n; i++) {
    const v = rnd() > 0.5 ? 255 : 0
    ctx.fillStyle = `rgba(${v},${v},${v},${amount * rnd()})`
    ctx.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1 + rnd() * 2)
  }
}

function draw(kind: Kind): HTMLCanvasElement {
  const c = document.createElement('canvas')
  const S = 512
  c.width = S
  c.height = S
  const ctx = c.getContext('2d')!

  switch (kind) {
    case 'stone': {
      // 2 colunas × 4 fiadas, juntas finas e leve variação de tom entre placas
      ctx.fillStyle = '#e6e3de'
      ctx.fillRect(0, 0, S, S)
      for (let r = 0; r < 4; r++)
        for (let col = 0; col < 2; col++) {
          const t = 222 + Math.round((rnd() - 0.5) * 22)
          ctx.fillStyle = `rgb(${t},${t - 2},${t - 5})`
          ctx.fillRect(col * 256, r * 128, 256, 128)
          // veios suaves
          for (let v = 0; v < 6; v++) {
            ctx.strokeStyle = `rgba(120,115,108,${0.05 + rnd() * 0.06})`
            ctx.lineWidth = 1 + rnd() * 2
            ctx.beginPath()
            const y = r * 128 + rnd() * 128
            ctx.moveTo(col * 256, y)
            ctx.bezierCurveTo(col * 256 + 80, y + (rnd() - 0.5) * 40, col * 256 + 170, y + (rnd() - 0.5) * 40, col * 256 + 256, y + (rnd() - 0.5) * 30)
            ctx.stroke()
          }
        }
      noise(ctx, S, S, 0.08)
      ctx.fillStyle = 'rgba(40,38,36,0.55)'
      for (let r = 0; r <= 4; r++) ctx.fillRect(0, r * 128 - 1, S, 3)
      for (let col = 0; col <= 2; col++) ctx.fillRect(col * 256 - 1, 0, 3, S)
      break
    }
    case 'board': {
      ctx.fillStyle = '#ebe8e2'
      ctx.fillRect(0, 0, S, S)
      for (let col = 0; col < 2; col++) {
        const t = 230 + Math.round((rnd() - 0.5) * 14)
        ctx.fillStyle = `rgb(${t},${t - 2},${t - 6})`
        ctx.fillRect(col * 256, 0, 256, S)
      }
      noise(ctx, S, S, 0.1, 4000)
      ctx.fillStyle = 'rgba(30,30,30,0.6)'
      for (let col = 0; col <= 2; col++) ctx.fillRect(col * 256 - 2, 0, 4, S)
      ctx.fillStyle = 'rgba(70,70,70,0.5)'
      for (let col = 0; col < 2; col++)
        for (let y = 24; y < S; y += 80)
          for (const x of [18, 128, 238]) ctx.fillRect(col * 256 + x - 2, y - 2, 4, 4)
      break
    }
    case 'wood':
    case 'planks': {
      const horizontal = true
      const n = kind === 'wood' ? 16 : 10
      const band = S / n
      for (let i = 0; i < n; i++) {
        const t = 205 + Math.round((rnd() - 0.5) * 50)
        ctx.fillStyle = `rgb(${t},${t - 18},${t - 40})`
        if (horizontal) ctx.fillRect(0, i * band, S, band)
        for (let g = 0; g < 14; g++) {
          ctx.strokeStyle = `rgba(90,55,30,${0.08 + rnd() * 0.12})`
          ctx.lineWidth = 0.6 + rnd()
          ctx.beginPath()
          const y = i * band + rnd() * band
          ctx.moveTo(0, y)
          ctx.bezierCurveTo(S * 0.3, y + (rnd() - 0.5) * 6, S * 0.6, y + (rnd() - 0.5) * 6, S, y + (rnd() - 0.5) * 4)
          ctx.stroke()
        }
        ctx.fillStyle = 'rgba(40,25,15,0.55)'
        ctx.fillRect(0, i * band, S, 2)
        if (kind === 'planks') {
          ctx.fillRect(Math.round(rnd() * S), i * band, 2, band)
        }
      }
      break
    }
    case 'slats': {
      // frestas transparentes: o ripado funciona como brise sobre o vidro (alphaTest)
      ctx.clearRect(0, 0, S, S)
      const n = 8
      const pitch = S / n
      for (let i = 0; i < n; i++) {
        const t = 210 + Math.round((rnd() - 0.5) * 40)
        ctx.fillStyle = `rgb(${t},${t - 20},${t - 45})`
        ctx.fillRect(i * pitch + 6, 0, pitch - 12, S)
        for (let g = 0; g < 8; g++) {
          ctx.strokeStyle = `rgba(90,55,30,${0.1 + rnd() * 0.15})`
          ctx.lineWidth = 0.8
          ctx.beginPath()
          const x = i * pitch + 8 + rnd() * (pitch - 16)
          ctx.moveTo(x, 0)
          ctx.lineTo(x + (rnd() - 0.5) * 4, S)
          ctx.stroke()
        }
        // sombreamento lateral dá volume à ripa
        const grad = ctx.createLinearGradient(i * pitch + 6, 0, i * pitch + pitch - 6, 0)
        grad.addColorStop(0, 'rgba(255,255,255,0.12)')
        grad.addColorStop(1, 'rgba(0,0,0,0.25)')
        ctx.fillStyle = grad
        ctx.fillRect(i * pitch + 6, 0, pitch - 12, S)
      }
      break
    }
    case 'grass': {
      ctx.fillStyle = '#6f8a4a'
      ctx.fillRect(0, 0, S, S)
      for (let i = 0; i < 9000; i++) {
        const g = 100 + rnd() * 70
        ctx.fillStyle = `rgba(${g * 0.55},${g},${g * 0.4},0.5)`
        ctx.fillRect(rnd() * S, rnd() * S, 1, 2 + rnd() * 3)
      }
      break
    }
    case 'paving': {
      ctx.fillStyle = '#d9d5ce'
      ctx.fillRect(0, 0, S, S)
      for (let r = 0; r < 4; r++)
        for (let col = 0; col < 2; col++) {
          const t = 214 + Math.round((rnd() - 0.5) * 16)
          ctx.fillStyle = `rgb(${t},${t - 3},${t - 8})`
          ctx.fillRect(col * 256 + 3, r * 128 + 3, 250, 122)
        }
      noise(ctx, S, S, 0.12, 5000)
      ctx.fillStyle = 'rgba(80,90,60,0.7)'
      for (let r = 0; r <= 4; r++) ctx.fillRect(0, r * 128 - 3, S, 6)
      for (let col = 0; col <= 2; col++) ctx.fillRect(col * 256 - 3, 0, 6, S)
      break
    }
    case 'water': {
      const g = ctx.createLinearGradient(0, 0, S, S)
      g.addColorStop(0, '#59c2d6')
      g.addColorStop(1, '#2a8fb0')
      ctx.fillStyle = g
      ctx.fillRect(0, 0, S, S)
      for (let i = 0; i < 160; i++) {
        ctx.strokeStyle = `rgba(255,255,255,${0.05 + rnd() * 0.12})`
        ctx.lineWidth = 1 + rnd() * 2
        ctx.beginPath()
        const x = rnd() * S
        const y = rnd() * S
        ctx.moveTo(x, y)
        ctx.quadraticCurveTo(x + 20, y + (rnd() - 0.5) * 20, x + 40 + rnd() * 30, y)
        ctx.stroke()
      }
      break
    }
  }
  return c
}

const cache = new Map<Kind, THREE.CanvasTexture>()

function base(kind: Kind) {
  let t = cache.get(kind)
  if (!t) {
    t = new THREE.CanvasTexture(draw(kind))
    t.colorSpace = THREE.SRGBColorSpace
    t.wrapS = t.wrapT = THREE.RepeatWrapping
    t.anisotropy = 8
    cache.set(kind, t)
  }
  return t
}

const tiledCache = new Map<string, THREE.Texture>()

/** Textura repetida para uma face de `w` × `h` metros (compartilha a mesma imagem). */
export function tiled(kind: Kind, w: number, h: number) {
  const key = `${kind}:${w.toFixed(2)}:${h.toFixed(2)}`
  let t = tiledCache.get(key)
  if (!t) {
    t = base(kind).clone()
    const [sx, sy] = SIZE[kind]
    t.repeat.set(w / sx, h / sy)
    t.needsUpdate = true
    tiledCache.set(key, t)
  }
  return t
}
