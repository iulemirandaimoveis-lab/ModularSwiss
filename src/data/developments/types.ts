/**
 * Modelo de dados dos empreendimentos (loteamentos) operados pela Modular Swiss.
 *
 * Cada loteamento é um arquivo em `src/data/developments/<slug>.ts` que exporta
 * um `Development`. Registrar o arquivo em `index.ts` é o único passo necessário
 * para ele aparecer no site (portfólio, seletor, mapa de lotes e formulário).
 */

export interface Shot {
  src: string
  alt: string
  w: number
  h: number
}

/** Ciclo operacional do loteamento na Modular Swiss */
export type DevelopmentStatus =
  | 'prospeccao' // área em análise / negociação com loteador
  | 'pre-lancamento' // projeto aprovado, captação de interessados
  | 'lancamento' // vendas abertas
  | 'em-obras' // produção e montagem em andamento
  | 'entregue'

export const DEVELOPMENT_STATUS_LABEL: Record<DevelopmentStatus, string> = {
  prospeccao: 'Em prospecção',
  'pre-lancamento': 'Pré-lançamento',
  lancamento: 'Lançamento',
  'em-obras': 'Em obras',
  entregue: 'Entregue',
}

/** Situação comercial do lote. A fonte da verdade é o comercial — o site apenas espelha. */
export type LotStatus = 'disponivel' | 'reservado' | 'vendido' | 'em-obra' | 'indisponivel'

export const LOT_STATUS_LABEL: Record<LotStatus, string> = {
  disponivel: 'Disponível',
  reservado: 'Reservado',
  vendido: 'Vendido',
  'em-obra': 'Em obra',
  indisponivel: 'Indisponível',
}

/**
 * Regra de implantação da tipologia: quantos lotes contíguos (mesma quadra,
 * mesma frente) ela ocupa e se exige lote de esquina.
 */
export interface FitRule {
  lots: number
  corner?: boolean
}

export interface Typology {
  id: string
  code: string
  name: string
  lot: string
  lotArea: number
  builtArea: number
  bedrooms: string
  baths: number
  parking: number
  highlights: string[]
  fit: FitRule
  cover: Shot
  thumb: Shot
  gallery: Shot[]
}

/** Ponto [x, y] no sistema de coordenadas do mapa (recomendado: metros) */
export type Point = [number, number]

export interface Lot {
  /** identificador único dentro do empreendimento, ex.: "A-07" */
  id: string
  block: string
  number: number
  /** polígono do lote — pode vir direto do CAD/planta de parcelamento */
  shape: Point[]
  area: number
  /** testada (frente) em metros */
  front: number
  street: string
  corner?: boolean
  status: LotStatus
  /** ordem na frente da quadra, para calcular lotes contíguos */
  row: string
  col: number
}

export interface MapStreet {
  name: string
  shape: Point[]
  label: { at: Point; rotate?: number }
}

export interface SiteMap {
  /** viewBox do SVG: [x, y, largura, altura] */
  viewBox: [number, number, number, number]
  streets: MapStreet[]
  /** áreas verdes, praças, portaria etc. */
  features?: { name: string; shape: Point[]; kind: 'verde' | 'equipamento' }[]
  lots: Lot[]
  /**
   * Referência espacial. As coordenadas são SEMPRE em metros (nunca pixels),
   * num plano local cuja origem é o canto superior esquerdo do desenho.
   * `geo` ancora esse plano em WGS84 quando houver levantamento topográfico;
   * sem ele, o mapa não deve ser tratado como dado geográfico.
   */
  units: 'm'
  geo?: {
    /** [latitude, longitude] da origem (0,0) do desenho */
    origin: [number, number]
    /** rotação, em graus, do eixo Y do desenho em relação ao norte verdadeiro */
    rotation: number
    /** origem do dado, ex.: "Levantamento planialtimétrico 2026 · SIRGAS 2000" */
    source: string
  }
  /**
   * Azimute do norte no desenho (graus, horário a partir do topo).
   * Só preencher com dado confiável — a rosa dos ventos aparece apenas quando definido.
   */
  north?: number
  /** origem do desenho — deixa explícito se é esquemático ou planta oficial */
  source: 'esquematico' | 'planta-aprovada'
  note?: string
}

export interface Development {
  slug: string
  name: string
  city: string
  state: string
  nickname?: string
  claim: string
  summary: string
  status: DevelopmentStatus
  /** fase/etapa operacional exibida no portfólio, ex.: "Fase 1 · Quadra A" */
  phase?: string
  /** empreendimento prioritário da operação — abre selecionado */
  focus?: boolean
  /** ordem no portfólio (menor primeiro) */
  order: number
  address: string
  optionals: string[]
  typologies: Typology[]
  map?: SiteMap
  media: {
    hero: Shot
    implantation?: Shot
    block?: Shot
  }
  disclaimer: string
}
