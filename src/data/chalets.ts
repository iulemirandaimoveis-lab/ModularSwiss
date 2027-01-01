/**
 * Atelier Modular Swiss — Linhas Quadrados e Chalés, por empreendimento.
 * A quantidade de lotes e a metragem de cada lote vêm do MAPA REAL de cada empreendimento.
 * Programas e áreas extraídos das pranchas comerciais (Bougainvillea · Garanhuns-PE).
 * Preços, prazos e acréscimos são ILUSTRATIVOS e precisam de validação técnica/comercial.
 */
import { POOL_BY_LOTS, SOLAR_BY_LOTS } from './pricing'

export type LineId = 'quadrado' | 'chale'
export type DevelopmentId = 'bougainville' | 'alto-bellevue'
/** onde a casa será construída: um empreendimento ou o terreno do próprio cliente */
export type TerrainId = DevelopmentId | 'proprio'
export type ChaletModelId = 'refugio' | 'ampliado' | 'resort' | 'q-padrao' | 'q-dupla' | 'q-esquina'
export type LotCount = 1 | 2 | 4
export type SilhouetteId = 'alpino' | 'nordico' | 'assimetrico' | 'balanco' | 'patio' | 'escalonado'
export type CladdingId = 'freijo' | 'carvalho' | 'cumaru' | 'carbonizada'
export type RoofId = 'grafite' | 'zinco' | 'cobre'
export type StoneId = 'regional' | 'basalto' | 'quartzito'
export type FrameId = 'preto' | 'bronze' | 'champagne'
export type GlassId = 'lowe' | 'acustico' | 'eletrocromico'
export type TechId = 'solar' | 'automacao' | 'piscina' | 'lareira' | 'wellness' | 'firepit' | 'agua' | 'climatizacao' | 'ev'
export type LandscapeId = 'altitude' | 'tropical'
export type LedId = '2700' | '3000' | '4000'
export type MoodId = 'day' | 'golden' | 'blue' | 'night'

export interface Development {
  id: DevelopmentId
  name: string
  kind: string
  city: string
  /** dimensões do lote-padrão conforme mapa (m): base do estudo até a escolha de um lote real */
  lot: { w: number; d: number }
  /** a metragem do lote-padrão é a do mapa oficial (e não uma mediana)? */
  verified: boolean
  note: string
}

export const DEVELOPMENTS: Development[] = [
  {
    id: 'bougainville',
    name: 'Bougainvillea',
    kind: 'Loteamento aberto',
    city: 'Garanhuns, PE',
    lot: { w: 10, d: 20 },
    verified: true,
    note: 'Lotes de 10 × 20 m: cada projeto ocupa 1, 2 ou 4 lotes vizinhos da mesma quadra.',
  },
  {
    id: 'alto-bellevue',
    name: 'Alto Bellevue',
    kind: 'Condomínio fechado',
    city: 'Garanhuns, PE',
    // lote mediano da planta de parcelamento (public/data/alto-bellevue-lotes.json · 383 lotes)
    lot: { w: 14, d: 25 },
    // lote mediano: a medida exata depende do lote escolhido no mapa
    verified: false,
    note: 'Lotes de 290 a 900 m² na planta de parcelamento. Até a escolha no mapa, o estudo usa o lote mediano, de cerca de 14 × 25 m.',
  },
]

export const LINES: { id: LineId; name: string; detail: string }[] = [
  { id: 'quadrado', name: 'Quadrados', detail: 'Volumes ortogonais, coberturas planas, balanços estruturais.' },
  { id: 'chale', name: 'Chalés', detail: 'Design alpino, pé-direito duplo e fachada de vidro até a cumeeira.' },
]

export interface ChaletModel {
  id: ChaletModelId
  line: LineId
  code: string
  name: string
  tagline: string
  lots: 1 | 2 | 4
  lotSize: string
  lotArea: number
  /** null = não informado nas pranchas (a validar) */
  ground: number | null
  upper: number | null
  upperLabel: string
  built: number
  /** áreas externas (deck/gourmet) */
  deck: number
  pool: number
  suites: number
  /** os quartos do modelo são dormitórios (não suítes) — Residência Padrão */
  bedrooms?: true
  height: number | null
  program: string[]
  /** itens de tecnologia já incluídos de série */
  included: TechId[]
  /** R$/m² base ilustrativo (área construída) */
  basePerM2: number
  baseWeeks: number
  /** dimensões do volume principal (A-frame) e das alas — metros */
  geo: { frameW: number; frameL: number; wings: { w: number; l: number }[]; pool: [number, number] }
}

export const CHALET_MODELS: ChaletModel[] = [
  {
    id: 'refugio',
    line: 'chale',
    code: 'CH1',
    name: 'Chalé Refúgio',
    tagline: 'Casa individual',
    lots: 1,
    lotSize: '10 × 20 m',
    lotArea: 200,
    ground: 54,
    upper: 18,
    upperLabel: 'Mezanino',
    built: 72,
    deck: 24,
    pool: 10,
    suites: 1,
    height: 6.5,
    program: ['1 suíte com closet', 'Living integrado com cozinha gourmet', 'Mezanino home office', 'Deck com piscina (opcional)'],
    included: [],
    basePerM2: 7900,
    baseWeeks: 16,
    geo: { frameW: 7, frameL: 9, wings: [], pool: [2.2, 4.6] },
  },
  {
    id: 'ampliado',
    line: 'chale',
    code: 'CH2',
    name: 'Chalé Ampliado',
    tagline: 'Casa ampliada',
    lots: 2,
    lotSize: '20 × 20 m',
    lotArea: 400,
    ground: 95,
    upper: 43,
    upperLabel: 'Mezanino',
    built: 138,
    deck: 46,
    pool: 24,
    suites: 2,
    height: 7.5,
    program: ['2 suítes (1 master com closet)', 'Living com pé-direito duplo e lareira', 'Área gourmet com churrasqueira', 'Mezanino: home office e sala multiuso', 'Piscina 3 × 8 m com deck e solário'],
    included: ['piscina', 'lareira'],
    basePerM2: 7600,
    baseWeeks: 20,
    geo: { frameW: 10, frameL: 10, wings: [{ w: 5, l: 8 }, { w: 5, l: 8 }], pool: [3, 8] },
  },
  {
    id: 'resort',
    line: 'chale',
    code: 'CH4',
    name: 'Chalé Resort',
    tagline: 'Resort particular',
    lots: 4,
    lotSize: '40 × 20 m',
    lotArea: 800,
    ground: 186,
    upper: 100,
    upperLabel: 'Pavimento superior',
    built: 286,
    deck: 68,
    pool: 60,
    suites: 4,
    height: 7.5,
    program: ['4 suítes (1 master com closet e banheira)', 'Living com pé-direito duplo e lareira', 'Home theater e academia privativa', 'Sauna e SPA para 6 pessoas', 'Piscina de borda infinita ≈ 60 m²', 'Pavimento superior: suíte master e home office', 'Brises em madeira termotratada'],
    included: ['piscina', 'lareira', 'wellness'],
    basePerM2: 7400,
    baseWeeks: 26,
    geo: { frameW: 10, frameL: 12, wings: [{ w: 15, l: 10 }, { w: 15, l: 10 }], pool: [4, 15] },
  },
]

/**
 * Linha Quadrados = tipologias Bougainvillea (src/data/content.ts → TYPOLOGIES).
 * Divisão térreo/superior não consta nas pranchas: fica como "a validar".
 */
export const QUADRADO_MODELS: ChaletModel[] = [
  {
    id: 'q-padrao',
    line: 'quadrado',
    code: 'QD1',
    name: 'Residência Padrão',
    tagline: 'Dois pavimentos',
    lots: 1,
    lotSize: '10 × 20 m',
    lotArea: 200,
    ground: null,
    upper: null,
    upperLabel: 'Pavimento superior',
    built: 128,
    deck: 22,
    pool: 10,
    suites: 3,
    bedrooms: true,
    height: null,
    program: ['3 dormitórios', 'Living integrado', 'Área gourmet', 'Piscina privativa', 'Jardim', '2 vagas'],
    included: ['piscina'],
    basePerM2: 6900,
    baseWeeks: 16,
    geo: { frameW: 8, frameL: 10, wings: [], pool: [2.2, 4.6] },
  },
  {
    id: 'q-dupla',
    line: 'quadrado',
    code: 'QD2',
    name: 'Residência Dupla',
    tagline: 'Volume superior em balanço',
    lots: 2,
    lotSize: '20 × 20 m',
    lotArea: 400,
    ground: null,
    upper: null,
    upperLabel: 'Pavimento superior',
    built: 265,
    deck: 40,
    pool: 24,
    suites: 4,
    height: null,
    program: ['4 suítes', 'Piscina privativa', 'Área gourmet', 'Home office', 'Jardim amplo', '3 vagas'],
    included: ['piscina'],
    basePerM2: 6700,
    baseWeeks: 20,
    geo: { frameW: 17, frameL: 11, wings: [], pool: [3, 8] },
  },
  {
    id: 'q-esquina',
    line: 'quadrado',
    code: 'QD4',
    name: 'Residência Esquina',
    tagline: 'Terreno de esquina',
    lots: 4,
    lotSize: '40 × 20 m',
    lotArea: 800,
    ground: null,
    upper: null,
    upperLabel: 'Pavimento superior',
    built: 420,
    deck: 70,
    pool: 40,
    suites: 5,
    height: null,
    program: ['5 suítes', 'Piscina privativa', 'Espaço wellness', 'Adega', 'Jardim integrado', '4 vagas'],
    included: ['piscina', 'wellness'],
    basePerM2: 6500,
    baseWeeks: 24,
    geo: { frameW: 30, frameL: 12, wings: [], pool: [4, 10] },
  },
]

/** "2 suítes", "3 dormitórios": o mesmo rótulo em toda a interface */
export const roomsText = (m: Pick<ChaletModel, 'suites' | 'bedrooms'>) =>
  m.bedrooms ? `${m.suites} dormitório${m.suites > 1 ? 's' : ''}` : `${m.suites} suíte${m.suites > 1 ? 's' : ''}`
export const roomsLabel = (m: Pick<ChaletModel, 'bedrooms'>) => (m.bedrooms ? 'Dormitórios' : 'Suítes')

export const ALL_MODELS: ChaletModel[] = [...QUADRADO_MODELS, ...CHALET_MODELS]

export const modelFor = (line: LineId, lots: LotCount) =>
  ALL_MODELS.find((m) => m.line === line && m.lots === lots)!

/**
 * Terreno mínimo de cada projeto (testada × profundidade, m): a implantação de referência das pranchas,
 * em lotes de 10 × 20 m. Vale para qualquer terreno — empreendimento ou próprio.
 */
export const modelNeed = (m: Pick<ChaletModel, 'lots'>) => ({ w: m.lots * 10, d: 20, area: m.lots * 200 })

export interface Silhouette {
  id: SilhouetteId
  line: LineId
  name: string
  detail: string
  /** altura do oitão lateral (m) */
  knee: number
  /** posição da cumeeira: -0.5…0.5 da largura */
  ridge: number
  perM2: number
  weeks: number
}

export const SILHOUETTES: Silhouette[] = [
  { id: 'alpino', line: 'chale', name: 'A-frame Alpino', detail: 'Duas águas a 60°, o telhado é a própria parede. Ícone da linha.', knee: 0.5, ridge: 0, perM2: 0, weeks: 0 },
  { id: 'nordico', line: 'chale', name: 'Nórdico', detail: 'Empenas sobre paredes de 2,4 m: mais área útil nas laterais.', knee: 2.4, ridge: 0, perM2: 180, weeks: 0 },
  { id: 'assimetrico', line: 'chale', name: 'Assimétrico', detail: 'Cumeeira deslocada e água longa até o deck. Gesto autoral.', knee: 1.2, ridge: 0.22, perM2: 360, weeks: 1 },
  { id: 'balanco', line: 'quadrado', name: 'Balanço frontal', detail: 'Pavimento superior avança 2,4 m sobre o deck. Assinatura estrutural do sistema.', knee: 0, ridge: 0, perM2: 0, weeks: 0 },
  { id: 'patio', line: 'quadrado', name: 'Pátio em L', detail: 'Térreo abraça um pátio-jardim; superior sobre a ala íntima.', knee: 0, ridge: 0, perM2: 220, weeks: 1 },
  { id: 'escalonado', line: 'quadrado', name: 'Escalonado', detail: 'Volumes deslocados com terraço-jardim na cobertura do térreo.', knee: 0, ridge: 0, perM2: 340, weeks: 1 },
]

export interface Swatched<T extends string> {
  id: T
  name: string
  detail: string
  color: string
  /** cor secundária da amostra / do veio */
  color2: string
  perM2?: number
  fixed?: number
  weeks?: number
  roughness?: number
  metalness?: number
}

export const CLADDINGS: Swatched<CladdingId>[] = [
  { id: 'freijo', name: 'Freijó termotratado', detail: 'Ripas de madeira tratadas no calor para durar mais. Cor de mel.', color: '#B9834F', color2: '#8E5F35' },
  { id: 'carvalho', name: 'Carvalho defumado', detail: 'Madeira europeia escurecida. Cor de café.', color: '#6E4C34', color2: '#4D3322', perM2: 260 },
  { id: 'cumaru', name: 'Cumaru natural', detail: 'Madeira muito dura. Está entre as que mais duram.', color: '#9A5D37', color2: '#72401F', perM2: 390 },
  { id: 'carbonizada', name: 'Shou Sugi Ban', detail: 'Madeira queimada por fora, à mão, técnica japonesa. Preta e protegida.', color: '#2A2522', color2: '#0F0D0C', perM2: 540, weeks: 1 },
]

export const ROOFS: Swatched<RoofId>[] = [
  { id: 'grafite', name: 'Metal grafite', detail: 'Chapas de aço encaixadas, sem parafuso por cima: não vaza.', color: '#2A2C2F', color2: '#1A1B1D', metalness: 0.55, roughness: 0.42 },
  { id: 'zinco', name: 'Zinco titânio', detail: 'Metal que se protege sozinho. Dura mais de 80 anos.', color: '#7C8187', color2: '#5D6166', perM2: 210, metalness: 0.7, roughness: 0.35 },
  { id: 'cobre', name: 'Cobre pré-oxidado', detail: 'Começa marrom e muda de cor com os anos.', color: '#7A4A30', color2: '#5A321E', perM2: 460, weeks: 1, metalness: 0.8, roughness: 0.3 },
]

export const STONES: Swatched<StoneId>[] = [
  { id: 'regional', name: 'Pedra regional', detail: 'Pedra da região, em pedaços, encaixada à mão.', color: '#9C9184', color2: '#6E665D' },
  { id: 'basalto', name: 'Basalto escuro', detail: 'Placas escuras e lisas, quase sem emenda.', color: '#46443F', color2: '#2D2C29', fixed: 18000 },
  { id: 'quartzito', name: 'Quartzito claro', detail: 'Pedra clara que brilha com a luz.', color: '#D3CBBD', color2: '#ACA394', fixed: 26000 },
]

export const FRAMES: Swatched<FrameId>[] = [
  { id: 'preto', name: 'Preto fosco', detail: 'Alumínio que barra o frio e o calor. Acabamento fosco.', color: '#141414', color2: '#000000', metalness: 0.4, roughness: 0.5 },
  { id: 'bronze', name: 'Bronze anodizado', detail: 'Alumínio cor de bronze, combina com a madeira.', color: '#4E3B2A', color2: '#2F2318', perM2: 120, metalness: 0.75, roughness: 0.35 },
  { id: 'champagne', name: 'Champagne', detail: 'Alumínio dourado claro, visual leve.', color: '#B5A27F', color2: '#8C7B5C', perM2: 120, metalness: 0.75, roughness: 0.3 },
]

export const GLASSES: Swatched<GlassId>[] = [
  { id: 'lowe', name: 'Vidro de proteção solar', detail: 'Deixa a luz entrar e segura o calor do sol. Já incluso.', color: '#9FB6BF', color2: '#6E8C97' },
  { id: 'acustico', name: 'Vidro antirruído', detail: 'Vidro duplo que corta o barulho de fora (−42 dB).', color: '#93AAB5', color2: '#5E7A86', perM2: 190 },
  { id: 'eletrocromico', name: 'Vidro que escurece', detail: 'Escurece com um toque no celular, sem cortina.', color: '#5B7388', color2: '#2E4458', perM2: 640, weeks: 2 },
]

export interface TechOption {
  id: TechId
  name: string
  detail: string
  /** valor fixo por modelo [refugio, ampliado, resort] */
  /** preço por composição [1, 2, 4 lotes]; zerado no orçamento quando o modelo já inclui o item */
  price: [number, number, number]
  weeks?: number
  /** aparece na cena 3D */
  visual?: boolean
  spec: [string, string, string]
}

export const TECH: TechOption[] = [
  { id: 'solar', name: 'Energia solar', detail: 'Placas pretas no telhado que geram a sua energia.', price: [SOLAR_BY_LOTS[0], SOLAR_BY_LOTS[1], SOLAR_BY_LOTS[2]], visual: true, spec: ['4,4 kWp', '8,8 kWp', '17,6 kWp'] },
  { id: 'automacao', name: 'Casa automática', detail: 'Luz, ar, cortinas e alarme pelo celular.', price: [38000, 64000, 118000], spec: ['12 circuitos', '24 circuitos', '48 circuitos'] },
  { id: 'piscina', name: 'Piscina aquecida', detail: 'Borda infinita, água quentinha e luz embaixo d’água.', price: [POOL_BY_LOTS[0], POOL_BY_LOTS[1], POOL_BY_LOTS[2]], visual: true, weeks: 1, spec: ['2,2 × 4,6 m', '3 × 8 m', '4 × 15 m'] },
  { id: 'lareira', name: 'Lareira suspensa', detail: 'Lareira pendurada, com chaminé de pedra.', price: [42000, 56000, 68000], visual: true, spec: ['Frontal', 'Dupla face', 'Dupla face'] },
  { id: 'wellness', name: 'Sauna & SPA', detail: 'Sauna de madeira e banheira de hidromassagem.', price: [96000, 118000, 142000], visual: true, weeks: 1, spec: ['Sauna 2 pessoas', 'Sauna + spa', 'Sauna + spa 6 p.'] },
  { id: 'firepit', name: 'Fogo de chão', detail: 'Roda de fogo a gás com sofá em volta.', price: [24000, 28000, 34000], visual: true, spec: ['Ø 0,9 m', 'Ø 1,2 m', 'Ø 1,5 m'] },
  { id: 'climatizacao', name: 'Piso aquecido + ar central', detail: 'Chão quentinho e ar-condicionado para as noites frias de Garanhuns.', price: [36000, 62000, 128000], spec: ['3 zonas', '6 zonas', '12 zonas'] },
  { id: 'agua', name: 'Água da chuva', detail: 'Guarda a chuva para regar o jardim e usar na descarga.', price: [14000, 19000, 28000], spec: ['5 m³', '10 m³', '20 m³'] },
  { id: 'ev', name: 'Carregador de carro elétrico', detail: 'Carrega o carro com a energia do sol.', price: [9000, 9000, 14000], spec: ['1 ponto', '1 ponto', '2 pontos'] },
]

export const LANDSCAPES: { id: LandscapeId; name: string; detail: string; fixed: number }[] = [
  { id: 'altitude', name: 'Jardim de altitude', detail: 'Pinheiros, hortênsias e capim: a cara da serra de Garanhuns.', fixed: 0 },
  { id: 'tropical', name: 'Jardim tropical', detail: 'Palmeiras, bromélias e folhas grandes, com luz no chão.', fixed: 12000 },
]

export const LEDS: { id: LedId; name: string; color: string }[] = [
  { id: '2700', name: 'Bem quente · âmbar', color: '#FFB46B' },
  { id: '3000', name: 'Quente · aconchego', color: '#FFC994' },
  { id: '4000', name: 'Neutra · branca', color: '#FFE6CC' },
]

export const BRAND_ACCENTS = [
  { name: 'Floresta', color: '#2E4B3F' },
  { name: 'Suíço', color: '#B71C1C' },
  { name: 'Latão', color: '#B08D57' },
  { name: 'Grafite', color: '#4B4F52' },
  { name: 'Lago', color: '#1F4E5F' },
]

export const MOODS: { id: MoodId; name: string }[] = [
  { id: 'day', name: 'Dia' },
  { id: 'golden', name: 'Pôr do sol' },
  { id: 'blue', name: 'Anoitecer' },
  { id: 'night', name: 'Noite' },
]

export { DECK_PER_M2 as CHALET_DECK_PER_M2, SITE_WORKS as CHALET_SITE_WORKS } from './pricing'

export const CHALET_STEPS = [
  { id: 'modelo', label: 'Projeto' },
  { id: 'silhueta', label: 'Formato' },
  { id: 'envelope', label: 'Materiais' },
  { id: 'esquadrias', label: 'Janelas' },
  { id: 'tecnologia', label: 'Conforto' },
  { id: 'identidade', label: 'Nome e cor' },
  { id: 'ficha', label: 'Resumo' },
] as const

export type ChaletStepId = (typeof CHALET_STEPS)[number]['id']

/** camadas do sistema construtivo (vista explodida) */
export const CHALET_LAYERS = [
  { id: 'base', name: '1 · Base de aço', detail: 'Bem nivelada no terreno. Não enferruja.' },
  { id: 'estrutura', name: '2 · Esqueleto', detail: 'Vigas de aço e madeira que seguram tudo' },
  { id: 'envelope', name: '3 · Paredes', detail: 'Madeira maciça contra frio, calor e barulho' },
  { id: 'cobertura', name: '4 · Telhado', detail: 'Chapas de metal sem furos: não vaza' },
] as const

export type LayerId = (typeof CHALET_LAYERS)[number]['id']
