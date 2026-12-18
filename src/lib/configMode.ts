import { useSyncExternalStore } from 'react'
import { readParam, writeParams } from './urlState'

/**
 * Modo do Configurador único:
 * - `linhas`: projetos das linhas Modular Swiss (Quadrados e Chalés) no Atelier 3D;
 * - `lote`: projeto sob medida a partir de um lote real da planta (módulos, viabilidade e pré-reserva).
 * O link compartilhado e a planta na URL abrem o modo certo (?modo=lote, ?planta=…, ?chale=…).
 */
export type ConfigMode = 'linhas' | 'lote'

const initial = (): ConfigMode => {
  const m = readParam('modo')
  if (m === 'lote' || m === 'linhas') return m
  if (readParam('chale')) return 'linhas'
  // âncoras internas do configurador por lote (ex.: #palco-3d) abrem direto nesse modo
  if (typeof window !== 'undefined' && /^#(palco-3d|lot-)/.test(window.location.hash)) return 'lote'
  if (readParam('planta')) return 'lote'
  return 'linhas'
}

let mode: ConfigMode = initial()
const listeners = new Set<() => void>()

export const configModeStore = {
  get: () => mode,
  set(next: ConfigMode) {
    if (next === mode) return
    mode = next
    writeParams({ modo: next === 'linhas' ? null : next })
    listeners.forEach((l) => l())
  },
  subscribe(l: () => void) {
    listeners.add(l)
    return () => listeners.delete(l)
  },
}

export const useConfigMode = () => useSyncExternalStore(configModeStore.subscribe, configModeStore.get, configModeStore.get)
