/**
 * Fonte única de conteúdo do site.
 * Todos os números comerciais são ILUSTRATIVOS e devem ser validados
 * pelo time técnico/comercial antes de publicação definitiva.
 */

export type ModuleKind = 'core' | 'living' | 'suite' | 'studio' | 'deck'

export interface ModuleType {
  kind: ModuleKind
  name: string
  description: string
  /** largura do módulo em metros (eixo X). Profundidade padrão = MODULE_DEPTH */
  width: number
  /** área conta como construída (deck não conta) */
  built: boolean
  min: number
  max: number
}

export const MODULE_DEPTH = 6
export const MODULE_HEIGHT = 3.1

export const MODULE_TYPES: ModuleType[] = [
  { kind: 'core', name: 'Core', description: 'Cozinha, lavanderia e banho técnico. O coração hidráulico da casa.', width: 3, built: true, min: 1, max: 2 },
  { kind: 'living', name: 'Living', description: 'Estar e jantar integrados, pé-direito livre e fachada de vidro.', width: 6, built: true, min: 0, max: 3 },
  { kind: 'suite', name: 'Suíte', description: 'Dormitório com banho privativo e marcenaria embutida.', width: 4.5, built: true, min: 0, max: 4 },
  { kind: 'studio', name: 'Studio', description: 'Home office, ateliê ou unidade de locação independente.', width: 3, built: true, min: 0, max: 3 },
  { kind: 'deck', name: 'Deck', description: 'Varanda coberta em madeira certificada — área externa.', width: 3, built: false, min: 0, max: 3 },
]

export type FinishId = 'alpine' | 'graphite' | 'beton'

export interface Finish {
  id: FinishId
  name: string
  tier: string
  description: string
  /** R$/m² ilustrativo, área construída */
  pricePerM2: number
  panel: string
  frame: string
  accent: string
  swatch: [string, string]
}

export const FINISHES: Finish[] = [
  {
    id: 'alpine',
    name: 'Alpine',
    tier: 'Essencial',
    description: 'Fachada ventilada em madeira termotratada, caixilhos pretos.',
    pricePerM2: 5200,
    panel: '#C9A27A',
    frame: '#151515',
    accent: '#E1251B',
    swatch: ['#C9A27A', '#151515'],
  },
  {
    id: 'graphite',
    name: 'Graphite',
    tier: 'Premium',
    description: 'Painéis compósitos grafite, esquadrias de alumínio com ruptura térmica.',
    pricePerM2: 6600,
    panel: '#2E2F31',
    frame: '#0B0B0B',
    accent: '#E1251B',
    swatch: ['#2E2F31', '#8C8C8C'],
  },
  {
    id: 'beton',
    name: 'Béton',
    tier: 'Signature',
    description: 'Placas cimentícias de grande formato e detalhes em aço corten.',
    pricePerM2: 8100,
    panel: '#D8D3CA',
    frame: '#3A3A3A',
    accent: '#B5532E',
    swatch: ['#D8D3CA', '#B5532E'],
  },
]

export const DECK_PRICE_PER_M2 = 1900
/** fundação, transporte, içamento e ligações (percentual sobre o total) */
export const SITE_WORKS_FACTOR = 0.09

export const STATS = [
  { value: 120, suffix: ' dias', label: 'do contrato às chaves, em projetos residenciais padrão' },
  { value: 85, suffix: '%', label: 'da obra executada em fábrica, sob controle de qualidade' },
  { value: 70, suffix: '%', label: 'menos resíduo de obra frente à construção convencional' },
  { value: 50, suffix: ' anos', label: 'de vida útil de projeto para a estrutura metálica' },
]

export const PROCESS = [
  {
    n: '01',
    title: 'Projeto',
    time: 'Semanas 1–3',
    text: 'Estudo de viabilidade do terreno, implantação, programa de necessidades e projeto executivo coordenado em BIM.',
  },
  {
    n: '02',
    title: 'Engenharia',
    time: 'Semanas 3–5',
    text: 'Cálculo estrutural, instalações e aprovação legal. Cada peça recebe código e rastreabilidade de fabricação.',
  },
  {
    n: '03',
    title: 'Fábrica',
    time: 'Semanas 5–12',
    text: 'Módulos montados em linha, com estrutura, instalações, esquadrias e acabamentos. Enquanto isso, a fundação é executada no terreno.',
  },
  {
    n: '04',
    title: 'Logística',
    time: 'Semana 13',
    text: 'Transporte rodoviário planejado e içamento por guindaste. Cada módulo chega protegido e pronto para acoplamento.',
  },
  {
    n: '05',
    title: 'Montagem',
    time: 'Semanas 14–17',
    text: 'Acoplamento, ligações e vistoria final. Obra limpa, silenciosa e com mínimo impacto na vizinhança.',
  },
]

export const MODELS = [
  {
    id: 'alp-54',
    name: 'Alp 54',
    tagline: 'Refúgio compacto',
    area: 54,
    rooms: '1 suíte · living · core',
    modules: 3,
    from: 'R$ 310 mil',
    use: 'Casa de campo, unidade de locação, hospedagem boutique',
    composition: ['core', 'living', 'suite'] as ModuleKind[],
  },
  {
    id: 'lago-99',
    name: 'Lago 99',
    tagline: 'Residência familiar',
    area: 99,
    rooms: '2 suítes · living · studio',
    modules: 5,
    from: 'R$ 640 mil',
    use: 'Residência principal em condomínio ou lote urbano',
    composition: ['core', 'living', 'suite', 'suite', 'studio'] as ModuleKind[],
  },
  {
    id: 'matter-144',
    name: 'Matter 144',
    tagline: 'Dois pavimentos',
    area: 144,
    rooms: '3 suítes · 2 livings · core',
    modules: 7,
    from: 'R$ 1,05 mi',
    use: 'Residência de alto padrão com balanço estrutural',
    composition: ['core', 'living', 'living', 'suite', 'suite', 'suite', 'deck'] as ModuleKind[],
  },
]

export const TECHNOLOGY = [
  {
    title: 'Estrutura metálica galvanizada',
    text: 'Perfis de aço galvanizado a fogo, dimensionados para transporte, içamento e empilhamento em até três pavimentos.',
    metric: 'até 3 pav.',
  },
  {
    title: 'Envelope de alto desempenho',
    text: 'Fachada ventilada, isolamento contínuo em lã mineral e esquadrias com vidro duplo. Conforto térmico e acústico mensurável.',
    metric: 'vidro duplo',
  },
  {
    title: 'Instalações pré-testadas',
    text: 'Elétrica, hidráulica e dados executadas e testadas em fábrica, com laudos por módulo antes do embarque.',
    metric: '100% testado',
  },
  {
    title: 'Pronto para energia limpa',
    text: 'Cobertura dimensionada para fotovoltaica, preparação para bomba de calor, carregador veicular e automação.',
    metric: 'solar-ready',
  },
]

export const COMPARISON = [
  { label: 'Prazo total típico', modular: '4 a 6 meses', conventional: '12 a 24 meses' },
  { label: 'Previsibilidade de custo', modular: 'Preço fechado por escopo', conventional: 'Sujeito a aditivos' },
  { label: 'Dependência de clima', modular: 'Mínima — produção em fábrica', conventional: 'Alta' },
  { label: 'Resíduo no canteiro', modular: 'Reduzido', conventional: 'Elevado' },
  { label: 'Controle de qualidade', modular: 'Checklists por módulo', conventional: 'Variável por equipe' },
  { label: 'Retorno para investidor', modular: 'Receita antecipada', conventional: 'Capital imobilizado por mais tempo' },
]

export const SEGMENTS = [
  {
    title: 'Residencial',
    text: 'Casas de alto padrão em condomínio, campo ou litoral, com projeto autoral e entrega previsível.',
  },
  {
    title: 'Hospitalidade',
    text: 'Pousadas, glampings e hotéis boutique escaláveis por fases, com operação iniciando antes da conclusão total.',
  },
  {
    title: 'Incorporação',
    text: 'Multifamiliares de baixa altura e loteamentos com produto padronizado, menor exposição de caixa e giro mais rápido.',
  },
  {
    title: 'Corporativo',
    text: 'Escritórios de obra, estruturas de apoio e unidades remotas com padrão de acabamento institucional.',
  },
]

export const FAQ = [
  {
    q: 'Uma casa modular é tão durável quanto uma construção convencional?',
    a: 'Sim. A estrutura é dimensionada para esforços de transporte e içamento, que são superiores aos de uso. A vida útil de projeto da estrutura é equivalente à de uma edificação convencional bem executada, com manutenção previsível.',
  },
  {
    q: 'É possível financiar?',
    a: 'Edificações modulares com fundação definitiva e matrícula averbada podem ser financiadas como imóvel. A elegibilidade depende da instituição financeira e da regularização do terreno — orientamos o processo junto com o estudo técnico.',
  },
  {
    q: 'Preciso ter o terreno?',
    a: 'Para o estudo técnico, sim, ou ao menos uma área em análise. Avaliamos acesso de carreta e guindaste, topografia e legislação municipal antes de fechar escopo.',
  },
  {
    q: 'O projeto pode ser personalizado?',
    a: 'O sistema é modular, não padronizado. Combinação de módulos, implantação, fachadas, acabamentos e marcenaria são definidos por projeto, dentro de uma biblioteca técnica validada.',
  },
  {
    q: 'Os valores do configurador são uma proposta?',
    a: 'Não. São faixas ilustrativas para orientar a conversa inicial. A proposta formal considera terreno, fundação, logística, aprovações e especificações finais.',
  },
]
