import { useSyncExternalStore } from 'react'

/**
 * Estado do visualizador 3D do configurador, compartilhado entre os controles
 * em DOM (zoom, vistas, tela cheia) e a câmera dentro do Canvas.
 */
export type ViewId = 'hero' | 'front' | 'aerial' | 'garden' | 'side'

export const VIEWS: { id: ViewId; label: string }[] = [
  { id: 'hero', label: '3/4' },
  { id: 'front', label: 'Fachada' },
  { id: 'side', label: 'Lateral' },
  { id: 'garden', label: 'Lazer' },
  { id: 'aerial', label: 'Aérea' },
]

export type ViewerCommand = { type: 'zoom'; dir: 1 | -1 } | { type: 'view'; view: ViewId }

type State = { expanded: boolean; view: ViewId | null }

let state: State = { expanded: false, view: 'hero' }
const listeners = new Set<() => void>()
const commandListeners = new Set<(c: ViewerCommand) => void>()

function set(next: Partial<State>) {
  state = { ...state, ...next }
  listeners.forEach((l) => l())
}

export const viewerStore = {
  get: () => state,
  subscribe(l: () => void) {
    listeners.add(l)
    return () => {
      listeners.delete(l)
    }
  },
  setExpanded(expanded: boolean) {
    if (expanded !== state.expanded) set({ expanded })
  },
  /** o usuário girou a câmera à mão: nenhuma vista pronta fica marcada */
  clearView() {
    if (state.view !== null) set({ view: null })
  },
  zoom(dir: 1 | -1) {
    commandListeners.forEach((l) => l({ type: 'zoom', dir }))
  },
  view(view: ViewId) {
    set({ view })
    commandListeners.forEach((l) => l({ type: 'view', view }))
  },
  onCommand(l: (c: ViewerCommand) => void) {
    commandListeners.add(l)
    return () => {
      commandListeners.delete(l)
    }
  },
}

export function useViewer() {
  return useSyncExternalStore(viewerStore.subscribe, viewerStore.get, viewerStore.get)
}
