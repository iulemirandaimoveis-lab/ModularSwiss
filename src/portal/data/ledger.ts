/**
 * Livro-razão de DEMONSTRAÇÃO do Host OS: gateway, ERP e fiscal.
 *
 * Derivado das mesmas reservas e tarefas de `demo.ts`, com as regras puras de
 * `domain/finance.ts`. Em produção, cada coleção vem do backend: transações do
 * adquirente (webhooks), contas a pagar do ERP, NFS-e do emissor nacional.
 * Fornecedores, documentos e números são fictícios.
 */
import { addDays, addMonths, diffDays, monthKey, monthStart } from '../domain/dates'
import { FISCAL, IVA_DUAL_2026, carneLeao, iss, settlementDate, splitPayment, type Split } from '../domain/finance'
import { kpis, ownerStatement } from '../domain/metrics'
import type { Cents, ChannelId, ISODate, Owner, PayMethod, Unit } from '../domain/types'
import { OWNERS, RESERVATIONS, TASKS, TODAY, UNITS } from './demo'

const R = (v: number) => Math.round(v * 100)
const unitById = new Map(UNITS.map((u) => [u.id, u]))
const ownerById = new Map(OWNERS.map((o) => [o.id, o]))
const hash = (s: string) => {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  return (h >>> 0).toString(16).toUpperCase().padStart(8, '0')
}

/* ------------------------------------------------------------------ */
/* Gateway: transações e split                                         */
/* ------------------------------------------------------------------ */

export type TxnStatus = 'settled' | 'scheduled' | 'awaiting' | 'refunded' | 'chargeback'

export interface Txn {
  id: string
  reservationId: string
  unitId: string
  ownerId: string
  channel: ChannelId
  method: PayMethod
  installments: number
  payer: string
  /** quando a reserva foi feita (ordem da lista) */
  createdAt: ISODate
  /** quando o hóspede pagou (direta) ou quando a OTA repassa */
  paidAt: ISODate
  /** quando o dinheiro fica disponível na conta de pagamento */
  settlesAt: ISODate
  status: TxnStatus
  split: Split
}

function buildTxns(): Txn[] {
  const out: Txn[] = []
  let chargebackDone = false
  for (const r of RESERVATIONS) {
    if (r.bookedAt > TODAY) continue
    const unit = unitById.get(r.unitId)!
    const owner = ownerById.get(unit.ownerId)!
    const gross = r.accommodation + r.cleaningFee
    const direct = r.channel === 'direct' && r.payment
    const method: PayMethod = direct ? r.payment!.method : 'ota'
    const paidAt = direct ? (method === 'boleto' ? addDays(r.bookedAt, 1) : r.bookedAt) : settlementDate('ota', r.bookedAt, r.channel, r.checkIn, r.checkOut)
    if (r.status === 'cancelled' && !direct) continue // cancelamento em OTA: a própria OTA estorna
    const settlesAt = settlementDate(method, paidAt, r.channel, r.checkIn, r.checkOut)
    const split = splitPayment({
      gross, accommodation: r.accommodation, cleaningFee: r.cleaningFee,
      channelFee: direct ? 0 : r.channelFee, gatewayFee: direct ? r.channelFee : 0,
      platformRate: owner.managementFee,
    })
    let status: TxnStatus = settlesAt <= TODAY ? 'settled' : 'scheduled'
    if (paidAt > TODAY) status = method === 'boleto' ? 'awaiting' : 'scheduled'
    if (r.status === 'cancelled') status = 'refunded'
    if (!chargebackDone && method === 'credit' && r.status === 'completed' && monthKey(r.checkOut) === '2026-11') {
      status = 'chargeback'
      chargebackDone = true
    }
    out.push({
      id: `TX-${hash(r.id).slice(0, 6)}`, reservationId: r.id, unitId: r.unitId, ownerId: owner.id,
      channel: r.channel, method, installments: r.payment?.installments ?? 1, payer: r.guest, createdAt: r.bookedAt,
      paidAt, settlesAt, status, split,
    })
  }
  return out.sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.paidAt.localeCompare(a.paidAt))
}

export const TXNS = buildTxns()

/* ------------------------------------------------------------------ */
/* ERP: contas a pagar                                                  */
/* ------------------------------------------------------------------ */

export type BillCategory = 'condominio' | 'energia' | 'internet' | 'iptu' | 'seguro' | 'lavanderia' | 'manutencao' | 'software'
export type BillStatus = 'paid' | 'scheduled' | 'open' | 'overdue'

export const BILL_LABEL: Record<BillCategory, string> = {
  condominio: 'Condomínio', energia: 'Energia', internet: 'Internet', iptu: 'IPTU', seguro: 'Seguro',
  lavanderia: 'Lavanderia', manutencao: 'Manutenção', software: 'Software e licenças',
}
/** contas fixas da unidade, pagas pela plataforma com o saldo do proprietário */
export const OWNER_FIXED: BillCategory[] = ['condominio', 'energia', 'internet', 'iptu', 'seguro']

export interface Bill {
  id: string
  supplier: string
  category: BillCategory
  unitId: string | null
  /** competência YYYY-MM */
  competence: string
  due: ISODate
  amount: Cents
  status: BillStatus
  payer: 'owner' | 'platform'
  /** número do documento do fornecedor (boleto, fatura, NF) */
  doc: string
}

const BY_TYPOLOGY = {
  condominio: { padrao: 690, dupla: 890, esquina: 1150 },
  energia: { padrao: 520, dupla: 840, esquina: 1260 },
  iptuYear: { padrao: 2400, dupla: 3600, esquina: 5200 },
  seguro: { padrao: 1290, dupla: 1690, esquina: 2290 },
}

const LAST_DUE = '2027-02-28'
const FIRST_MONTH = '2026-01'

function billStatus(due: ISODate, id: string): BillStatus {
  if (id === 'B-energia-u-d02-2026-11') return 'overdue' // fatura contestada: leitura estimada
  if (due < TODAY) return 'paid'
  return diffDays(TODAY, due) <= 7 ? 'scheduled' : 'open'
}

function buildBills(): Bill[] {
  const out: Bill[] = []
  const push = (b: Omit<Bill, 'status' | 'doc'>) => {
    if (b.due > LAST_DUE) return
    out.push({ ...b, status: billStatus(b.due, b.id), doc: hash(b.id).slice(0, 8) })
  }
  for (let m = FIRST_MONTH; m <= '2027-02'; m = addMonths(m, 1)) {
    for (const u of UNITS) {
      const t = u.typology
      push({ id: `B-condominio-${u.id}-${m}`, supplier: 'Condomínio Bougainvillea', category: 'condominio', unitId: u.id, competence: m, due: `${m}-10`, amount: R(BY_TYPOLOGY.condominio[t]), payer: 'owner' })
      // energia: fatura do mês anterior, proporcional ao uso (ocupação)
      const prev = addMonths(m, -1)
      const occ = kpis(RESERVATIONS, [u], monthStart(prev), monthStart(m)).occupancy
      if (prev >= FIRST_MONTH) push({ id: `B-energia-${u.id}-${prev}`, supplier: 'Distribuidora de energia (PE)', category: 'energia', unitId: u.id, competence: prev, due: `${m}-18`, amount: R(Math.round(BY_TYPOLOGY.energia[t] * (0.45 + occ))), payer: 'owner' })
      push({ id: `B-internet-${u.id}-${m}`, supplier: 'Fibra Agreste Telecom', category: 'internet', unitId: u.id, competence: m, due: `${m}-05`, amount: R(149.9), payer: 'owner' })
      const mm = Number(m.slice(5))
      if (mm >= 2 && mm <= 11) push({ id: `B-iptu-${u.id}-${m}`, supplier: 'Prefeitura de Garanhuns (IPTU)', category: 'iptu', unitId: u.id, competence: m, due: `${m}-15`, amount: R(BY_TYPOLOGY.iptuYear[t] / 10), payer: 'owner' })
      if (mm === 3) push({ id: `B-seguro-${u.id}-${m}`, supplier: 'Apólice residencial (seguradora)', category: 'seguro', unitId: u.id, competence: m, due: `${m}-20`, amount: R(BY_TYPOLOGY.seguro[t]), payer: 'owner' })
    }
    const checkouts = RESERVATIONS.filter((r) => r.status !== 'cancelled' && monthKey(r.checkOut) === m).length
    const next = addMonths(m, 1)
    push({ id: `B-lavanderia-${m}`, supplier: 'Lavanderia Serra Limpa', category: 'lavanderia', unitId: null, competence: m, due: `${next}-08`, amount: R(58) * checkouts, payer: 'platform' })
    push({ id: `B-cm-${m}`, supplier: 'Channel manager (assinatura)', category: 'software', unitId: null, competence: m, due: `${m}-01`, amount: R(1240), payer: 'platform' })
    push({ id: `B-lock-${m}`, supplier: 'Fechaduras digitais (licença)', category: 'software', unitId: null, competence: m, due: `${m}-01`, amount: R(180), payer: 'platform' })
  }
  for (const t of TASKS) {
    if (t.kind === 'cleaning' || t.kind === 'checkin' || !t.cost) continue
    out.push({
      id: `B-${t.id}`, supplier: 'Serra Manutenções (prestador)', category: 'manutencao', unitId: t.unitId,
      competence: monthKey(t.date), due: t.date, amount: t.cost,
      status: t.status === 'done' ? 'paid' : t.status === 'blocked' ? 'open' : 'scheduled', payer: 'owner', doc: hash(t.id).slice(0, 8),
    })
  }
  return out.sort((a, b) => a.due.localeCompare(b.due))
}

export const BILLS = buildBills()

/** contas fixas pagas no mês para as unidades do proprietário (entram no extrato) */
export function ownerFixedCosts(owner: Owner, month: string): Cents {
  const ids = new Set(UNITS.filter((u) => u.ownerId === owner.id).map((u) => u.id))
  return BILLS.filter((b) => b.unitId && ids.has(b.unitId) && OWNER_FIXED.includes(b.category) && b.status === 'paid' && monthKey(b.due) === month)
    .reduce((s, b) => s + b.amount, 0)
}

export function statementFor(owner: Owner, month: string) {
  return ownerStatement(owner, UNITS, RESERVATIONS, TASKS, month, 0, ownerFixedCosts(owner, month))
}

/* ------------------------------------------------------------------ */
/* ERP: DRE e fluxo de caixa                                           */
/* ------------------------------------------------------------------ */

export interface DreColumn {
  month: string
  revenue: Cents
  channel: Cents
  gateway: Cents
  platform: Cents
  net: Cents
  opex: Partial<Record<BillCategory | 'limpeza', Cents>>
  opexTotal: Cents
  result: Cents
}

/** DRE gerencial das unidades no escopo (competência = mês do check-out) */
export function dre(units: Unit[], month: string): DreColumn {
  const ids = new Set(units.map((u) => u.id))
  const closed = RESERVATIONS.filter((r) => ids.has(r.unitId) && r.status === 'completed' && monthKey(r.checkOut) === month)
  let revenue = 0, channel = 0, gateway = 0, platform = 0
  for (const r of closed) {
    const owner = ownerById.get(unitById.get(r.unitId)!.ownerId)!
    revenue += r.accommodation + r.cleaningFee
    if (r.channel === 'direct') gateway += r.channelFee
    else channel += r.channelFee
    platform += Math.round(Math.max(0, r.accommodation - r.channelFee) * owner.managementFee)
  }
  const opex: DreColumn['opex'] = {}
  opex.limpeza = TASKS.filter((t) => ids.has(t.unitId) && t.kind === 'cleaning' && t.status === 'done' && monthKey(t.date) === month).reduce((s, t) => s + t.cost, 0)
  for (const b of BILLS) {
    if (!b.unitId || !ids.has(b.unitId) || b.competence !== month) continue
    opex[b.category] = (opex[b.category] ?? 0) + b.amount
  }
  const opexTotal = Object.values(opex).reduce((s, v) => s + (v ?? 0), 0)
  const net = revenue - channel - gateway - platform
  return { month, revenue, channel, gateway, platform, net, opex, opexTotal, result: net - opexTotal }
}

export interface CashDay { date: ISODate; inflow: Cents; outflow: Cents; balance: Cents }

/**
 * Fluxo de caixa projetado. Proprietário: a parte dele em cada recebível menos
 * as contas das unidades. Gestora: o que entra na conta de pagamento menos as
 * contas da operação e da plataforma.
 */
export function cashflow(units: Unit[], role: 'owner' | 'manager', days = 90, opening: Cents = 0): CashDay[] {
  const ids = new Set(units.map((u) => u.id))
  const end = addDays(TODAY, days)
  const inflow = new Map<ISODate, Cents>()
  const outflow = new Map<ISODate, Cents>()
  const add = (m: Map<ISODate, Cents>, d: ISODate, v: Cents) => m.set(d, (m.get(d) ?? 0) + v)
  for (const t of TXNS) {
    if (!ids.has(t.unitId) || (t.status !== 'scheduled' && t.status !== 'awaiting')) continue
    if (t.settlesAt < TODAY || t.settlesAt > end) continue
    add(inflow, t.settlesAt, role === 'owner' ? t.split.owner : t.split.gross - t.split.channel - t.split.gateway)
  }
  for (const b of BILLS) {
    if (b.status === 'paid' || b.due > end) continue
    const due = b.due < TODAY ? TODAY : b.due
    if (b.unitId ? ids.has(b.unitId) : role === 'manager') add(outflow, due, b.amount)
  }
  const out: CashDay[] = []
  let bal = opening
  for (let d = TODAY; d <= end; d = addDays(d, 1)) {
    const i = inflow.get(d) ?? 0, o = outflow.get(d) ?? 0
    bal += i - o
    out.push({ date: d, inflow: i, outflow: o, balance: bal })
  }
  return out
}

/* ------------------------------------------------------------------ */
/* ERP: conciliação bancária                                           */
/* ------------------------------------------------------------------ */

export type ReconStatus = 'matched' | 'suggested' | 'unmatched'
export interface BankLine { id: string; date: ISODate; description: string; amount: Cents; status: ReconStatus; match?: string }

const METHOD_BANK: Record<PayMethod, string> = { pix: 'PIX recebido', credit: 'Liquidação cartão', boleto: 'Liquidação boleto', ota: 'Repasse' }

function buildBank(): BankLine[] {
  const from = addDays(TODAY, -21)
  const lines: BankLine[] = []
  for (const t of TXNS) {
    if (t.status !== 'settled' || t.settlesAt < from || t.settlesAt > TODAY) continue
    const desc = t.method === 'ota' ? `${METHOD_BANK.ota} ${t.channel === 'booking' ? 'Booking.com' : t.channel[0].toUpperCase() + t.channel.slice(1)}` : `${METHOD_BANK[t.method]} ${t.payer}`
    lines.push({ id: `BK-${t.id}`, date: t.settlesAt, description: desc, amount: t.split.gross - t.split.channel - t.split.gateway, status: 'matched', match: t.id })
  }
  for (const b of BILLS) {
    if (b.status !== 'paid' || b.due < from || b.due > TODAY) continue
    lines.push({ id: `BK-${b.id}`, date: b.due, description: `Pagamento ${b.supplier}`, amount: -b.amount, status: 'matched', match: b.doc })
  }
  lines.sort((a, b) => b.date.localeCompare(a.date))
  // casos que a conciliação automática não fecha sozinha
  if (lines[2]) lines[2] = { ...lines[2], status: 'suggested' }
  if (lines[7]) lines[7] = { ...lines[7], status: 'suggested' }
  lines.splice(4, 0, { id: 'BK-tarifa', date: addDays(TODAY, -3), description: 'Tarifa pacote de serviços', amount: -R(79.9), status: 'unmatched' })
  return lines
}

export const BANK = buildBank()

/* ------------------------------------------------------------------ */
/* Fiscal: NFS-e da taxa da plataforma                                 */
/* ------------------------------------------------------------------ */

export type NfseStatus = 'authorized' | 'rejected' | 'scheduled'

export interface Nfse {
  id: string
  number: number | null
  rps: number
  ownerId: string
  competence: string
  issuedAt: ISODate
  service: Cents
  iss: Cents
  cbs: Cents
  ibs: Cents
  verification: string | null
  status: NfseStatus
  error?: string
  replaces?: string
}

function buildNfse(): Nfse[] {
  const out: Nfse[] = []
  let number = 1, rps = 1
  for (let m = '2026-01'; m <= '2026-12'; m = addMonths(m, 1)) {
    const issuedAt = `${addMonths(m, 1)}-02`
    for (const o of OWNERS) {
      const service = statementFor(o, m).managementFee
      if (!service) continue
      const base = { ownerId: o.id, competence: m, issuedAt, service, iss: iss(service), cbs: Math.round(service * IVA_DUAL_2026.cbs), ibs: Math.round(service * IVA_DUAL_2026.ibs) }
      if (m === '2026-12') {
        out.push({ ...base, id: `NF-${m}-${o.id}`, number: null, rps: rps++, verification: null, status: 'scheduled' })
        continue
      }
      if (m === '2026-07' && o.id === 'own-2') {
        const rejected = `NF-${m}-${o.id}-r`
        out.push({ ...base, id: rejected, number: null, rps: rps++, verification: null, status: 'rejected', error: 'E0312 — CPF do tomador divergente do cadastro. Cadastro corrigido e RPS reenviado.' })
        out.push({ ...base, id: `NF-${m}-${o.id}`, issuedAt: `${addMonths(m, 1)}-03`, number: number++, rps: rps++, verification: hash(`v${m}${o.id}`), status: 'authorized', replaces: rejected })
        continue
      }
      out.push({ ...base, id: `NF-${m}-${o.id}`, number: number++, rps: rps++, verification: hash(`v${m}${o.id}`), status: 'authorized' })
    }
  }
  return out.reverse()
}

export const NFSE = buildNfse()
export { FISCAL }

/* ------------------------------------------------------------------ */
/* Fiscal: carnê-leão e informe de rendimentos (PF)                    */
/* ------------------------------------------------------------------ */

export interface CarneLeaoRow { month: string; gross: Cents; deductions: Cents; base: Cents; tax: Cents; reducer: Cents; due: ISODate }

export function carneLeaoYear(owner: Owner, year = '2026'): CarneLeaoRow[] {
  const ids = new Set(UNITS.filter((u) => u.ownerId === owner.id).map((u) => u.id))
  const rows: CarneLeaoRow[] = []
  for (let m = `${year}-01`; m <= `${year}-11`; m = addMonths(m, 1)) {
    const s = statementFor(owner, m)
    const gross = s.grossAccommodation + s.cleaningRevenue
    const deductibleBills = BILLS.filter((b) => b.unitId && ids.has(b.unitId) && (b.category === 'condominio' || b.category === 'iptu') && b.status === 'paid' && monthKey(b.due) === m)
      .reduce((a, b) => a + b.amount, 0)
    const deductions = s.channelFees + s.managementFee + deductibleBills
    const c = carneLeao(gross, deductions)
    // DARF do carnê-leão vence no último dia útil do mês seguinte (aproximação: dia 28)
    rows.push({ month: m, gross, deductions, base: c.base, tax: c.tax, reducer: c.reducer, due: `${addMonths(m, 1)}-28` })
  }
  return rows
}
