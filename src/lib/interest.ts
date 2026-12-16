import { useSyncExternalStore } from 'react'

/**
 * Interesse comercial capturado no mapa de lotes e anexado ao formulário de contato.
 * Store mínima, no mesmo padrão do configurador.
 */
export interface Interest {
  development: string
  developmentName: string
  typology?: string
  lots?: string[]
  label: string
}

let state: Interest | null = null
const listeners = new Set<() => void>()

export const interestStore = {
  get: () => state,
  set(next: Interest | null) {
    state = next
    listeners.forEach((l) => l())
  },
  subscribe(l: () => void) {
    listeners.add(l)
    return () => listeners.delete(l)
  },
}

export const useInterest = () => useSyncExternalStore(interestStore.subscribe, interestStore.get, interestStore.get)
