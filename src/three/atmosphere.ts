import { useSyncExternalStore } from 'react'

/**
 * Ambiências do palco 3D.
 *
 * Valores no baseline de iluminação dos pipelines de tempo real (Unity URP / Unreal):
 * luz-chave quente a 35–50°, ambiente em gradiente (céu frio · chão quente) para manter
 * vivos os lados em sombra, bloom só acima de 1.0 (HDR) e vinheta discreta.
 *
 * "Entardecer" é exatamente a luz calibrada do palco escuro (perspectivas do Bougainvillea);
 * Dia e Noite são variações dela. A ambiência é só de visualização: não entra no
 * orçamento, na URL nem no lead.
 */
export type AtmosphereId = 'dia' | 'entardecer' | 'noite'

export interface Lighting {
  key: { color: string; intensity: number; position: [number, number, number] }
  fill: { color: string; intensity: number }
  /** céu, chão, intensidade */
  hemi: [string, string, number]
  /** intensidade do mapa de ambiente (reflexos em vidro e caixilhos) */
  env: number
  /** multiplicadores sobre os emissivos base (paredes internas e fitas de LED) */
  interior: number
  led: number
  bloom: { intensity: number; threshold: number }
  vignette: number
}

export interface Atmosphere extends Lighting {
  id: AtmosphereId
  label: string
}

export const ATMOSPHERES: Record<AtmosphereId, Atmosphere> = {
  dia: {
    id: 'dia',
    label: 'Dia',
    key: { color: '#fff6ea', intensity: 3.4, position: [18, 30, 14] },
    fill: { color: '#c4d4f0', intensity: 0.55 },
    hemi: ['#dfe9f7', '#5a5446', 1.15],
    env: 0.9,
    interior: 0.35,
    led: 0.25,
    bloom: { intensity: 0.15, threshold: 1.2 },
    vignette: 0.2,
  },
  entardecer: {
    id: 'entardecer',
    label: 'Entardecer',
    key: { color: '#ffd4a8', intensity: 3.2, position: [26, 20, 18] },
    fill: { color: '#a9bde6', intensity: 0.4 },
    hemi: ['#a4b6d4', '#3a362c', 0.9],
    env: 0.55,
    interior: 1,
    led: 1,
    bloom: { intensity: 0.35, threshold: 1 },
    vignette: 0.28,
  },
  noite: {
    id: 'noite',
    label: 'Noite',
    key: { color: '#9fb4e6', intensity: 0.45, position: [-14, 24, 12] },
    fill: { color: '#2b3550', intensity: 0.25 },
    hemi: ['#3a4766', '#121212', 0.35],
    env: 0.18,
    interior: 3.2,
    led: 1.4,
    bloom: { intensity: 0.85, threshold: 1 },
    vignette: 0.38,
  },
}

export const ATMOSPHERE_LIST = Object.values(ATMOSPHERES)

/** Luz do palco claro (hero): a mesma calibração de antes, com o pós-processamento por cima. */
export const PAPER_LIGHTING: Lighting = {
  key: { color: '#fff3e4', intensity: 3, position: [26, 20, 18] },
  fill: { color: '#a9bde6', intensity: 0.55 },
  hemi: ['#ffffff', '#cfc6b4', 1.05],
  env: 0.8,
  interior: 1,
  led: 1,
  bloom: { intensity: 0.2, threshold: 1.1 },
  // canvas transparente sobre a página: vinheta escureceria o fundo (a própria página enquadra)
  vignette: 0,
}

/* estado de visualização, separado da configuração (que vira orçamento, URL e lead) */
let current: AtmosphereId = 'entardecer'
const listeners = new Set<() => void>()

export const atmosphereStore = {
  get: () => current,
  set(id: AtmosphereId) {
    if (id === current) return
    current = id
    listeners.forEach((l) => l())
  },
  subscribe(l: () => void) {
    listeners.add(l)
    return () => listeners.delete(l)
  },
}

export const useAtmosphere = () => useSyncExternalStore(atmosphereStore.subscribe, atmosphereStore.get, atmosphereStore.get)
