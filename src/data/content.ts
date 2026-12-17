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
  { kind: 'living', name: 'Living', description: 'Estar e jantar integrados, pé-direito livre e fachada de vidro.', width: 6, built: true, min: 0, max: 4 },
  { kind: 'suite', name: 'Suíte', description: 'Dormitório com banho privativo e marcenaria embutida.', width: 4.5, built: true, min: 0, max: 6 },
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
  /** molduras/platibandas que emolduram cada volume */
  fascia: string
  /** revestimento principal das empenas e paredes cegas */
  cladding: string
  /** padrão do revestimento principal */
  claddingKind: 'stone' | 'wood' | 'board'
  /** ripados, forros e portas */
  wood: string
  /** caixilhos e montantes */
  frame: string
  swatch: [string, string, string]
}

/**
 * Linhas de fachada Modular Swiss — nomeadas por paisagens alpinas cuja
 * arquitetura inspira a materialidade de cada linha (independente do loteamento).
 * `tier` descreve a materialidade, não uma hierarquia: preço já diferencia as linhas.
 */
export const FINISHES: Finish[] = [
  {
    id: 'graphite',
    name: 'Engadin',
    tier: 'Pedra',
    description: 'Molduras grafite, porcelanato pedra em grande formato, ripado de madeira e caixilhos pretos — a solidez da pedra com o calor da madeira.',
    pricePerM2: 6600,
    fascia: '#2B2D2F',
    cladding: '#9C9C9A',
    claddingKind: 'stone',
    wood: '#8E5F3A',
    frame: '#121314',
    swatch: ['#2B2D2F', '#9C9C9A', '#8E5F3A'],
  },
  {
    id: 'alpine',
    name: 'Zermatt',
    tier: 'Madeira',
    description: 'Madeira tratada no calor por fora, molduras grafite e janelas pretas.',
    pricePerM2: 5200,
    fascia: '#232425',
    cladding: '#B5875C',
    claddingKind: 'wood',
    wood: '#B5875C',
    frame: '#151515',
    swatch: ['#B5875C', '#232425', '#151515'],
  },
  {
    id: 'beton',
    name: 'Basel',
    tier: 'Concreto',
    description: 'Placas cimentícias de grande formato, molduras em aço e detalhes em madeira.',
    pricePerM2: 8100,
    fascia: '#4A4B4C',
    cladding: '#D2CDC3',
    claddingKind: 'board',
    wood: '#7E5233',
    frame: '#2A2A2A',
    swatch: ['#D2CDC3', '#4A4B4C', '#7E5233'],
  },
]

export const DECK_PRICE_PER_M2 = 1900
/** itens de implantação — valores ILUSTRATIVOS */
export const GARAGE_PRICE_PER_SPACE = 42000
export const GARAGE_MAX = 3
/**
 * Recuos ILUSTRATIVOS para o estudo de implantação no lote real (m).
 * Validar com o Código de Obras/Plano Diretor de Garanhuns e o regulamento do loteamento.
 */
export const LOT_SETBACKS = { front: 4, side: 1.5, back: 2 }
/**
 * Índices urbanísticos ILUSTRATIVOS usados no estudo de viabilidade (taxa de ocupação máxima e
 * fração mínima permeável). Validar com o Plano Diretor de Garanhuns e o regulamento do loteamento.
 */
export const LOT_RULES = { maxOccupancy: 0.6, minPermeable: 0.2 }
export const POOL_PRICE = 98000
export const SOLAR_PRICE = 34000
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
    text: 'Estudamos o seu terreno, entendemos o que você precisa e desenhamos a casa inteira em 3D (BIM). Assim, nada é improvisado na obra.',
  },
  {
    n: '02',
    title: 'Engenharia',
    time: 'Semanas 3–5',
    text: 'Calculamos a estrutura, a parte elétrica e hidráulica e aprovamos tudo na prefeitura. Cada peça ganha um código, como um RG.',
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
    title: 'Estrutura de aço que não enferruja',
    text: 'É o steel frame: aço galvanizado, leve e preciso. Não pega fogo e cupim não come. A obra é mais rápida e mais limpa.',
    metric: 'aço galvanizado',
  },
  {
    title: 'Parede com 7 camadas de proteção',
    text: 'Cada camada tem um trabalho: barrar a chuva, a umidade, o frio, o calor e o barulho. Por fora, beleza. Por dentro, conforto.',
    metric: '7 camadas',
  },
  {
    title: 'Feita para o clima de Garanhuns',
    text: 'Pensada para a serra: noites frias, dias quentes e muita umidade. A casa fica agradável o ano inteiro e resiste à umidade.',
    metric: 'clima da serra',
  },
  {
    title: 'Pronta para energia solar',
    text: 'O telhado já nasce preparado para placas solares, para guardar água da chuva e para a casa automática. Você escolhe se quer.',
    metric: 'pronta para solar',
  },
]

export const COMPARISON = [
  { label: 'Quanto tempo leva', modular: '4 a 6 meses', conventional: '12 a 24 meses' },
  { label: 'Preço', modular: 'Fechado no contrato', conventional: 'Costuma subir no meio da obra' },
  { label: 'Se chover', modular: 'Quase não atrasa: é feita na fábrica', conventional: 'Para a obra' },
  { label: 'Sujeira e entulho', modular: 'Pouco', conventional: 'Muito' },
  { label: 'Qualidade', modular: 'Cada parte é conferida na fábrica', conventional: 'Depende de cada pedreiro' },
  { label: 'Para quem vai alugar', modular: 'Começa a render antes', conventional: 'Dinheiro parado por mais tempo' },
]

export const SEGMENTS = [
  {
    title: 'Residencial',
    text: 'Casas de alto padrão em condomínio, no campo ou na praia. Projeto exclusivo e data de entrega combinada desde o início.',
  },
  {
    title: 'Hospitalidade',
    text: 'Pousadas, glampings e pequenos hotéis construídos por etapas. Os primeiros quartos recebem hóspedes antes de tudo ficar pronto.',
  },
  {
    title: 'Incorporação',
    text: 'Prédios baixos e loteamentos com o mesmo modelo de casa repetido. Menos dinheiro parado e vendas mais rápidas.',
  },
  {
    title: 'Corporativo',
    text: 'Escritórios de obra, áreas de apoio e unidades em lugares distantes, com acabamento de alto padrão.',
  },
]

export const FAQ = [
  {
    q: 'Onde fica o Bougainville?',
    a: 'Em Garanhuns, Pernambuco, a Suíça Pernambucana. As residências Modular Swiss ocupam a quadra da Rua Projetada 03, em três tipologias: terreno padrão (1 lote), duplo (2 lotes) e de esquina (4 lotes).',
  },
  {
    q: 'As imagens do empreendimento são fotos reais?',
    a: 'São perspectivas ilustrativas do projeto. Acabamentos, paisagismo, mobiliário e veículos são sugestões de decoração e não fazem parte do produto. Áreas são aproximadas e dependem do projeto aprovado.',
  },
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
    q: 'Posso colocar minha casa para renda por temporada?',
    a: 'Sim, pelo Modular Swiss Host OS: o sistema distribui a casa em Airbnb, Booking.com, Expedia, Vrbo e outros canais, recebe os pagamentos, paga as contas, emite as notas fiscais e opera hóspedes, limpeza e manutenção com equipe local. Você acompanha tudo no app e recebe o repasse mensal. A rentabilidade depende de mercado e não é garantida.',
  },
  {
    q: 'A locação por temporada é permitida no condomínio?',
    a: 'A locação por temporada é prevista na Lei do Inquilinato (até 90 dias), mas a convenção do condomínio pode restringir a hospedagem de curta duração. Por isso, as regras de uso do empreendimento são verificadas antes de ativar a unidade na plataforma.',
  },
  {
    q: 'Os valores do configurador são uma proposta?',
    a: 'Não. São faixas ilustrativas para orientar a conversa inicial. A proposta formal considera terreno, fundação, logística, aprovações e especificações finais.',
  },
]

/** Camadas do sistema de vedação steel frame (de fora para dentro) */
export const WALL_LAYERS = [
  'Acabamento de fora',
  'Placa de cimento',
  'Manta contra umidade',
  'Isolamento: frio, calor e barulho',
  'Estrutura de aço galvanizado',
  'Placa de cimento interna',
  'Acabamento de dentro',
]

/* ------------------------------------------------------------------ */
/* Modular Swiss Host — gestão de renda por temporada                  */
/* Modelo, taxas e canais ilustrativos: validar contrato e jurídico.   */
/* ------------------------------------------------------------------ */

export const HOST = {
  name: 'Modular Swiss Host OS',
  claim: 'O sistema operacional da sua casa de renda.',
  modules: [
    { name: 'Channel manager', text: 'Airbnb, Booking.com, Expedia, Vrbo, Decolar, Google e reserva direta no mesmo calendário. Vendeu em um canal, a data fecha em todos.' },
    { name: 'Revenue', text: 'Diária recalculada todo dia por temporada, eventos de Garanhuns e ritmo de vendas, dentro do piso e do teto que você aprova.' },
    { name: 'Pagamentos', text: 'Gateway próprio com PIX, cartão em até 6x e boleto. O split acontece na liquidação: cada parte vai direto ao destinatário.' },
    { name: 'ERP', text: 'Contas da casa pagas com comprovante, DRE por unidade, fluxo de caixa de 13 semanas e conciliação bancária automática.' },
    { name: 'Fiscal', text: 'NFS-e da taxa da plataforma emitida no fechamento, carnê-leão calculado para o proprietário e informe de rendimentos pronto.' },
    { name: 'Operação', text: 'Check-in com fechadura digital, limpeza por estadia, vistoria com fotos e manutenção com aprovação de orçamento no app.' },
    { name: 'App do proprietário', text: 'Ocupação, cada reserva, cada real e cada nota fiscal em tempo real, no celular. Exporta tudo para o contador.' },
  ],
  steps: [
    { n: '01', title: 'Estudo da unidade', text: 'Projeção de receita por tipologia com sazonalidade e comparáveis, em três cenários.' },
    { n: '02', title: 'Conexão', text: 'Conta de pagamento aberta em seu nome, anúncios publicados nos canais e fechadura digital instalada.' },
    { n: '03', title: 'Operação no automático', text: 'Preço, reservas, hóspedes, limpeza e contas rodando no sistema, com equipe local.' },
    { n: '04', title: 'Fechamento mensal', text: 'Extrato, repasse por PIX até o dia 10, NFS-e e guia do carnê-leão no app.' },
  ],
  channels: ['Airbnb', 'Booking.com', 'Expedia', 'Vrbo', 'Hotels.com', 'Decolar', 'Google Vacation Rentals', 'Tripadvisor', 'Reserva direta'],
  modelNote:
    'Sem mensalidade: a plataforma cobra um percentual das diárias líquidas de comissão, descontado no split de cada pagamento e faturado com NFS-e. Condições definidas em contrato.',
}
