/**
 * Perfil gráfico inicial compartilhado pelos palcos 3D (Stage e ChaletScene).
 */
export type Quality = 'high' | 'low' | 'software'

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

/** Software começa no perfil mínimo; toque, no econômico; o PerformanceMonitor rebaixa as demais se preciso. */
export const initialQuality = (): Quality => {
  if (typeof window === 'undefined') return 'high'
  if (isSoftwareGL()) return 'software'
  return window.matchMedia('(pointer: coarse)').matches ? 'low' : 'high'
}

/**
 * Resolução do canvas quando o WebGL roda na CPU: cada pixel custa tempo do processador que a página
 * também usa. Metade da resolução reduz ~4× o custo por quadro e mantém a interface respondendo ao toque
 * enquanto a cena se acomoda; com GPU a resolução volta à densidade normal da tela.
 */
export const SOFTWARE_DPR = 0.5
