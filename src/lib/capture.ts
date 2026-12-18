/**
 * Ponte entre o palco 3D e o resto da página: o Canvas registra como tirar uma foto da cena
 * (usada no PDF do estudo). Sem palco montado, `take()` devolve null e o PDF sai sem imagem.
 */
type Shot = { data: string; w: number; h: number }
let fn: (() => Shot | null) | null = null

export const captureStore = {
  register(f: () => Shot | null) {
    fn = f
    return () => {
      if (fn === f) fn = null
    }
  },
  take(): Shot | null {
    try {
      return fn?.() ?? null
    } catch {
      return null
    }
  },
}
