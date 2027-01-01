import type { MoodId } from '../data/chalets'

/** ambiências do palco dos chalés: compartilhadas pelo configurador e pelo hero */
export interface MoodCfg {
  top: string
  horizon: string
  ground: string
  lot: string
  sun: { pos: [number, number, number]; color: string; intensity: number }
  hemi: [string, string, number]
  fog: [number, number]
  stars: boolean
  mountains: string
}

export const MOODS: Record<MoodId, MoodCfg> = {
  day: {
    top: '#3F78B8', horizon: '#C9DDEA', ground: '#4E5F38', lot: '#6B7F45',
    sun: { pos: [-34, 46, 34], color: '#FFF4E2', intensity: 3.4 },
    hemi: ['#DCEBFA', '#5A5240', 0.9], fog: [90, 320], stars: false, mountains: '#7E93A8',
  },
  golden: {
    top: '#5E7FA8', horizon: '#F2B47E', ground: '#3C4A2E', lot: '#5A6B3A',
    sun: { pos: [-40, 22, 30], color: '#FFC285', intensity: 3.1 },
    hemi: ['#FFD9B5', '#3A2E22', 0.65], fog: [70, 230], stars: false, mountains: '#7B7A8E',
  },
  blue: {
    top: '#16264A', horizon: '#C98B76', ground: '#1E2A22', lot: '#2E3B29',
    sun: { pos: [-30, 9, -40], color: '#A9B9FF', intensity: 0.9 },
    hemi: ['#5D74A8', '#141519', 0.55], fog: [60, 210], stars: false, mountains: '#3A3E5A',
  },
  night: {
    top: '#04060C', horizon: '#18203A', ground: '#0D120F', lot: '#141C15',
    sun: { pos: [30, 40, -20], color: '#8FA3D6', intensity: 0.35 },
    hemi: ['#3A4870', '#07080A', 0.25], fog: [50, 190], stars: true, mountains: '#141A2C',
  },
}
