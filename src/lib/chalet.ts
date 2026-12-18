import { useSyncExternalStore } from 'react'
import {
  ALL_MODELS, CHALET_DECK_PER_M2, DEVELOPMENTS, modelFor, CHALET_SITE_WORKS, CLADDINGS, FRAMES, GLASSES, LANDSCAPES, LEDS, ROOFS,
  SILHOUETTES, STONES, TECH,
  type ChaletModelId, type ChaletStepId, type DevelopmentId, type LineId, type LotCount, type CladdingId, type FrameId, type GlassId, type LandscapeId, type LedId,
  type MoodId, type RoofId, type SilhouetteId, type StoneId, type TechId,
} from '../data/chalets'
import { RANGE } from '../data/pricing'

export interface ChaletState {
  development: DevelopmentId
  line: LineId
  model: ChaletModelId
  silhouette: SilhouetteId
  cladding: CladdingId
  roof: RoofId
  stone: StoneId
  frame: FrameId
  glass: GlassId
  tech: TechId[]
  landscape: LandscapeId
  led: LedId
  brandName: string
  brandColor: string
}

export interface ChaletUi {
  step: ChaletStepId
  mood: MoodId
  exploded: boolean
  /** incrementa quando a volumetria muda: dispara a coreografia de montagem */
  buildId: number
  /** usuário interagiu (habilita anexar ao formulário) */
  touched: boolean
}

export const CHALET_DEFAULT: ChaletState = {
  development: 'bougainville',
  line: 'chale',
  model: 'ampliado',
  silhouette: 'alpino',
  cladding: 'freijo',
  roof: 'grafite',
  stone: 'regional',
  frame: 'preto',
  glass: 'lowe',
  tech: ['solar'],
  landscape: 'altitude',
  led: '2700',
  brandName: 'Bougainvillea',
  brandColor: '#2E4B3F',
}

type Store = ChaletState & ChaletUi

const fromUrl = readUrl()
// um link compartilhado já é um projeto escolhido: conta como configurado para o formulário
let state: Store = { ...CHALET_DEFAULT, ...fromUrl, step: 'modelo', mood: 'golden', exploded: false, buildId: 0, touched: Object.keys(fromUrl).length > 0 }
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())

/** mudanças que alteram a volumetria refazem a montagem */
const STRUCTURAL: (keyof ChaletState)[] = ['development', 'line', 'model', 'silhouette']

export const chaletStore = {
  get: () => state,
  subscribe(l: () => void) {
    listeners.add(l)
    return () => listeners.delete(l)
  },
  set(patch: Partial<ChaletState>) {
    const structural = STRUCTURAL.some((k) => k in patch && patch[k] !== state[k])
    state = { ...state, ...patch, touched: true, buildId: structural ? state.buildId + 1 : state.buildId }
    emit()
  },
  ui(patch: Partial<Omit<ChaletUi, 'buildId' | 'touched'>>) {
    state = { ...state, ...patch }
    emit()
  },
  /** troca de linha preserva a quantidade de lotes e adota a silhueta-base da nova linha */
  setLine(line: LineId) {
    if (line === state.line) return
    const lots = model(state).lots
    chaletStore.set({ line, model: modelFor(line, lots).id, silhouette: SILHOUETTES.find((x) => x.line === line)!.id })
  },
  setLots(lots: LotCount) {
    chaletStore.set({ model: modelFor(state.line, lots).id })
  },
  setDevelopment(id: DevelopmentId) {
    const prev = development(state)
    const next = DEVELOPMENTS.find((d) => d.id === id)!
    const lots = next.lots.includes(model(state).lots) ? model(state).lots : next.lots[0]
    // a identidade acompanha o empreendimento, a menos que o usuário já tenha personalizado o nome
    const brandName = state.brandName === prev.name ? next.name : state.brandName
    chaletStore.set({ development: id, brandName, model: modelFor(state.line, lots).id })
  },
  toggleTech(id: TechId) {
    const m = model(state)
    if (m.included.includes(id)) return
    const tech = state.tech.includes(id) ? state.tech.filter((t) => t !== id) : [...state.tech, id]
    chaletStore.set({ tech })
  },
  /**
   * Abre um modelo do catálogo (Coleção, home). Se o empreendimento atual não comporta
   * a composição de lotes do modelo, migra para o primeiro que comporta: nunca abre um estado inválido.
   */
  openModel(id: ChaletModelId, dev?: DevelopmentId) {
    const m = ALL_MODELS.find((x) => x.id === id)!
    const fits = (d: DevelopmentId) => DEVELOPMENTS.find((x) => x.id === d)!.lots.includes(m.lots)
    const target = dev && fits(dev) ? dev : fits(state.development) ? state.development : DEVELOPMENTS.find((d) => d.lots.includes(m.lots))!.id
    if (target !== state.development) chaletStore.setDevelopment(target)
    const silhouette = state.line === m.line ? state.silhouette : SILHOUETTES.find((x) => x.line === m.line)!.id
    chaletStore.set({ line: m.line, model: m.id, silhouette })
    chaletStore.ui({ step: 'modelo' })
  },
  rebuild() {
    state = { ...state, buildId: state.buildId + 1 }
    emit()
  },
  reset() {
    state = { ...state, ...CHALET_DEFAULT, buildId: state.buildId + 1, step: 'modelo' }
    emit()
  },
}

export const useChalet = () => useSyncExternalStore(chaletStore.subscribe, chaletStore.get, chaletStore.get)

export const model = (s: ChaletState) => ALL_MODELS.find((m) => m.id === s.model)!
export const development = (s: ChaletState) => DEVELOPMENTS.find((d) => d.id === s.development)!

/** terreno da composição conforme o mapa do empreendimento */
export function lotInfo(s: ChaletState) {
  const d = development(s)
  const lots = model(s).lots
  const w = d.lot.w * lots
  return { w, d: d.lot.d, area: w * d.lot.d, size: `${w} × ${d.lot.d} m`, unit: d.lot, verified: d.verified }
}
const pick = <T extends { id: string }>(list: T[], id: string) => list.find((x) => x.id === id)!

/** tecnologias efetivamente presentes (incluídas de série + escolhidas) */
export function activeTech(s: ChaletState): Set<TechId> {
  return new Set<TechId>([...model(s).included, ...s.tech])
}

export function resolve(s: ChaletState) {
  return {
    development: development(s),
    lot: lotInfo(s),
    model: model(s),
    silhouette: pick(SILHOUETTES, s.silhouette),
    cladding: pick(CLADDINGS, s.cladding),
    roof: pick(ROOFS, s.roof),
    stone: pick(STONES, s.stone),
    frame: pick(FRAMES, s.frame),
    glass: pick(GLASSES, s.glass),
    landscape: pick(LANDSCAPES, s.landscape),
    led: pick(LEDS, s.led),
  }
}

/** especificação do opcional no porte do modelo; a piscina vem da implantação do próprio modelo */
export function techSpec(t: (typeof TECH)[number], m: ReturnType<typeof model>) {
  if (t.id === 'piscina') {
    const n = (v: number) => v.toLocaleString('pt-BR')
    return `${n(m.geo.pool[0])} × ${n(m.geo.pool[1])} m`
  }
  return t.spec[m.lots === 1 ? 0 : m.lots === 2 ? 1 : 2]
}

export interface LineItem {
  group: string
  name: string
  value: number
  included?: boolean
}

export function chaletEstimate(s: ChaletState) {
  const r = resolve(s)
  const m = r.model
  const idx = m.lots === 1 ? 0 : m.lots === 2 ? 1 : 2
  const items: LineItem[] = []

  const perM2Items = [r.silhouette, r.cladding, r.roof, r.frame, r.glass]
  const perM2 = m.basePerM2 + perM2Items.reduce((a, o) => a + (o.perM2 ?? 0), 0)
  items.push({ group: 'Projeto', name: `${m.name} · ${m.built} m² construídos`, value: m.built * m.basePerM2 })
  const labels = ['Silhueta', 'Fachada', 'Cobertura', 'Esquadrias', 'Vidro']
  perM2Items.forEach((o, i) => items.push({ group: labels[i], name: o.name, value: (o.perM2 ?? 0) * m.built }))
  items.push({ group: 'Pedra', name: r.stone.name, value: r.stone.fixed ?? 0 })
  items.push({ group: 'Deck & gourmet', name: `${m.deck} m² em madeira termotratada`, value: m.deck * CHALET_DECK_PER_M2 })

  const tech = activeTech(s)
  TECH.forEach((t) => {
    if (!tech.has(t.id)) return
    const included = m.included.includes(t.id)
    items.push({ group: 'Tecnologia', name: `${t.name}, ${techSpec(t, m)}`, value: included ? 0 : t.price[idx], included })
  })
  items.push({ group: 'Paisagismo', name: r.landscape.name, value: r.landscape.fixed })

  const subtotal = items.reduce((a, i) => a + i.value, 0)
  const site = Math.round(subtotal * CHALET_SITE_WORKS)
  const total = subtotal + site

  const weeks =
    m.baseWeeks +
    [r.silhouette, r.cladding, r.roof, r.glass].reduce((a, o) => a + (o.weeks ?? 0), 0) +
    TECH.filter((t) => tech.has(t.id) && !m.included.includes(t.id)).reduce((a, t) => a + (t.weeks ?? 0), 0)

  return {
    ...r,
    perM2,
    items,
    site,
    total,
    low: Math.round((total * RANGE.low) / 1000) * 1000,
    high: Math.round((total * RANGE.high) / 1000) * 1000,
    weeks,
    occupancy: m.ground ? Math.round((m.ground / r.lot.area) * 100) : null,
  }
}

/** código de build legível, estilo ficha de fábrica */
export function buildCode(s: ChaletState) {
  const m = model(s)
  const sil = { alpino: 'ALP', nordico: 'NRD', assimetrico: 'ASY', balanco: 'BAL', patio: 'PAT', escalonado: 'ESC' }[s.silhouette]
  const dev = s.development === 'bougainville' ? 'BGV' : 'ABV'
  const h = hash(JSON.stringify(s)).toString(36).toUpperCase().padStart(4, '0').slice(-4)
  return `MS-${dev}-${m.code}-${sil}-${h}`
}

function hash(str: string) {
  let h = 2166136261
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

export function chaletSummary(s: ChaletState) {
  const e = chaletEstimate(s)
  const tech = TECH.filter((t) => activeTech(s).has(t.id)).map((t) => t.name)
  return [
    `${e.development.name} (${e.development.kind})`,
    `${e.model.name} (${e.model.lots} lote${e.model.lots > 1 ? 's' : ''} · ${e.lot.size}, ${e.model.built} m²)`,
    `silhueta ${e.silhouette.name}`,
    `fachada ${e.cladding.name}, cobertura ${e.roof.name}, pedra ${e.stone.name}`,
    `esquadrias ${e.frame.name} com vidro ${e.glass.name}`,
    tech.length ? `tecnologia: ${tech.join(', ')}` : 'sem opcionais de tecnologia',
    `${e.landscape.name}, LED ${e.led.name}`,
    `identidade "${s.brandName}" ${s.brandColor}`,
    `código ${buildCode(s)}`,
  ].join(' · ')
}

/* ---------------- compartilhamento por URL (?chale=) ---------------- */

const KEYS: (keyof ChaletState)[] = [
  'development', 'line', 'model', 'silhouette', 'cladding', 'roof', 'stone', 'frame', 'glass', 'tech', 'landscape', 'led', 'brandName', 'brandColor',
]

export function shareUrl(s: ChaletState) {
  const data = KEYS.map((k) => s[k])
  const encoded = btoa(unescape(encodeURIComponent(JSON.stringify(data)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
  const url = new URL(window.location.href)
  url.searchParams.set('chale', encoded)
  url.hash = 'configurador'
  return url.toString()
}

/** lê e VALIDA a configuração da URL — nunca confia no conteúdo */
function readUrl(): Partial<ChaletState> {
  if (typeof window === 'undefined') return {}
  try {
    const raw = new URLSearchParams(window.location.search).get('chale')
    if (!raw) return {}
    const json = decodeURIComponent(escape(atob(raw.replace(/-/g, '+').replace(/_/g, '/'))))
    const data = JSON.parse(json) as unknown[]
    if (!Array.isArray(data) || data.length !== KEYS.length) return {}
    const v = Object.fromEntries(KEYS.map((k, i) => [k, data[i]])) as Record<string, unknown>
    const ok = (list: { id: string }[], x: unknown) => typeof x === 'string' && list.some((o) => o.id === x)
    const out: Partial<ChaletState> = {}
    if (ok(DEVELOPMENTS, v.development)) out.development = v.development as DevelopmentId
    // coerência: modelo e silhueta precisam pertencer à mesma linha
    const mdl = ALL_MODELS.find((m) => m.id === v.model)
    if (mdl) {
      out.line = mdl.line
      out.model = mdl.id
      const sil = SILHOUETTES.find((x) => x.id === v.silhouette && x.line === mdl.line)
      out.silhouette = sil ? sil.id : SILHOUETTES.find((x) => x.line === mdl.line)!.id
      // coerência: a composição de lotes precisa existir no mapa do empreendimento
      const dev = DEVELOPMENTS.find((d) => d.id === (out.development ?? CHALET_DEFAULT.development))!
      if (!dev.lots.includes(mdl.lots)) out.model = modelFor(mdl.line, dev.lots[0]).id
    }
    if (ok(CLADDINGS, v.cladding)) out.cladding = v.cladding as CladdingId
    if (ok(ROOFS, v.roof)) out.roof = v.roof as RoofId
    if (ok(STONES, v.stone)) out.stone = v.stone as StoneId
    if (ok(FRAMES, v.frame)) out.frame = v.frame as FrameId
    if (ok(GLASSES, v.glass)) out.glass = v.glass as GlassId
    if (ok(LANDSCAPES, v.landscape)) out.landscape = v.landscape as LandscapeId
    if (ok(LEDS, v.led)) out.led = v.led as LedId
    if (Array.isArray(v.tech)) out.tech = v.tech.filter((t): t is TechId => ok(TECH, t))
    if (typeof v.brandName === 'string') out.brandName = sanitizeBrand(v.brandName)
    if (typeof v.brandColor === 'string' && /^#[0-9a-f]{6}$/i.test(v.brandColor)) out.brandColor = v.brandColor
    return out
  } catch {
    return {}
  }
}

export const sanitizeBrand = (s: string) => s.replace(/[^\p{L}\p{N} &'.\-·]/gu, '').slice(0, 22)

export function monogram(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (!parts.length) return 'MS'
  return (parts.length > 1 ? parts[0][0] + parts[parts.length - 1][0] : parts[0].slice(0, 2)).toUpperCase()
}
