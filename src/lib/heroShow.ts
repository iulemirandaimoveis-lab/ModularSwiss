import type { ChaletModelId, CladdingId, MoodId, SilhouetteId } from '../data/chalets'

/**
 * Roteiro do hero: a Linha Chalés se monta peça a peça, abre em vista explodida
 * (sistema construtivo) e fecha pronta para morar. A cada ciclo muda o modelo e a luz.
 */
export interface HeroAct {
  model: ChaletModelId
  silhouette: SilhouetteId
  cladding: CladdingId
  mood: MoodId
}

export const HERO_ACTS: HeroAct[] = [
  { model: 'ampliado', silhouette: 'alpino', cladding: 'freijo', mood: 'golden' },
  { model: 'resort', silhouette: 'nordico', cladding: 'cumaru', mood: 'golden' },
  { model: 'refugio', silhouette: 'assimetrico', cladding: 'carbonizada', mood: 'golden' },
]

/** segundos entre uma peça e a seguinte (o configurador usa 0,32 s; aqui a montagem é cinematográfica) */
export const HERO_PACE = 0.78

/** marcos do ciclo, em segundos */
export const HERO_EXPLODE_AT = 8.2
export const HERO_COLLAPSE_AT = 11.8
export const HERO_CYCLE = 15.5

export interface HeroPhase {
  at: number
  label: string
  detail: string
}

/** fases exibidas no HUD; `at` acompanha a ordem das peças no ChaletModel (order × HERO_PACE) */
export const HERO_PHASES: HeroPhase[] = [
  { at: 0, label: 'Base', detail: 'Uma base de aço, bem nivelada. Não enferruja.' },
  { at: HERO_PACE * 1, label: 'Esqueleto', detail: 'Vigas de aço e madeira que seguram a casa inteira.' },
  { at: HERO_PACE * 2, label: 'Paredes', detail: 'Madeira maciça com isolamento: segura o frio, o calor e o barulho.' },
  { at: HERO_PACE * 3, label: 'Telhado', detail: 'Chapas de metal encaixadas, sem furos: a chuva não entra.' },
  { at: HERO_PACE * 4, label: 'Lazer', detail: 'Deck de madeira, piscina e fogo de chão.' },
  { at: HERO_PACE * 7 + 0.8, label: 'Pronto', detail: 'É só pegar a chave e entrar.' },
]

export function heroPhaseIndex(t: number) {
  let i = 0
  HERO_PHASES.forEach((p, k) => {
    if (t >= p.at) i = k
  })
  return i
}

export const heroExploded = (t: number) => t >= HERO_EXPLODE_AT && t < HERO_COLLAPSE_AT
