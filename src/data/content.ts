import { LEAD_TIME } from './pricing'
/**
 * Fonte única de conteúdo do site.
 * Todos os números comerciais são ILUSTRATIVOS e devem ser validados
 * pelo time técnico/comercial antes de publicação definitiva.
 */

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

export const STATS = [
  { value: LEAD_TIME.max, suffix: ' semanas', label: 'é o prazo máximo do contrato às chaves nas Linhas Chalés e Quadrados' },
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
    time: 'Semanas 4–5',
    text: 'Calculamos a estrutura, a parte elétrica e hidráulica e aprovamos tudo na prefeitura. Cada peça ganha um código, como um RG.',
  },
  {
    n: '03',
    title: 'Fábrica',
    time: 'Semanas 6–11',
    text: 'Estrutura, paredes, instalações, janelas e acabamentos são feitos na fábrica. Ao mesmo tempo, a fundação é feita no seu lote.',
  },
  {
    n: '04',
    title: 'Logística',
    time: 'Semana 12',
    text: 'As peças vão de caminhão e um guindaste coloca cada uma no lugar. Tudo chega protegido e pronto para montar.',
  },
  {
    n: '05',
    title: 'Montagem',
    time: 'Semanas 13–16',
    text: 'Encaixamos as partes, ligamos água e luz e fazemos a vistoria final. Obra limpa e silenciosa, sem incomodar os vizinhos.',
  },
]

export const TECHNOLOGY = [
  {
    title: 'Quadrados: estrutura de aço que não enferruja',
    text: 'É o steel frame: aço galvanizado, leve e preciso. Não pega fogo e cupim não come. A parede tem 7 camadas, cada uma com um trabalho: chuva, umidade, frio, calor e barulho.',
    tag: 'Linha Quadrados',
  },
  {
    title: 'Chalés: aço e madeira de engenharia',
    text: 'Pórticos de aço seguram vigas e painéis de madeira feitos na fábrica (MLC e CLT). É o que permite o pé-direito alto e o vidro até o topo do telhado.',
    tag: 'Linha Chalés',
  },
  {
    title: 'Feita para o clima de Garanhuns',
    text: 'Pensada para a serra: noites frias, dias quentes e muita umidade. A casa fica agradável o ano inteiro e resiste à umidade.',
    tag: 'As duas linhas',
  },
  {
    title: 'Pronta para energia solar',
    text: 'O telhado já nasce preparado para placas solares, para guardar água da chuva e para a casa automática. Você escolhe se quer.',
    tag: 'As duas linhas',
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
    q: 'Onde fica o Bougainvillea?',
    a: 'Em Garanhuns, Pernambuco, a Suíça Pernambucana, na quadra da Rua Projetada 03. Lá cabem as casas das Linhas Chalés e Quadrados, em 1, 2 ou 4 lotes de 10 × 20 m. O Alto Bellevue, condomínio fechado na mesma cidade, recebe casas de 1 e 2 lotes.',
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
    a: 'Não. Você pode escolher o lote no mapa do Bougainvillea ou do Alto Bellevue e ver no configurador quais projetos cabem nele. Se já tem um terreno, informe as medidas da matrícula no configurador; antes do contrato, vamos até lá ver se carreta e guindaste chegam, como é o relevo e o que a prefeitura permite.',
  },
  {
    q: 'O projeto pode ser personalizado?',
    a: 'Sim. Você parte de um dos seis projetos das Linhas Chalés e Quadrados e escolhe no configurador o formato do telhado, a madeira, as janelas, os opcionais e a identidade da casa, já nas medidas do seu terreno. Mudanças de planta são tratadas no estudo técnico, e a nossa engenharia confere tudo.',
  },
  {
    q: 'Posso colocar minha casa para renda por temporada?',
    a: 'Sim, pelo Modular Swiss Host OS: o sistema distribui a casa em Airbnb, Booking.com, Expedia, Vrbo e outros canais, recebe os pagamentos, paga as contas, emite as notas fiscais e opera hóspedes, limpeza e manutenção com equipe local. Você acompanha tudo no app e recebe o repasse mensal. A rentabilidade depende de mercado e não é garantida.',
  },
  {
    q: 'A locação por temporada é permitida no empreendimento?',
    a: 'A lei permite aluguel por temporada de até 90 dias. No Alto Bellevue, as regras do condomínio podem limitar hospedagens curtas; no Bougainvillea valem as regras do loteamento. Por isso conferimos essas regras antes de colocar a casa para alugar.',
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
