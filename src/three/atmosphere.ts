/**
 * Presets de ambiência do palco 3D.
 *
 * Os valores seguem o baseline de iluminação usado em pipelines de tempo real
 * (Unity URP / Unreal): luz-chave quente com elevação de 35–50°, ambiente em
 * gradiente (céu frio · chão quente) para manter vivos os lados em sombra,
 * tonemapping fílmico, bloom apenas acima de 1.0 (HDR) e vinheta discreta.
 */
export type AtmosphereId = 'dia' | 'entardecer' | 'noite'

export interface Atmosphere {
  id: AtmosphereId
  label: string
  /** luz-chave (sol) */
  key: { color: string; intensity: number; position: [number, number, number] }
  /** luz de preenchimento oposta, fria */
  fill: { color: string; intensity: number }
  /** ambiente em gradiente: céu, chão, intensidade */
  hemi: [string, string, number]
  /** intensidade do mapa de ambiente (reflexos em vidro e caixilhos) */
  env: number
  /** emissivo dos interiores — >1 dispara o bloom (janelas acesas) */
  interior: number
  bloom: { intensity: number; threshold: number }
  vignette: number
  shadow: number
}

export const ATMOSPHERES: Record<AtmosphereId, Atmosphere> = {
  dia: {
    id: 'dia',
    label: 'Dia',
    key: { color: '#FFF4E2', intensity: 2.6, position: [14, 22, 9] },
    fill: { color: '#C9D6FF', intensity: 0.5 },
    hemi: ['#EAF1FF', '#C9BBA5', 0.9],
    env: 1,
    interior: 0.15,
    bloom: { intensity: 0.25, threshold: 1.1 },
    vignette: 0.2,
    shadow: 1,
  },
  entardecer: {
    id: 'entardecer',
    label: 'Entardecer',
    key: { color: '#FFA45C', intensity: 3.1, position: [22, 9, 4] },
    fill: { color: '#7C86D6', intensity: 0.6 },
    hemi: ['#A9A4D6', '#6B4630', 0.55],
    env: 0.55,
    interior: 2,
    bloom: { intensity: 0.45, threshold: 1.05 },
    vignette: 0.28,
    shadow: 1.15,
  },
  noite: {
    id: 'noite',
    label: 'Noite',
    key: { color: '#9FB4E6', intensity: 0.55, position: [-12, 20, 10] },
    fill: { color: '#2B3550', intensity: 0.3 },
    hemi: ['#3A4766', '#121212', 0.35],
    env: 0.25,
    interior: 4.2,
    bloom: { intensity: 0.9, threshold: 1 },
    vignette: 0.38,
    shadow: 0.6,
  },
}

export const ATMOSPHERE_LIST = Object.values(ATMOSPHERES)
