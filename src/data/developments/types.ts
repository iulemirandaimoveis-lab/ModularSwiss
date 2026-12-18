/**
 * Modelo de dados dos empreendimentos (loteamentos) operados pela Modular Swiss.
 *
 * Cada loteamento é um arquivo em `src/data/developments/<slug>.ts` que exporta
 * um `Development`. Registrar o arquivo em `index.ts` é o único passo necessário
 * para ele aparecer no site (portfólio, seletor e formulário). A planta de lotes
 * (`plan`) é um JSON em `public/data/`.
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
  cover: Shot
  thumb: Shot
  gallery: Shot[]
}

/**
 * Planta do loteamento: arquivo JSON servido em `public/` (formato em `src/lib/lots.ts`).
 * Coordenadas SEMPRE em metros (nunca pixels), origem no canto superior esquerdo da planta.
 * É ela que alimenta a escolha de lotes do configurador e a implantação no motor 3D.
 */
export interface LotPlan {
  /** caminho público, ex.: "/data/bougainville-lotes.json" */
  src: string
  /** origem do dado: planta topográfica, levantamento, prefeitura etc. */
  source: string
  /** traçado reconstruído/aproximado ou planta aprovada e registrada */
  status: 'reconstruida' | 'registrada'
}

/**
 * Planilha comercial de disponibilidade (CSV publicado). Fonte da verdade do status de cada lote;
 * o site apenas exibe. Formato: docs/planilha-comercial.md.
 */
export interface LotInventory {
  /** URL do CSV publicado (Google Sheets: Arquivo → Compartilhar → Publicar na Web → CSV) */
  src: string
}

/** Número-chave do empreendimento (quadro de áreas da planta, lazer etc.) */
export interface Fact {
  label: string
  value: string
}

export interface Development {
  slug: string
  name: string
  city: string
  state: string
  nickname?: string
  /** tipo do empreendimento, ex.: "Loteamento aberto", "Condomínio fechado" */
  kind?: string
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
  /** tipologias Modular Swiss desenhadas para o loteamento (vazio: projeto sob medida no lote escolhido) */
  typologies: Typology[]
  /** números do empreendimento (ex.: quadro de áreas da planta aprovada) */
  facts?: Fact[]
  /** equipamentos de lazer do condomínio, com imagens do material do incorporador */
  amenities?: { title: string; items: string[]; gallery: Shot[] }
  plan?: LotPlan
  inventory?: LotInventory
  media: {
    hero: Shot
    implantation?: Shot
    block?: Shot
  }
  disclaimer: string
}
