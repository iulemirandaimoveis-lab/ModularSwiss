import { useSyncExternalStore } from 'react'
import { FOCUS_DEVELOPMENT, PLANNED_DEVELOPMENTS, getDevelopment, type Development } from '../data/developments'
import { configStore } from './configurator'
import { readParam, writeParams } from './urlState'

/**
 * Loteamento ativo no configurador (planta, planilha e reservas). Começa no empreendimento em
 * foco ou no informado na URL (?planta=alto-bellevue) e só aceita loteamentos com planta de lotes.
 */
const initial = (): Development => {
  const fromUrl = getDevelopment(readParam('planta'))
  return fromUrl?.plan ? fromUrl : FOCUS_DEVELOPMENT.plan ? FOCUS_DEVELOPMENT : PLANNED_DEVELOPMENTS[0] ?? FOCUS_DEVELOPMENT
}

let state: Development = initial()
const listeners = new Set<() => void>()

export const activeDevelopmentStore = {
  get: () => state,
  /** troca a planta; o lote escolhido em outro loteamento deixa de valer */
  set(slug: string) {
    const next = getDevelopment(slug)
    if (!next?.plan || next.slug === state.slug) return
    state = next
    if (configStore.get().lot?.dev !== slug) configStore.set({ lot: null })
    writeParams({ planta: slug === FOCUS_DEVELOPMENT.slug ? null : slug })
    listeners.forEach((l) => l())
  },
  subscribe(l: () => void) {
    listeners.add(l)
    return () => listeners.delete(l)
  },
}

export const useActiveDevelopment = () =>
  useSyncExternalStore(activeDevelopmentStore.subscribe, activeDevelopmentStore.get, activeDevelopmentStore.get)
