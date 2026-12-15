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
    accent: '#B71C1C',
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
    accent: '#B71C1C',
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
    title: 'Steel frame galvanizado',
    text: 'Estrutura em perfis de aço galvanizado: leve, precisa, incombustível e imune a cupins. Menos carga na fundação e montagem rápida e limpa.',
    metric: 'aço galvanizado',
  },
  {
    title: 'Envelope em sete camadas',
    text: 'Revestimento externo, placa cimentícia, membrana hidrófuga e isolamento termoacústico contínuo: estanqueidade e desempenho mensuráveis.',
    metric: '7 camadas',
  },
  {
    title: 'Projetado para o clima de Garanhuns',
    text: 'Conforto térmico e acústico calibrado para o clima de altitude: noites frias, umidade e amplitude térmica, com resistência à umidade em todo o sistema.',
    metric: 'clima de altitude',
  },
  {
    title: 'Pronto para energia limpa',
    text: 'Cobertura dimensionada para fotovoltaica, captação de água da chuva e automação residencial, como opcionais de projeto.',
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
    q: 'Posso colocar minha casa para renda por temporada com a gestão da Modular Swiss?',
    a: 'Sim. O Modular Swiss Host administra a unidade de ponta a ponta: anúncios em Airbnb, Booking.com, Expedia, Vrbo e outros canais, precificação, hóspedes, limpeza e manutenção. Você acompanha tudo pelo portal do proprietário e recebe o repasse mensal. A rentabilidade depende de mercado e não é garantida.',
  },
  {
    q: 'A locação por temporada é permitida no condomínio?',
    a: 'A locação por temporada é prevista na Lei do Inquilinato (até 90 dias), mas a convenção do condomínio pode restringir a hospedagem de curta duração. Por isso, as regras de uso do empreendimento são verificadas antes de cada contrato de gestão.',
  },
  {
    q: 'Os valores do configurador são uma proposta?',
    a: 'Não. São faixas ilustrativas para orientar a conversa inicial. A proposta formal considera terreno, fundação, logística, aprovações e especificações finais.',
  },
]

/* ------------------------------------------------------------------ */
/* Empreendimento Bougainville — Garanhuns · PE                        */
/* Fonte: pranchas comerciais Modular Swiss. Áreas aproximadas, sujeitas */
/* ao projeto aprovado. Imagens são perspectivas ilustrativas.         */
/* ------------------------------------------------------------------ */

const IMG = '/images/bougainville'

export interface Shot {
  src: string
  alt: string
  w: number
  h: number
}

export interface Typology {
  id: 'padrao' | 'dupla' | 'esquina'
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

export const BOUGAINVILLE = {
  name: 'Bougainville',
  city: 'Garanhuns · PE',
  nickname: 'A Suíça Pernambucana',
  street: 'Rua Projetada 03',
  claim: 'Mais que terrenos. Um legado para o futuro.',
  pillars: ['Natureza', 'Arquitetura', 'Qualidade de vida'],
  optionals: ['Automação residencial', 'Energia solar (opcional)', 'Captação de água da chuva (opcional)'],
  implantation: { src: `${IMG}/implantacao.webp`, alt: 'Vista aérea da Rua Projetada 03 com as três tipologias implantadas lado a lado: terreno padrão, duplo e de esquina', w: 1030, h: 303 } as Shot,
  block: { src: `${IMG}/quadra.webp`, alt: 'Vista aérea noturna da quadra entre as Ruas Projetadas 01, 02, 03 e 04, com residências Modular Swiss e coberturas solares', w: 1090, h: 635 } as Shot,
}

export const TYPOLOGIES: Typology[] = [
  {
    id: 'padrao',
    code: '01',
    name: 'Residência Padrão',
    lot: '1 lote',
    lotArea: 200,
    builtArea: 128,
    bedrooms: '3 dormitórios',
    baths: 3,
    parking: 2,
    highlights: ['Living integrado', 'Área gourmet', 'Piscina privativa', 'Jardim'],
    cover: { src: `${IMG}/padrao-fachada.webp`, alt: 'Fachada da Residência Padrão em dois pavimentos, steel frame com revestimento grafite, madeira e pedra', w: 993, h: 550 },
    thumb: { src: `${IMG}/tip-padrao.webp`, alt: 'Residência Padrão, vista frontal', w: 372, h: 326 },
    gallery: [
      { src: `${IMG}/padrao-gourmet.webp`, alt: 'Área gourmet e piscina', w: 312, h: 156 },
      { src: `${IMG}/padrao-living.webp`, alt: 'Living integrado', w: 348, h: 156 },
      { src: `${IMG}/padrao-suite.webp`, alt: 'Suíte master', w: 297, h: 156 },
    ],
  },
  {
    id: 'dupla',
    code: '02',
    name: 'Residência Dupla',
    lot: '2 lotes',
    lotArea: 400,
    builtArea: 265,
    bedrooms: '4 suítes',
    baths: 5,
    parking: 3,
    highlights: ['Piscina privativa', 'Área gourmet', 'Home office', 'Jardim amplo'],
    cover: { src: `${IMG}/dupla-fachada.webp`, alt: 'Fachada da Residência Dupla com garagem para três carros e volume superior em balanço', w: 796, h: 428 },
    thumb: { src: `${IMG}/tip-dupla.webp`, alt: 'Residência Dupla, vista do jardim e piscina', w: 521, h: 326 },
    gallery: [
      { src: `${IMG}/dupla-living.webp`, alt: 'Living integrado à piscina', w: 490, h: 175 },
      { src: `${IMG}/dupla-gourmet.webp`, alt: 'Área gourmet', w: 296, h: 175 },
      { src: `${IMG}/dupla-suite.webp`, alt: 'Suíte master', w: 250, h: 158 },
      { src: `${IMG}/dupla-piscina.webp`, alt: 'Piscina privativa', w: 298, h: 158 },
      { src: `${IMG}/dupla-office.webp`, alt: 'Home office', w: 233, h: 158 },
    ],
  },
  {
    id: 'esquina',
    code: '03',
    name: 'Residência Esquina',
    lot: '4 lotes · esquina',
    lotArea: 800,
    builtArea: 420,
    bedrooms: '5 suítes',
    baths: 6,
    parking: 4,
    highlights: ['Piscina privativa', 'Espaço wellness', 'Adega', 'Jardim integrado'],
    cover: { src: `${IMG}/esquina-fachada.webp`, alt: 'Residência Esquina em terreno de quatro lotes, com piscina, paisagismo e totem Modular Swiss', w: 1020, h: 428 },
    thumb: { src: `${IMG}/tip-esquina.webp`, alt: 'Residência Esquina, vista aérea', w: 636, h: 326 },
    gallery: [
      { src: `${IMG}/esquina-gourmet.webp`, alt: 'Área gourmet e piscina', w: 322, h: 147 },
      { src: `${IMG}/esquina-living.webp`, alt: 'Living com lareira', w: 308, h: 147 },
      { src: `${IMG}/esquina-cozinha.webp`, alt: 'Cozinha gourmet', w: 309, h: 147 },
      { src: `${IMG}/esquina-suite.webp`, alt: 'Suíte master', w: 274, h: 147 },
      { src: `${IMG}/esquina-wellness.webp`, alt: 'Espaço wellness', w: 311, h: 147 },
      { src: `${IMG}/esquina-aerea.webp`, alt: 'Implantação na esquina das Ruas Projetadas 02 e 03', w: 490, h: 272 },
    ],
  },
]

/** Camadas do sistema de vedação steel frame (de fora para dentro) */
export const WALL_LAYERS = [
  'Revestimento externo',
  'Placa cimentícia',
  'Membrana hidrófuga',
  'Isolamento termoacústico',
  'Steel frame galvanizado',
  'Placa cimentícia interna',
  'Acabamento interno',
]

/* ------------------------------------------------------------------ */
/* Modular Swiss Host — gestão de renda por temporada                  */
/* Modelo, taxas e canais ilustrativos: validar contrato e jurídico.   */
/* ------------------------------------------------------------------ */

export const HOST = {
  name: 'Modular Swiss Host',
  claim: 'Sua casa trabalha. Você acompanha.',
  pillars: [
    {
      title: 'Distribuição em todos os canais',
      text: 'Airbnb, Booking.com, Expedia, Vrbo, Decolar, Google e reserva direta, com calendário e preço sincronizados em tempo real. Uma reserva em qualquer canal bloqueia a data em todos os outros.',
    },
    {
      title: 'Precificação dinâmica explicável',
      text: 'Diária recalculada todos os dias por temporada, eventos de Garanhuns, dia da semana e ritmo de reservas, dentro de piso e teto definidos com você. Cada mudança mostra o porquê.',
    },
    {
      title: 'Operação hoteleira completa',
      text: 'Check-in digital com fechadura inteligente, limpeza e enxoval por estadia, vistoria com fotos, manutenção preventiva e atendimento ao hóspede 24/7.',
    },
    {
      title: 'Transparência para o proprietário',
      text: 'Portal próprio com ocupação, diária média, RevPAR, reservas por canal, agenda operacional e extrato mensal com repasse, exportável para o contador.',
    },
  ],
  steps: [
    { n: '01', title: 'Estudo de rentabilidade', text: 'Projeção de receita por tipologia com base em sazonalidade e comparáveis. Cenários conservador, base e otimista.' },
    { n: '02', title: 'Preparação da unidade', text: 'Enxoval, kit de hospitalidade, fechadura digital, fotos profissionais e anúncios otimizados por canal.' },
    { n: '03', title: 'Publicação e operação', text: 'Conexão a todos os canais, precificação dinâmica e equipe operacional dedicada.' },
    { n: '04', title: 'Repasse mensal', text: 'Extrato detalhado e repasse até o dia 10, com comprovantes de todas as despesas.' },
  ],
  channels: ['Airbnb', 'Booking.com', 'Expedia', 'Vrbo', 'Hotels.com', 'Decolar', 'Google Vacation Rentals', 'Tripadvisor', 'Reserva direta'],
  modelNote:
    'Remuneração da gestora: percentual sobre a receita de diárias líquida de comissões das plataformas, sem mensalidade fixa. Condições comerciais definidas em contrato.',
}
