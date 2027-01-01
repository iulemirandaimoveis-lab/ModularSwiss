import { useSyncExternalStore } from 'react'
import { chaletStore } from './chalet'
import { interestStore } from './interest'
import { clearOwnLotDraft } from './ownLotDraft'
import { readParam, writeParams } from './urlState'

/**
 * Modo Apresentar: o roteiro em tela cheia para mostrar a casa ao cliente no tablet ou no celular.
 * A URL guarda o capítulo (`/?apresentar=terreno`), então recarregar ou reabrir o link volta ao mesmo ponto.
 */
export const CHAPTERS = [
  { id: 'abertura', label: 'Abertura' },
  { id: 'onde', label: 'Onde construir' },
  { id: 'terreno', label: 'Terreno' },
  { id: 'projetos', label: 'Projetos' },
  { id: 'casa', label: 'A casa' },
  { id: 'como', label: 'Como é feita' },
  { id: 'investimento', label: 'Investimento' },
  { id: 'proximo', label: 'Próximo passo' },
] as const
export type ChapterId = (typeof CHAPTERS)[number]['id']

const PARAM = 'apresentar'
const valid = (x: string | null): ChapterId | null =>
  x === null ? null : (CHAPTERS.find((c) => c.id === x)?.id ?? 'abertura')

interface State {
  chapter: ChapterId | null
  /** muda a cada "Nova apresentação": remonta os capítulos e descarta formulários */
  session: number
}

let state: State = { chapter: valid(readParam(PARAM)), session: 0 }
/** posição da home ao abrir: devolvida ao sair */
let scrollY = 0
/** a entrada no histórico foi criada aqui (Voltar do aparelho fecha o roteiro) */
let pushed = false
const listeners = new Set<() => void>()
const set = (p: Partial<State>) => {
  state = { ...state, ...p }
  listeners.forEach((l) => l())
}

if (typeof window !== 'undefined') {
  window.addEventListener('popstate', () => {
    const next = valid(readParam(PARAM))
    if (next === null && state.chapter !== null) leaveFullscreen()
    if (next === null) pushed = false
    if (next !== state.chapter) set({ chapter: next })
  })
}

function leaveFullscreen() {
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {})
}

export const presentation = {
  get: () => state,
  subscribe(l: () => void) {
    listeners.add(l)
    return () => listeners.delete(l)
  },
  open(chapter: ChapterId = 'abertura') {
    // fora da home (páginas por público) o roteiro abre na home
    if (window.location.pathname !== '/') {
      window.location.assign(`/?${PARAM}=${chapter}`)
      return
    }
    scrollY = window.scrollY
    const url = new URL(window.location.href)
    url.searchParams.set(PARAM, chapter)
    window.history.pushState(null, '', url)
    pushed = true
    // só funciona dentro do toque; no iPhone não existe para páginas e o roteiro segue em sobreposição
    document.documentElement.requestFullscreen?.().catch(() => {})
    set({ chapter })
  },
  go(chapter: ChapterId) {
    writeParams({ [PARAM]: chapter })
    set({ chapter })
  },
  close() {
    leaveFullscreen()
    if (pushed) {
      window.history.back()
      return
    }
    writeParams({ [PARAM]: null })
    set({ chapter: null })
  },
  takeScroll() {
    const y = scrollY
    scrollY = 0
    return y
  },
  /**
   * Próximo cliente no mesmo aparelho: apaga terreno, nome do projeto, dados digitados e o lote de
   * interesse (LGPD: nada do cliente anterior pode aparecer para o seguinte).
   */
  restart() {
    clearOwnLotDraft()
    interestStore.set(null)
    chaletStore.clear()
    writeParams({ [PARAM]: 'abertura' })
    set({ chapter: 'abertura', session: state.session + 1 })
  },
}

export const usePresentation = () => useSyncExternalStore(presentation.subscribe, presentation.get, presentation.get)
