/**
 * Perfil gráfico compartilhado pelos palcos 3D (HeroStage e ChaletScene).
 * high: computador com GPU · medium: tablet e celular recente · low: aparelho modesto · software: sem GPU
 */
export type Quality = 'high' | 'medium' | 'low' | 'software'

/**
 * WebGL rasterizado na CPU (SwiftShader, llvmpipe, Microsoft Basic Render): aceleração de hardware
 * desligada, VM sem GPU ou navegador headless. Ali sombras, DPR alto e pós-processamento travam a
 * thread principal antes que o PerformanceMonitor consiga rebaixar a qualidade.
 */
let softwareGL: boolean | undefined
export function isSoftwareGL(): boolean {
  if (softwareGL !== undefined) return softwareGL
  softwareGL = false
  try {
    const gl = document.createElement('canvas').getContext('webgl')
    if (gl) {
      const ext = gl.getExtension('WEBGL_debug_renderer_info')
      const name = String(gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER))
      softwareGL = /swiftshader|llvmpipe|softpipe|software|basic render/i.test(name)
      gl.getExtension('WEBGL_lose_context')?.loseContext()
    }
  } catch {
    /* sem WebGL: o Canvas trata o erro */
  }
  return softwareGL
}

/** `?qualidade=alta|media|baixa` força o perfil (conferência visual e diagnóstico em campo) */
const FORCED: Record<string, Quality> = { alta: 'high', media: 'medium', baixa: 'low' }
export function forcedQuality(): Quality | null {
  if (typeof window === 'undefined') return null
  return FORCED[new URLSearchParams(window.location.search).get('qualidade') ?? ''] ?? null
}

/** o que o aparelho mostrou aguentar nesta visita: o próximo palco já abre no perfil certo */
let learned: Quality | null = null

export const initialQuality = (): Quality => {
  if (typeof window === 'undefined') return 'high'
  const forced = forcedQuality()
  if (forced) return forced
  if (isSoftwareGL()) return 'software'
  if (learned) return learned
  if (!window.matchMedia('(pointer: coarse)').matches) return 'high'
  const tablet = Math.min(window.screen.width, window.screen.height) >= 700
  return tablet || (navigator.hardwareConcurrency ?? 4) >= 6 ? 'medium' : 'low'
}

/** o PerformanceMonitor pede um degrau abaixo; nunca volta a subir na visita, para a imagem não oscilar */
export function stepDown(q: Quality): Quality {
  if (forcedQuality()) return q
  learned = q === 'high' ? 'medium' : q === 'medium' ? 'low' : q
  return learned
}

/**
 * Resolução do canvas quando o WebGL roda na CPU: cada pixel custa tempo do processador que a página
 * também usa. Metade da resolução reduz ~4× o custo por quadro e mantém a interface respondendo ao toque
 * enquanto a cena se acomoda; com GPU a resolução volta à densidade normal da tela.
 */
export const SOFTWARE_DPR = 0.5
export const DPR: Record<Quality, number | [number, number]> = { high: [1, 1.75], medium: [1, 1.5], low: [1, 1.25], software: SOFTWARE_DPR }
export const SHADOW_MAP: Record<Quality, number> = { high: 4096, medium: 2048, low: 1024, software: 512 }
