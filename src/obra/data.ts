/**
 * Dados da demonstração do Portal do Cliente.
 * TODOS os valores (cliente, datas, medições, leituras de sensores, documentos e hashes) são FICTÍCIOS.
 * Em produção, este módulo é substituído por chamadas à API (ERP de obra, MES da fábrica, gateway IoT, GED).
 */

const IMG = '/images/empreendimentos/bougainville'

export const DAY_MS = 86_400_000
export const PROJECT_START = new Date('2026-09-01T00:00:00-03:00')
export const TODAY = new Date('2026-12-18T00:00:00-03:00')
export const DELIVERY = new Date('2027-03-15T00:00:00-03:00')

export const dayOf = (d: Date) => Math.round((d.getTime() - PROJECT_START.getTime()) / DAY_MS)
export const dateOf = (day: number) => new Date(PROJECT_START.getTime() + day * DAY_MS)
export const TODAY_DAY = dayOf(TODAY)
export const TOTAL_DAYS = dayOf(DELIVERY)

export const fmtDate = (d: Date, opts: Intl.DateTimeFormatOptions = { day: '2-digit', month: 'short' }) =>
  d.toLocaleDateString('pt-BR', opts).replace('.', '')

export const CLIENT = {
  name: 'Helena Albuquerque',
  first: 'Helena',
  initials: 'HA',
  contract: 'MS-2026-0147',
}

export const PROJECT = {
  name: 'Residência Dupla',
  lot: 'Lotes 14 e 15 · Bougainvillea',
  city: 'Garanhuns, PE',
  builtArea: 265,
  cover: `${IMG}/dupla-fachada.webp`,
  site: `${IMG}/obra.webp`,
  engineer: 'Eng. Rafael Menezes',
  architect: 'Arq. Lívia Prado',
}

/* ------------------------------------------------------------------ */
/* Gêmeo digital: módulos e seus marcos                                 */
/* ------------------------------------------------------------------ */

export type ModuleStatus = 'design' | 'factory' | 'transit' | 'installed'

export interface TwinModule {
  id: string
  name: string
  /** posição em metros (centro) e dimensões */
  x: number
  z: number
  level: number
  w: number
  d: number
  /** dias contados a partir do início do contrato */
  fab: number
  ship: number
  install: number
  tag: string
}

/*
 * Layout simplificado da Residência Dupla: térreo com 7 módulos e
 * pavimento superior com 5 módulos (volume em balanço sobre a garagem).
 */
export const MODULES: TwinModule[] = [
  { id: 'M01', name: 'Core técnico', x: -6, z: 0, level: 0, w: 3, d: 6, fab: 34, ship: 78, install: 84, tag: 'RFID 0x4A21' },
  { id: 'M02', name: 'Cozinha gourmet', x: -1.5, z: 0, level: 0, w: 6, d: 6, fab: 36, ship: 78, install: 85, tag: 'RFID 0x4A22' },
  { id: 'M03', name: 'Living A', x: 4.5, z: 0, level: 0, w: 6, d: 6, fab: 40, ship: 86, install: 91, tag: 'RFID 0x4A23' },
  { id: 'M04', name: 'Living B', x: 4.5, z: -6, level: 0, w: 6, d: 6, fab: 42, ship: 86, install: 92, tag: 'RFID 0x4A24' },
  { id: 'M05', name: 'Home office', x: -1.5, z: -6, level: 0, w: 6, d: 6, fab: 48, ship: 96, install: 99, tag: 'RFID 0x4A25' },
  { id: 'M06', name: 'Lavabo e serviço', x: -6, z: -6, level: 0, w: 3, d: 6, fab: 50, ship: 96, install: 100, tag: 'RFID 0x4A26' },
  { id: 'M07', name: 'Varanda gourmet', x: 10, z: 0, level: 0, w: 5, d: 6, fab: 56, ship: 104, install: 107, tag: 'RFID 0x4A27' },
  { id: 'M08', name: 'Suíte master', x: 3.75, z: 0, level: 1, w: 7.5, d: 6, fab: 58, ship: 102, install: 105, tag: 'RFID 0x4A28' },
  { id: 'M09', name: 'Suíte 2', x: -2.25, z: 0, level: 1, w: 4.5, d: 6, fab: 62, ship: 107, install: 109, tag: 'RFID 0x4A29' },
  { id: 'M10', name: 'Suíte 3', x: -2.25, z: -6, level: 1, w: 4.5, d: 6, fab: 70, ship: 118, install: 121, tag: 'RFID 0x4A2A' },
  { id: 'M11', name: 'Suíte 4', x: 3.75, z: -6, level: 1, w: 7.5, d: 6, fab: 74, ship: 118, install: 122, tag: 'RFID 0x4A2B' },
  { id: 'M12', name: 'Circulação e escada', x: -6, z: -3, level: 1, w: 3, d: 12, fab: 76, ship: 124, install: 126, tag: 'RFID 0x4A2C' },
]

export function moduleStatus(m: TwinModule, day: number): ModuleStatus {
  if (day >= m.install) return 'installed'
  if (day >= m.ship) return 'transit'
  if (day >= m.fab) return 'factory'
  return 'design'
}

/** progresso de fabricação 0–1 (para a barra de cada módulo) */
export function fabProgress(m: TwinModule, day: number) {
  if (day < m.fab) return 0
  return Math.min(1, (day - m.fab) / (m.ship - m.fab))
}

export const STATUS_META: Record<ModuleStatus, { label: string; color: string; hint: string }> = {
  design: { label: 'Em projeto', color: '#4B5356', hint: 'Projeto executivo aprovado, aguardando fila da fábrica' },
  factory: { label: 'Na fábrica', color: '#E0B66A', hint: 'Estrutura e instalações sendo montadas em ambiente controlado' },
  transit: { label: 'Em transporte', color: '#7DB7E8', hint: 'Saiu da fábrica e segue rastreado até o canteiro' },
  installed: { label: 'Montado', color: '#9FD3B4', hint: 'Içado, nivelado e conectado às fundações' },
}

/* ------------------------------------------------------------------ */
/* Cronograma (fases)                                                   */
/* ------------------------------------------------------------------ */

export interface Phase {
  id: string
  name: string
  start: number
  end: number
  /** realizado até hoje, 0–1 */
  done: number
  where: 'fábrica' | 'canteiro' | 'escritório'
}

export const PHASES: Phase[] = [
  { id: 'proj', name: 'Projeto executivo e aprovações', start: 0, end: 30, done: 1, where: 'escritório' },
  { id: 'fund', name: 'Fundações e infraestrutura', start: 24, end: 70, done: 1, where: 'canteiro' },
  { id: 'fab', name: 'Fabricação dos 12 módulos', start: 34, end: 124, done: 0.86, where: 'fábrica' },
  { id: 'mont', name: 'Içamento e montagem', start: 84, end: 128, done: 0.62, where: 'canteiro' },
  { id: 'inst', name: 'Interligações e instalações', start: 100, end: 150, done: 0.22, where: 'canteiro' },
  { id: 'acab', name: 'Acabamentos e paisagismo', start: 130, end: 185, done: 0, where: 'canteiro' },
  { id: 'entr', name: 'Comissionamento e entrega', start: 182, end: 195, done: 0, where: 'canteiro' },
]

export const SCHEDULE = {
  /** progresso físico ponderado */
  physical: 0.58,
  planned: 0.55,
  daysAhead: 4,
  nextMilestone: { name: 'Içamento das suítes 3 e 4', day: 121 },
}

/* ------------------------------------------------------------------ */
/* Diário de obra                                                       */
/* ------------------------------------------------------------------ */

export interface DiaryEntry {
  day: number
  title: string
  body: string
  author: string
  img?: string
  kind: 'marco' | 'vistoria' | 'registro' | 'clima'
}

export const DIARY: DiaryEntry[] = [
  { day: 107, title: 'Varanda gourmet içada', body: 'Módulo M07 posicionado em 38 minutos. Desvio de nível medido: 1,2 mm (tolerância: 3 mm).', author: 'Eng. Rafael Menezes', img: `${IMG}/obra.webp`, kind: 'marco' },
  { day: 104, title: 'Vistoria de estanqueidade aprovada', body: 'Teste de chuva artificial por 30 min nos módulos M01 a M06. Nenhuma infiltração encontrada.', author: 'Qualidade · Ana Ribeiro', kind: 'vistoria' },
  { day: 100, title: 'Térreo completo', body: 'Seis módulos do térreo montados e travados. Interligações hidráulicas iniciadas.', author: 'Eng. Rafael Menezes', img: `${IMG}/steel-frame.webp`, kind: 'marco' },
  { day: 97, title: 'Chuva forte · içamento remarcado', body: 'Rajadas acima de 40 km/h. Por segurança, o içamento passou de 96 para 99. Prazo final mantido.', author: 'Sistema de clima', kind: 'clima' },
  { day: 84, title: 'Primeiro módulo no lote', body: 'O core técnico chegou de madrugada e foi içado às 7h12. A casa começou a existir.', author: 'Eng. Rafael Menezes', img: `${IMG}/obra.webp`, kind: 'marco' },
  { day: 70, title: 'Fundações concluídas', body: 'Radier e blocos de ancoragem liberados após ensaio de compressão do concreto (32 MPa aos 28 dias).', author: 'Laboratório parceiro', kind: 'vistoria' },
]

export const INSPECTION = [
  { item: 'Prumo e nível dos módulos', result: '1,2 mm', limit: '≤ 3 mm', ok: true },
  { item: 'Torque das ancoragens', result: '100%', limit: '24 de 24 pontos', ok: true },
  { item: 'Estanqueidade da cobertura', result: 'Aprovado', limit: 'Ensaio de 30 min', ok: true },
  { item: 'Continuidade elétrica', result: 'Aprovado', limit: 'NBR 5410', ok: true },
  { item: 'Pressão hidráulica', result: 'Agendado', limit: 'Dia 20/12', ok: false },
]

/* ------------------------------------------------------------------ */
/* Monitoramento                                                        */
/* ------------------------------------------------------------------ */

export interface Sensor {
  id: string
  name: string
  unit: string
  base: number
  noise: number
  min: number
  max: number
  /** faixa considerada normal */
  ok: [number, number]
  where: string
  decimals: number
}

export const SENSORS: Sensor[] = [
  { id: 'temp', name: 'Temperatura interna', unit: '°C', base: 22.8, noise: 0.25, min: 15, max: 35, ok: [16, 30], where: 'Living A · M03', decimals: 1 },
  { id: 'hum', name: 'Umidade relativa', unit: '%', base: 61, noise: 0.9, min: 30, max: 90, ok: [40, 75], where: 'Core técnico · M01', decimals: 0 },
  { id: 'vib', name: 'Vibração estrutural', unit: 'mm/s', base: 0.42, noise: 0.08, min: 0, max: 5, ok: [0, 2.5], where: 'Ancoragem B2', decimals: 2 },
  { id: 'noise', name: 'Ruído no canteiro', unit: 'dB', base: 58, noise: 2.2, min: 30, max: 90, ok: [0, 70], where: 'Divisa leste', decimals: 0 },
  { id: 'energy', name: 'Consumo de energia', unit: 'kW', base: 6.4, noise: 0.6, min: 0, max: 20, ok: [0, 15], where: 'Quadro provisório', decimals: 1 },
  { id: 'tilt', name: 'Inclinação do módulo M08', unit: '°', base: 0.03, noise: 0.008, min: 0, max: 1, ok: [0, 0.25], where: 'Suíte master', decimals: 3 },
]

export const WEATHER = {
  now: { temp: 21, label: 'Parcialmente nublado', wind: 14, rain: 10 },
  next: [
    { day: 'Sex', hi: 25, lo: 16, rain: 10, ok: true },
    { day: 'Sáb', hi: 24, lo: 16, rain: 30, ok: true },
    { day: 'Dom', hi: 22, lo: 15, rain: 70, ok: false },
    { day: 'Seg', hi: 23, lo: 15, rain: 40, ok: true },
  ],
}

/** rota fábrica → canteiro (coordenadas normalizadas para o mapa em SVG) */
export const ROUTE = {
  from: { name: 'Fábrica Modular Swiss', city: 'Cabo de Santo Agostinho, PE' },
  to: { name: 'Canteiro Bougainvillea', city: 'Garanhuns, PE' },
  km: 238,
  path: 'M 70 210 C 120 200, 150 170, 200 168 S 290 150, 330 120 S 420 90, 470 70 S 560 60, 600 52',
  shipment: { module: 'M09 · Suíte 2', eta: '05h40', progress: 0.64, speed: 62, plate: 'QYK-2B47' },
}

/* ------------------------------------------------------------------ */
/* Documentos                                                           */
/* ------------------------------------------------------------------ */

export type DocStatus = 'assinado' | 'vigente' | 'pendente' | 'em análise'

export interface Doc {
  id: string
  name: string
  group: 'Contrato' | 'Projetos' | 'Licenças' | 'Técnico' | 'Financeiro' | 'Garantia'
  status: DocStatus
  date: string
  size: string
  version: string
  hash: string
  signers?: string[]
}

export const DOCS: Doc[] = [
  { id: 'd1', name: 'Aditivo 02 · troca do revestimento da fachada', group: 'Contrato', status: 'pendente', date: '17 dez 2026', size: '412 KB', version: 'v1', hash: '9f2c 81ab 33e0 d71c', signers: ['Modular Swiss'] },
  { id: 'd2', name: 'Contrato de empreitada global', group: 'Contrato', status: 'assinado', date: '28 ago 2026', size: '1,8 MB', version: 'v3', hash: 'a41d 07fe 2b98 c510', signers: ['Helena Albuquerque', 'Modular Swiss'] },
  { id: 'd3', name: 'Projeto arquitetônico executivo', group: 'Projetos', status: 'vigente', date: '02 out 2026', size: '24 MB', version: 'R04', hash: '6be3 f2a0 9c14 77d2' },
  { id: 'd4', name: 'Projeto estrutural · steel frame', group: 'Projetos', status: 'vigente', date: '02 out 2026', size: '18 MB', version: 'R03', hash: '0c7a 5d19 e8b2 4f61' },
  { id: 'd5', name: 'Projetos complementares (elétrica, hidráulica, dados)', group: 'Projetos', status: 'vigente', date: '09 out 2026', size: '31 MB', version: 'R02', hash: 'd29e 6a40 1f73 b8c5' },
  { id: 'd6', name: 'Alvará de construção', group: 'Licenças', status: 'vigente', date: '19 set 2026', size: '640 KB', version: 'v1', hash: '3e88 b1c2 70fa 9d04' },
  { id: 'd7', name: 'ART de execução · CREA-PE', group: 'Licenças', status: 'vigente', date: '01 set 2026', size: '220 KB', version: 'v1', hash: 'f017 4cd9 a2e6 5b38' },
  { id: 'd8', name: 'Laudo de ensaio do concreto das fundações', group: 'Técnico', status: 'vigente', date: '10 nov 2026', size: '1,1 MB', version: 'v1', hash: '58b4 e0d1 7a29 c3f6' },
  { id: 'd9', name: 'Relatório de vistoria de estanqueidade', group: 'Técnico', status: 'vigente', date: '14 dez 2026', size: '3,4 MB', version: 'v1', hash: 'b7c0 29e5 d84a 1f90' },
  { id: 'd10', name: 'Medição 04 · boletim e nota fiscal', group: 'Financeiro', status: 'em análise', date: '15 dez 2026', size: '880 KB', version: 'v1', hash: '2ad6 93f1 0b5e e47c' },
  { id: 'd11', name: 'Certificado de garantia estrutural · 25 anos', group: 'Garantia', status: 'pendente', date: 'Na entrega', size: '—', version: '—', hash: '—' },
]

/* ------------------------------------------------------------------ */
/* Financeiro: pagamentos vinculados a medições físicas                 */
/* ------------------------------------------------------------------ */

export const CONTRACT_VALUE = 1_749_000

export interface Payment {
  id: string
  name: string
  share: number
  status: 'pago' | 'liberado' | 'aguarda marco'
  date: string
  trigger: string
}

export const PAYMENTS: Payment[] = [
  { id: 'p1', name: 'Sinal e projeto executivo', share: 0.15, status: 'pago', date: '01 set', trigger: 'Assinatura do contrato' },
  { id: 'p2', name: 'Fundações concluídas', share: 0.15, status: 'pago', date: '12 nov', trigger: 'Laudo do concreto aprovado' },
  { id: 'p3', name: 'Fabricação 50%', share: 0.2, status: 'pago', date: '28 nov', trigger: '6 módulos aprovados na fábrica' },
  { id: 'p4', name: 'Térreo montado', share: 0.15, status: 'liberado', date: '22 dez', trigger: 'Vistoria de estanqueidade aprovada' },
  { id: 'p5', name: 'Superior montado', share: 0.15, status: 'aguarda marco', date: 'jan 2027', trigger: 'Módulos M08 a M12 montados' },
  { id: 'p6', name: 'Acabamentos', share: 0.12, status: 'aguarda marco', date: 'fev 2027', trigger: 'Checklist de acabamento 100%' },
  { id: 'p7', name: 'Entrega das chaves', share: 0.08, status: 'aguarda marco', date: 'mar 2027', trigger: 'Termo de recebimento assinado' },
]

/** curva S: realizado físico × pago acumulado (por semana) */
export const S_CURVE = Array.from({ length: 29 }, (_, i) => {
  const t = i / 28
  const planned = 1 / (1 + Math.exp(-9 * (t - 0.5)))
  return { week: i, planned }
})

/* ------------------------------------------------------------------ */
/* Feed ao vivo                                                         */
/* ------------------------------------------------------------------ */

export const FEED = [
  { t: '06:58', text: 'Caminhão com M09 passou pelo pedágio da BR-232', tone: 'transit' as const },
  { t: '06:41', text: 'Sensor de vibração do M08 voltou ao normal após içamento', tone: 'ok' as const },
  { t: '06:20', text: 'Equipe de montagem fez check-in no canteiro · 7 pessoas', tone: 'info' as const },
  { t: 'Ontem', text: 'Aditivo 02 aguarda sua assinatura', tone: 'action' as const },
  { t: 'Ontem', text: 'Fábrica aprovou o controle de qualidade da Suíte 3', tone: 'ok' as const },
]

export const SUSTAINABILITY = { co2: 41.2, water: 92, waste: 87 }
