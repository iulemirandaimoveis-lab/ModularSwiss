import { LOT_RULES, type FinishId, type ModuleKind } from '../data/content'
import { DEFAULT_CONFIG, estimate, layoutMassing, type ConfigState, type Massing, type SelectedLot } from './configurator'

/**
 * Estudo de viabilidade: para um lote real e um programa de necessidades, varre as combinações de
 * módulos Modular Swiss, implanta cada uma no motor (o mesmo do 3D), descarta o que não respeita a
 * faixa edificável, a taxa de ocupação, a área permeável e o teto de investimento, e devolve até
 * três projetos explicados — Equilibrado (recomendado), Essencial e Generoso.
 *
 * Tudo é determinístico e explicável: cada critério está nos pesos abaixo e cada projeto traz as
 * razões da escolha. Recuos e índices são ILUSTRATIVOS (content.ts) até a validação legal.
 */

export interface Brief {
  /** suítes desejadas (1–6) */
  suites: number
  /** módulo Studio para home office */
  office: boolean
  pool: boolean
  /** vagas cobertas desejadas (0–3) */
  garage: number
  solar: boolean
  finish: FinishId
  /** teto de investimento na casa (R$, limite superior da faixa) — null = sem teto */
  budget: number | null
}

export const DEFAULT_BRIEF: Brief = { suites: 3, office: false, pool: false, garage: 2, solar: true, finish: 'graphite', budget: null }

export type OptionId = 'equilibrado' | 'essencial' | 'ampliado'

export interface StudyOption {
  id: OptionId
  title: string
  tagline: string
  config: ConfigState
  massing: Massing
  est: ReturnType<typeof estimate>
  score: number
  /** razões objetivas da recomendação */
  notes: string[]
}

export interface Study {
  options: StudyOption[]
  /** maior número de suítes que cabe neste lote (com ≥ 1 vaga coberta quando possível) */
  capacity: Capacity
  /** quando não há opção: por que, e o que fazer */
  blocker: string | null
  evaluated: number
}

/** pesos do projeto Equilibrado (somam 1) */
export const WEIGHTS = { garage: 0.2, pool: 0.15, social: 0.2, deck: 0.1, garden: 0.15, cost: 0.15, ground: 0.05 }

const key = (c: ConfigState) =>
  `${c.counts.core}${c.counts.living}${c.counts.suite}${c.counts.studio}${c.counts.deck}|${c.floors}|${c.garage}|${+c.pool}`

/** livings recomendados para o número de suítes (estar proporcional à família) */
const socialTarget = (suites: number) => (suites <= 2 ? 1 : suites <= 4 ? 2 : 3)

interface Candidate {
  config: ConfigState
  massing: Massing
  est: ReturnType<typeof estimate>
}

function valid(c: Candidate, brief: Brief) {
  const f = c.massing.fit
  if (!f.fits) return false
  if ((f.occupancy ?? 0) > LOT_RULES.maxOccupancy + 1e-6) return false
  if ((f.permeable ?? 1) < LOT_RULES.minPermeable - 1e-6) return false
  if (c.config.pool && !f.poolFits) return false
  if (brief.budget && c.est.high > brief.budget) return false
  return true
}

function candidates(lot: SelectedLot, brief: Brief, suites = brief.suites): Candidate[] {
  const out: Candidate[] = []
  const cores = suites >= 4 ? [1, 2] : [1]
  const garages = Array.from({ length: brief.garage + 1 }, (_, i) => brief.garage - i)
  for (const core of cores)
    for (const living of [1, 2, 3])
      for (const deck of [0, 1, 2])
        for (const floors of [1, 2] as const)
          for (const garage of garages)
            for (const pool of brief.pool ? [true, false] : [false]) {
              const counts: Record<ModuleKind, number> = { core, living, suite: suites, studio: brief.office ? 1 : 0, deck }
              const config: ConfigState = { ...DEFAULT_CONFIG, counts, floors, garage, pool, solar: brief.solar, finish: brief.finish, lot }
              out.push({ config, massing: layoutMassing(config), est: estimate(config) })
            }
  return out
}

function score(c: Candidate, brief: Brief, cost: { min: number; max: number }) {
  const { config: s, massing: m } = c
  const parts = {
    garage: brief.garage ? s.garage / brief.garage : 1,
    pool: brief.pool ? +s.pool : 1,
    social: Math.max(0, 1 - 0.5 * Math.abs(s.counts.living - socialTarget(brief.suites))),
    deck: s.counts.deck >= 1 ? 1 : 0.4,
    garden: Math.min(1, Math.max(0, ((m.fit.permeable ?? 0) - LOT_RULES.minPermeable) / 0.3)),
    cost: cost.max > cost.min ? 1 - (c.est.high - cost.min) / (cost.max - cost.min) : 1,
    ground: s.floors === 1 ? 1 : 0.6,
  }
  return (Object.keys(WEIGHTS) as (keyof typeof WEIGHTS)[]).reduce((a, k) => a + WEIGHTS[k] * parts[k], 0)
}

export interface Capacity {
  suites: number
  /** vagas cobertas que acompanham essa capacidade */
  garage: number
}

/**
 * Capacidade construtiva do lote: maior número de suítes que cabe respeitando recuos e índices,
 * com programa mínimo (1 core, 1 living) e o máximo de vagas cobertas (até 2). Barata o
 * suficiente para rodar nos ~3.600 lotes do mapa (memoizada por dimensões).
 */
const capCache = new Map<string, Capacity>()
export function capacity(lot: Pick<SelectedLot, 'w' | 'd' | 'area'>): Capacity {
  const k = `${lot.w}|${lot.d}|${lot.area}`
  const hit = capCache.get(k)
  if (hit) return hit
  const L: SelectedLot = { dev: '', q: '0', ns: [0], ...lot }
  const brief: Brief = { ...DEFAULT_BRIEF, budget: null }
  let best: Capacity = { suites: 0, garage: 0 }
  for (const garage of [2, 1, 0]) {
    for (let suites = 6; suites > best.suites; suites--) {
      const ok = ([2, 1] as const).some((floors) => {
        const config: ConfigState = { ...DEFAULT_CONFIG, counts: { core: 1, living: 1, suite: suites, studio: 0, deck: 0 }, floors, garage, pool: false, lot: L }
        return valid({ config, massing: layoutMassing(config), est: estimate(config) }, brief)
      })
      if (ok) {
        best = { suites, garage }
        break
      }
    }
  }
  capCache.set(k, best)
  return best
}

const pct = (x: number) => `${Math.round(x * 100)}%`
const m1 = (x: number) => x.toLocaleString('pt-BR', { maximumFractionDigits: 1 })

function explain(c: Candidate, brief: Brief): string[] {
  const { config: s, massing: m } = c
  const f = m.fit
  const notes: string[] = []
  if (m.mode === 'linear')
    notes.push(`Implantação linear: faixa edificável de ${m1(f.buildW)} m. Os módulos formam uma fita na profundidade, com o vidro voltado ao recuo lateral.`)
  if (s.floors === 2) notes.push(`Sobrado: o bloco íntimo sobe${m.carport?.covered ? ' e cobre a garagem' : ''}, liberando ${pct(f.permeable ?? 0)} do lote como área livre.`)
  else notes.push(`Térreo: tudo em um nível, sem escadas, com ${pct(f.permeable ?? 0)} do lote livre.`)
  if (s.garage < brief.garage)
    notes.push(s.garage ? `Cabem ${s.garage} de ${brief.garage} vagas cobertas na faixa edificável.` : `Sem garagem coberta: as vagas não cabem junto com o programa neste lote.`)
  if (brief.pool && !s.pool) notes.push('Piscina não cabe com este programa (quintal ou lateral insuficiente).')
  if (s.counts.living < socialTarget(brief.suites)) notes.push(`Estar compacto: ${s.counts.living} living para ${brief.suites} suítes.`)
  notes.push(`Ocupação ${pct(f.occupancy ?? 0)} (máx. ${pct(LOT_RULES.maxOccupancy)}) · aproveitamento ${(f.far ?? 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}.`)
  return notes
}

/** Estudo completo de um lote para um programa. */
export function study(lot: SelectedLot, brief: Brief): Study {
  const all = candidates(lot, brief)
  const ok = all.filter((c) => valid(c, brief))
  const cap = capacity(lot)
  if (!ok.length) {
    let blocker: string
    if (brief.budget) {
      const noCap = all.filter((c) => valid(c, { ...brief, budget: null }))
      if (noCap.length) {
        const min = Math.min(...noCap.map((c) => c.est.high))
        blocker = `Nenhum projeto com ${brief.suites} suítes cabe no teto informado. O mais enxuto neste lote chega a ${compact(min)} (limite superior da faixa).`
        return { options: [], capacity: cap, blocker, evaluated: all.length }
      }
    }
    blocker = cap.suites
      ? `Com ${brief.suites} suítes o programa não cabe na faixa edificável deste terreno. Ele comporta até ${cap.suites} ${cap.suites > 1 ? 'suítes' : 'suíte'}${cap.garage ? ` com ${cap.garage} ${cap.garage > 1 ? 'vagas' : 'vaga'}` : ''} — ou some um lote vizinho.`
      : 'O terreno é pequeno demais para os módulos com os recuos de estudo. Some um lote vizinho.'
    return { options: [], capacity: cap, blocker, evaluated: all.length }
  }

  const costs = ok.map((c) => c.est.high)
  const range = { min: Math.min(...costs), max: Math.max(...costs) }
  const scored = ok.map((c) => ({ c, s: score(c, brief, range) })).sort((a, b) => b.s - a.s || a.c.est.high - b.c.est.high)

  const used = new Set<string>()
  const pick = (id: OptionId, c: Candidate | undefined, s: number, title: string, tagline: string): StudyOption | null => {
    if (!c || used.has(key(c.config))) return null
    used.add(key(c.config))
    return { id, title, tagline, config: c.config, massing: c.massing, est: c.est, score: s, notes: explain(c, brief) }
  }

  const top = scored[0]
  const balanced = pick('equilibrado', top.c, top.s, 'Equilibrado', 'Melhor relação entre programa, jardim e investimento')
  // essencial: mesmas vagas e piscina do recomendado, menor investimento — só se for mais barato que ele
  const lean = scored
    .filter(({ c }) => c.config.garage === top.c.config.garage && c.config.pool === top.c.config.pool)
    .sort((a, b) => a.c.est.high - b.c.est.high || b.s - a.s)[0]
  const essential = lean && lean.c.est.high < top.c.est.high
    ? pick('essencial', lean.c, lean.s, 'Essencial', 'O programa pedido com o menor investimento')
    : null
  // ampliado: maior área útil (construída + metade do deck) com as mesmas vagas e piscina, dentro do lote e do teto
  const big = scored
    .filter(({ c }) => c.config.garage === top.c.config.garage && c.config.pool === top.c.config.pool && !used.has(key(c.config)))
    .sort((a, b) => b.c.est.built + b.c.est.deck / 2 - (a.c.est.built + a.c.est.deck / 2) || b.s - a.s)[0]
  const ample = big && big.c.est.built + big.c.est.deck / 2 > top.c.est.built + top.c.est.deck / 2
    ? pick('ampliado', big.c, big.s, 'Generoso', 'Mais área de estar e convívio no mesmo lote')
    : null

  return {
    options: [balanced, essential, ample].filter((o): o is StudyOption => !!o),
    capacity: cap,
    blocker: null,
    evaluated: all.length,
  }
}

const compact = (v: number) =>
  v >= 1_000_000
    ? `R$ ${(v / 1_000_000).toLocaleString('pt-BR', { maximumFractionDigits: 2 })} mi`
    : `R$ ${Math.round(v / 1000).toLocaleString('pt-BR')} mil`
