import { useSyncExternalStore } from 'react'
import { FOCUS_DEVELOPMENT } from '../data/developments'
import { activeDevelopmentStore } from './activeDevelopment'
import { configStore } from './configurator'
import { OWN_LOT } from './ownLot'
import { readParam, writeParams } from './urlState'

/**
 * Origem do terreno no configurador por lote: a planta de um empreendimento (loteamento ativo em
 * activeDevelopmentStore) ou o terreno próprio do cliente. O mesmo fluxo vale para os dois:
 * escolher o terreno → programa → ajustes no 3D → enviar o estudo.
 */
export type TerrainSource = 'loteamento' | 'proprio'

const initial = (): TerrainSource => {
  if (readParam('planta') === OWN_LOT) return 'proprio'
  return configStore.get().lot?.own ? 'proprio' : 'loteamento'
}

let source: TerrainSource = initial()
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())

export const terrainStore = {
  get: () => source,
  /** troca a origem; um terreno da outra origem deixa de valer (o rascunho do terreno próprio é mantido) */
  set(next: TerrainSource) {
    if (next === source) return
    source = next
    const lot = configStore.get().lot
    if (lot && !!lot.own !== (next === 'proprio')) configStore.set({ lot: null })
    const dev = activeDevelopmentStore.get().slug
    writeParams({ planta: next === 'proprio' ? OWN_LOT : dev === FOCUS_DEVELOPMENT.slug ? null : dev })
    emit()
  },
  /** escolhe um empreendimento (sai do terreno próprio) */
  pickDevelopment(slug: string) {
    terrainStore.set('loteamento')
    activeDevelopmentStore.set(slug)
  },
  subscribe(l: () => void) {
    listeners.add(l)
    return () => listeners.delete(l)
  },
}

export const useTerrain = () => useSyncExternalStore(terrainStore.subscribe, terrainStore.get, terrainStore.get)
