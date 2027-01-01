import { useSyncExternalStore } from 'react'
import {
  ALL_MODELS, CHALET_DECK_PER_M2, DEVELOPMENTS, CHALET_SITE_WORKS, CLADDINGS, FRAMES, GLASSES, LANDSCAPES, LEDS, ROOFS,
  SILHOUETTES, STONES, TECH, modelNeed,
  type ChaletModel, type ChaletModelId, type ChaletStepId, type DevelopmentId, type LineId, type CladdingId, type FrameId, type GlassId, type LandscapeId, type LedId,
  type MoodId, type RoofId, type SilhouetteId, type StoneId, type TechId, type TerrainId,
} from '../data/chalets'
import { RANGE } from '../data/pricing'
import { OWN_LOT } from './ownLot'
import { LOT_STATUS } from './inventoryCore'
import { siteShape, type ImplantLevel, type SiteShape } from './siteGeo'
import { chaletLayout } from './chaletLayout'
import { lotLabel, packLot, unpackLot, type SelectedLot } from './plot'
import { readParam, writeParams } from './urlState'

export interface ChaletState {
  /** onde a casa será construída: empreendimento ou terreno próprio */
  terrain: TerrainId
  /** lote real escolhido na planta ou terreno próprio informado; sem ele, vale o lote-padrão do empreendimento */
  site: SelectedLot | null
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
  /** vista de implantação: o terreno real visto de cima, com recuos e cotas */
  plan: boolean
  /** incrementa quando a volumetria muda: dispara a coreografia de montagem */
  buildId: number
  /** usuário interagiu (habilita anexar ao formulário) */
  touched: boolean
}

const TERRAINS: TerrainId[] = [...DEVELOPMENTS.map((d) => d.id), OWN_LOT]
const isTerrain = (x: unknown): x is TerrainId => typeof x === 'string' && (TERRAINS as string[]).includes(x)

/** evita "pedra Pedra regional" e "vidro Vidro de proteção" no texto do estudo */
export const named = (kind: string, name: string) => (name.toLowerCase().startsWith(kind) ? name.toLowerCase() : `${kind} ${name}`)

/** nome de identidade sugerido para cada terreno (o cliente troca na etapa Nome e cor) */
const terrainBrand = (t: TerrainId) => (t === OWN_LOT ? 'Minha Casa' : DEVELOPMENTS.find((d) => d.id === t)!.name)

export const CHALET_DEFAULT: ChaletState = {
  terrain: 'bougainville',
  site: null,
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

/** ordem fixa no link; o terreno (com o lote real ou próprio) vem por último */
const KEYS = ['terrain', 'line', 'model', 'silhouette', 'cladding', 'roof', 'stone', 'frame', 'glass', 'tech', 'landscape', 'led', 'brandName', 'brandColor'] as const

const b64 = (x: unknown) => btoa(unescape(encodeURIComponent(JSON.stringify(x)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
const unb64 = (raw: string): unknown => JSON.parse(decodeURIComponent(escape(atob(raw.replace(/-/g, '+').replace(/_/g, '/')))))

const fromUrl = readUrl()
const initial: ChaletState = { ...CHALET_DEFAULT, ...fromUrl }
if (!fromUrl.brandName) initial.brandName = terrainBrand(initial.terrain)
// um link compartilhado já é um projeto escolhido: conta como configurado para o formulário
let state: Store = { ...initial, step: 'modelo', mood: 'golden', exploded: false, plan: false, buildId: 0, touched: !!fromUrl.model }
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())

/** mudanças que alteram a volumetria ou o terreno refazem a montagem */
const STRUCTURAL: (keyof ChaletState)[] = ['terrain', 'site', 'line', 'model', 'silhouette']

const syncUrl = (t: TerrainId) => writeParams({ planta: t === CHALET_DEFAULT.terrain ? null : t, chale: null, estudo: null, modo: null })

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
  /** escolhe onde construir; o lote de outro terreno deixa de valer (o projeto e o acabamento ficam) */
  setTerrain(t: TerrainId) {
    if (t === state.terrain) return
    // a identidade acompanha o terreno, a menos que o cliente já tenha personalizado o nome
    const brandName = state.brandName === terrainBrand(state.terrain) ? terrainBrand(t) : state.brandName
    chaletStore.set({ terrain: t, site: null, brandName })
    syncUrl(t)
  },
  /** lote real da planta ou terreno próprio; o terreno de origem acompanha o lote */
  setSite(site: SelectedLot | null) {
    if (!site) return chaletStore.set({ site: null })
    const t: TerrainId = site.own ? OWN_LOT : isTerrain(site.dev) ? site.dev : state.terrain
    if (t !== state.terrain) chaletStore.setTerrain(t)
    chaletStore.set({ site })
  },
  /** escolhe um projeto da coleção (qualquer linha, em qualquer terreno) */
  pickModel(id: ChaletModelId) {
    const m = ALL_MODELS.find((x) => x.id === id)
    if (!m) return
    const silhouette = state.line === m.line ? state.silhouette : SILHOUETTES.find((x) => x.line === m.line)!.id
    chaletStore.set({ line: m.line, model: m.id, silhouette })
  },
  toggleTech(id: TechId) {
    const m = model(state)
    if (m.included.includes(id)) return
    const tech = state.tech.includes(id) ? state.tech.filter((t) => t !== id) : [...state.tech, id]
    chaletStore.set({ tech })
  },
  /** abre um projeto da Coleção, da home ou de um empreendimento, já no terreno indicado */
  openModel(id: ChaletModelId, terrain?: DevelopmentId) {
    if (terrain) chaletStore.setTerrain(terrain)
    chaletStore.pickModel(id)
    chaletStore.ui({ step: 'modelo', exploded: false, plan: false })
  },
  rebuild() {
    state = { ...state, buildId: state.buildId + 1 }
    emit()
  },
  /** estado de fábrica: nada do cliente anterior permanece (terreno, nome, acabamentos, link) */
  clear() {
    state = { ...CHALET_DEFAULT, step: 'modelo', mood: 'golden', exploded: false, plan: false, buildId: state.buildId + 1, touched: false }
    emit()
    syncUrl(CHALET_DEFAULT.terrain)
  },
  /** recomeça o projeto; o terreno informado pelo cliente é mantido */
  reset() {
    const { terrain, site } = state
    state = { ...state, ...CHALET_DEFAULT, terrain, site, brandName: terrainBrand(terrain), buildId: state.buildId + 1, step: 'modelo', exploded: false, plan: false }
    emit()
  },
}

export const useChalet = () => useSyncExternalStore(chaletStore.subscribe, chaletStore.get, chaletStore.get)

export const model = (s: Pick<ChaletState, 'model'>) => ALL_MODELS.find((m) => m.id === s.model)!

export interface TerrainInfo {
  id: TerrainId
  name: string
  kind: string
  /** condomínio fechado: portaria e calçada na cena */
  gated: boolean
}

export function terrainInfo(s: Pick<ChaletState, 'terrain' | 'site'>): TerrainInfo {
  if (s.terrain === OWN_LOT) return { id: OWN_LOT, name: 'Terreno próprio', kind: s.site?.own ? s.site.own.city : 'Fora dos empreendimentos', gated: false }
  const d = DEVELOPMENTS.find((x) => x.id === s.terrain)!
  return { id: d.id, name: d.name, kind: d.kind, gated: d.id === 'alto-bellevue' }
}

/** lotes-padrão necessários no empreendimento para a implantação de referência do projeto */
export function lotsFor(m: Pick<ChaletModel, 'lots'>, unit: { w: number; d: number }) {
  const need = modelNeed(m)
  return Math.max(1, Math.ceil((need.w - 0.01) / unit.w))
}

export type FitKind = 'cabe' | 'ajuste' | 'pequeno'
export interface Fit {
  kind: FitKind
  label: string
  detail: string
}

/** o projeto cabe no terreno? Considera o retângulo do terreno nas duas orientações */
export function fitOf(m: Pick<ChaletModel, 'lots'>, lot: { w: number; d: number; area: number }): Fit {
  const need = modelNeed(m)
  const tol = 0.3
  const dims = (lot.w + tol >= need.w && lot.d + tol >= need.d) || (lot.w + tol >= need.d && lot.d + tol >= need.w)
  const req = `${need.w} × ${need.d} m`
  if (dims) return { kind: 'cabe', label: 'Cabe no terreno', detail: `Pede ${req}; ${lot.area - need.area >= 1 ? `sobram ${Math.round(lot.area - need.area).toLocaleString('pt-BR')} m² além do necessário` : 'é a medida do terreno'}.` }
  if (lot.area >= need.area) return { kind: 'ajuste', label: 'Cabe com ajuste', detail: `A área é suficiente, mas as medidas pedem ${req}: a implantação é adaptada no estudo técnico.` }
  return { kind: 'pequeno', label: 'Terreno pequeno', detail: `Pede ao menos ${req} (${need.area.toLocaleString('pt-BR')} m²).` }
}

export interface LotInfo {
  w: number
  d: number
  area: number
  size: string
  /** divisas internas para a cena (lotes somados) */
  units: { label: string; w: number }[]
  /** "2 lotes de 10 × 20 m", "Quadra 7, lotes 05 e 06", "Terreno próprio" */
  label: string
  /** medidas de um lote real ou do terreno do cliente (não do lote-padrão) */
  real: boolean
  /** medidas conferidas (mapa oficial, planta ou matrícula) */
  verified: boolean
  fit: Fit
  /** contorno real do terreno (planta, divisas informadas ou lote-padrão) para a implantação */
  shape: SiteShape
}

const fmt = (n: number) => n.toLocaleString('pt-BR', { maximumFractionDigits: 1 })

/** terreno do estudo: o lote real ou próprio, quando informado; senão, a composição de lotes-padrão do empreendimento */
export function lotInfo(s: Pick<ChaletState, 'terrain' | 'site' | 'model'>): LotInfo {
  const m = model(s)
  const site = s.site
  if (site) {
    const n = Math.max(1, site.ns.length)
    const units = site.own
      ? [{ label: 'Terreno próprio', w: site.w }]
      : [...site.ns].sort((a, b) => a - b).map((x) => ({ label: `Lote ${String(x).padStart(2, '0')}`, w: site.w / n }))
    return {
      w: site.w, d: site.d, area: site.area, size: `${fmt(site.w)} × ${fmt(site.d)} m`, units,
      label: site.own ? lotLabel(site) : lotLabel(site).split(', ').slice(1).join(', '),
      real: true, verified: true, fit: fitOf(m, site),
      shape: siteShape(site, { w: site.w, d: site.d, units }),
    }
  }
  if (s.terrain === OWN_LOT) {
    const need = modelNeed(m)
    return {
      w: need.w, d: need.d, area: need.area, size: `${need.w} × ${need.d} m`, units: [{ label: 'Terreno de referência', w: need.w }],
      label: 'Terreno de referência (informe as medidas)', real: false, verified: false, fit: fitOf(m, need),
      shape: siteShape(null, { w: need.w, d: need.d, units: [{ w: need.w }] }),
    }
  }
  const dev = DEVELOPMENTS.find((x) => x.id === s.terrain)!
  const n = lotsFor(m, dev.lot)
  const w = dev.lot.w * n
  const area = w * dev.lot.d
  const units = Array.from({ length: n }, (_, i) => ({ label: `Lote ${i + 1}`, w: dev.lot.w }))
  return {
    w, d: dev.lot.d, area, size: `${w} × ${dev.lot.d} m`,
    units,
    shape: siteShape(null, { w, d: dev.lot.d, units }),
    label: `${n} ${n > 1 ? 'lotes' : 'lote'} de ${dev.lot.w} × ${dev.lot.d} m`,
    real: false, verified: dev.verified, fit: fitOf(m, { w, d: dev.lot.d, area }),
  }
}
const pick = <T extends { id: string }>(list: T[], id: string) => list.find((x) => x.id === id)!

/** tecnologias efetivamente presentes (incluídas de série + escolhidas) */
export function activeTech(s: ChaletState): Set<TechId> {
  return new Set<TechId>([...model(s).included, ...s.tech])
}

export function resolve(s: ChaletState) {
  return {
    terrain: terrainInfo(s),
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

  // terreno com contorno real: o encaixe vem da implantação no polígono (recuos e divisas reais),
  // a mesma que a cena 3D desenha e o PDF descreve; o lote-padrão segue a regra do catálogo
  const lot = r.lot.shape.exact ? { ...r.lot, fit: implantFit(chaletLayout(r, tech).implant.level, r.lot.fit) } : r.lot

  return {
    ...r,
    lot,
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

function implantFit(level: ImplantLevel, catalog: Fit): Fit {
  if (level === 'recuos') return { kind: 'cabe', label: 'Cabe no terreno', detail: `Implantada no contorno real, dentro dos recuos de estudo. ${catalog.kind === 'cabe' ? catalog.detail : ''}`.trim() }
  if (level === 'divisa') return { kind: 'cabe', label: 'Cabe no terreno', detail: 'Implantada no contorno real com afastamentos laterais menores que o recuo de estudo: confirmar no regulamento.' }
  if (level === 'lote') return { kind: 'ajuste', label: 'Cabe com ajuste', detail: 'Só cabe sem os recuos de estudo: a implantação depende de aprovação no regulamento.' }
  return { kind: 'pequeno', label: 'Terreno pequeno', detail: 'A composição passa das divisas reais: o estudo técnico ajusta o projeto ou soma lotes.' }
}

/** código de build legível, estilo ficha de fábrica */
export function buildCode(s: ChaletState) {
  const m = model(s)
  const sil = { alpino: 'ALP', nordico: 'NRD', assimetrico: 'ASY', balanco: 'BAL', patio: 'PAT', escalonado: 'ESC' }[s.silhouette]
  const dev = { bougainville: 'BGV', 'alto-bellevue': 'ABV', proprio: 'PRP' }[s.terrain]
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
    s.site ? `${lotLabel(s.site)}${s.site.status ? ` (${LOT_STATUS[s.site.status].label.toLowerCase()})` : ''}` : `${e.terrain.name} (${e.terrain.kind.toLowerCase()})`,
    `terreno ${e.lot.size} (${e.lot.area.toLocaleString('pt-BR')} m²${e.lot.real ? '' : ', lote-padrão'}), ${e.lot.fit.label.toLowerCase()}`,
    `${e.model.name}, ${e.model.built} m²`,
    `silhueta ${e.silhouette.name}`,
    `fachada ${e.cladding.name}, cobertura ${e.roof.name}, ${named('pedra', e.stone.name)}`,
    `esquadrias ${e.frame.name} com ${named('vidro', e.glass.name)}`,
    tech.length ? `tecnologia: ${tech.join(', ')}` : 'sem opcionais de tecnologia',
    `${e.landscape.name}, LED ${e.led.name}`,
    `identidade "${s.brandName}" ${s.brandColor}`,
    `código ${buildCode(s)}`,
  ].join(' · ')
}

/* ---------------- compartilhamento por URL (?chale=) ---------------- */


export function shareUrl(s: ChaletState, base = typeof window === 'undefined' ? 'https://modularswiss.com.br/' : window.location.href) {
  const data = [...KEYS.map((k) => s[k]), s.site ? packLot(s.site) : null]
  const url = new URL(base)
  url.search = ''
  if (s.terrain !== CHALET_DEFAULT.terrain) url.searchParams.set('planta', s.terrain)
  url.searchParams.set('chale', b64(data))
  url.hash = 'configurador'
  return url.toString()
}

/**
 * Lê e VALIDA o projeto da URL — nunca confia no conteúdo. Aceita:
 * - ?chale= (atual, com terreno; e o formato anterior, sem o lote);
 * - ?estudo= dos estudos por módulos enviados antes da unificação: aproveita o terreno;
 * - ?planta=bougainville|alto-bellevue|proprio.
 */
function readUrl(): Partial<ChaletState> {
  if (typeof window === 'undefined') return {}
  const out: Partial<ChaletState> = {}
  const planta = readParam('planta')
  if (isTerrain(planta)) out.terrain = planta
  try {
    const legacy = readParam('estudo')
    if (legacy) {
      const v = unb64(legacy)
      const site = Array.isArray(v) ? unpackLot(v[7]) : null
      if (site) Object.assign(out, { site, terrain: site.own ? OWN_LOT : site.dev })
    }
    const raw = readParam('chale')
    if (!raw) return out
    const data = unb64(raw)
    if (!Array.isArray(data) || (data.length !== KEYS.length && data.length !== KEYS.length + 1)) return out
    const v = Object.fromEntries(KEYS.map((k, i) => [k, data[i]])) as Record<string, unknown>
    const ok = (list: { id: string }[], x: unknown) => typeof x === 'string' && list.some((o) => o.id === x)
    if (isTerrain(v.terrain)) out.terrain = v.terrain
    const site = data.length > KEYS.length ? unpackLot(data[KEYS.length]) : null
    // coerência: o lote pertence ao terreno do link
    if (site && (site.own ? out.terrain === OWN_LOT : site.dev === out.terrain)) out.site = site
    // coerência: modelo e silhueta precisam pertencer à mesma linha
    const mdl = ALL_MODELS.find((m) => m.id === v.model)
    if (mdl) {
      out.line = mdl.line
      out.model = mdl.id
      const sil = SILHOUETTES.find((x) => x.id === v.silhouette && x.line === mdl.line)
      out.silhouette = sil ? sil.id : SILHOUETTES.find((x) => x.line === mdl.line)!.id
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
    return out
  }
}

export function sanitizeBrand(s: string) {
  return s.replace(/[^\p{L}\p{N} &'.\-·]/gu, '').slice(0, 22)
}

export function monogram(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (!parts.length) return 'MS'
  return (parts.length > 1 ? parts[0][0] + parts[parts.length - 1][0] : parts[0].slice(0, 2)).toUpperCase()
}
