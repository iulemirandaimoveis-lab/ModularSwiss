import type { MoodId } from '../data/chalets'

/** ambiências do palco dos chalés: o mesmo céu ilumina a cena, aparece nos reflexos e define a névoa */
export interface MoodCfg {
  /** cor da névoa e do fundo enquanto o céu carrega */
  horizon: string
  ground: string
  lot: string
  sun: { pos: [number, number, number]; color: string; intensity: number }
  hemi: [string, string, number]
  fog: [number, number]
  stars: boolean
  mountains: string
  exposure: number
  /** quanto o céu ilumina a cena (environmentIntensity) */
  ambient: number
  sky: {
    zenith: string
    horizon: string
    /** brilho ao redor do sol e no horizonte do lado dele */
    glow: string
    glowK: number
    /** valores HDR: acima de 1 é mais claro que o branco da tela */
    gain: number
    disc: number
    /** quão rápido a cor do horizonte dá lugar à do alto (menor = faixa mais estreita) */
    fall: number
    cover: number
    cloudLit: string
    cloudShade: string
  }
}

export const MOODS: Record<MoodId, MoodCfg> = {
  day: {
    horizon: '#C4D6E4', ground: '#56683A', lot: '#6F8446',
    sun: { pos: [-34, 44, 36], color: '#FFF1DC', intensity: 6.6 },
    hemi: ['#DCEBFA', '#5A5240', 0.25], fog: [110, 420], stars: false, mountains: '#4E6650', exposure: 1.2, ambient: 0.85,
    sky: { zenith: '#1453A8', horizon: '#A9CBEA', glow: '#FFF3DC', glowK: 0.5, gain: 1.25, disc: 60, fall: 0.4, cover: 0.58, cloudLit: '#FFFFFF', cloudShade: '#A9B8C9' },
  },
  golden: {
    horizon: '#F0B48C', ground: '#485F33', lot: '#587A38',
    sun: { pos: [-46, 20, 26], color: '#FFC48E', intensity: 8 },
    hemi: ['#FFD9B5', '#3A2E22', 0.2], fog: [90, 330], stars: false, mountains: '#56586A', exposure: 1.3, ambient: 0.9,
    sky: { zenith: '#2F6BBE', horizon: '#F9CFA8', glow: '#FF9A48', glowK: 1, gain: 1.35, disc: 40, fall: 0.3, cover: 0.6, cloudLit: '#FFC79A', cloudShade: '#8D7C93' },
  },
  blue: {
    horizon: '#5B5268', ground: '#2A342C', lot: '#38462F',
    sun: { pos: [-34, 12, -44], color: '#9FB2F2', intensity: 0.9 },
    hemi: ['#5D74A8', '#141519', 0.3], fog: [80, 290], stars: false, mountains: '#262B40', exposure: 1.8, ambient: 1.4,
    sky: { zenith: '#1B3A7C', horizon: '#E6B598', glow: '#FF8A5A', glowK: 0.5, gain: 0.5, disc: 0, fall: 0.3, cover: 0.5, cloudLit: '#D9A08F', cloudShade: '#2C3553' },
  },
  night: {
    horizon: '#101729', ground: '#141C17', lot: '#1C271D',
    sun: { pos: [30, 40, 26], color: '#A9BCEB', intensity: 1.3 },
    hemi: ['#3A4870', '#07080A', 0.25], fog: [70, 260], stars: true, mountains: '#0B101D', exposure: 2.3, ambient: 2.6,
    sky: { zenith: '#050A18', horizon: '#1E2A4A', glow: '#9DB2E8', glowK: 0.12, gain: 0.6, disc: 3, fall: 0.5, cover: 0.38, cloudLit: '#33405F', cloudShade: '#0A0F1E' },
  },
}
