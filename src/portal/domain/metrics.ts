import { addMonths, daysInMonth, diffDays, monthKey, monthStart, overlapNights } from './dates'
import type { ChannelId, Cents, ISODate, OpsTask, Owner, Reservation, Statement, Unit } from './types'

/**
 * KPIs de hospitalidade (padrão USALI adaptado a aluguel por temporada).
 * Receita de diárias reconhecida por noite efetivamente hospedada no período.
 */
export interface Kpis {
  availableNights: number
  soldNights: number
  occupancy: number
  /** Average Daily Rate: receita de diárias / noites vendidas */
  adr: Cents
  /** Revenue per Available Night: receita de diárias / noites disponíveis */
  revpar: Cents
  revenue: Cents
  channelFees: Cents
  bookings: number
  avgStay: number
  avgLeadDays: number
  rating: number | null
}

const active = (r: Reservation) => r.status !== 'cancelled'

/**
 * Reparte um total em centavos proporcionalmente aos pesos, pelo método do maior resto:
 * cada parte é inteira e a soma é exatamente o total.
 */
export function allocateCents(total: Cents, weights: number[]): Cents[] {
  if (!weights.length) return []
  const sum = weights.reduce((a, w) => a + w, 0)
  const raw = weights.map((w) => (sum > 0 ? (total * w) / sum : total / weights.length))
  const parts = raw.map(Math.floor)
  let rest = total - parts.reduce((a, v) => a + v, 0)
  const order = raw.map((v, i) => [v - Math.floor(v), i] as const).sort((a, b) => b[0] - a[0] || a[1] - b[1])
  for (let k = 0; rest > 0; k = (k + 1) % order.length, rest--) parts[order[k][1]]++
  return parts
}

/**
 * Receita de diárias e comissão de uma reserva atribuídas às noites que caem em [from, to).
 * Usa a diária real de cada noite (`nightly`); sem ela, rateia por noite.
 * A comissão segue a mesma proporção da receita (é cobrada sobre o valor das noites).
 */
export function revenueIn(r: Reservation, from: ISODate, to: ISODate) {
  const nights = overlapNights(r.checkIn, r.checkOut, from, to)
  if (!nights) return { nights: 0, revenue: 0, fee: 0 }
  if (nights === r.nights) return { nights, revenue: r.accommodation, fee: r.channelFee }
  let revenue: number
  if (r.nightly && r.nightly.length === r.nights) {
    const skip = diffDays(r.checkIn, r.checkIn > from ? r.checkIn : from)
    revenue = r.nightly.slice(skip, skip + nights).reduce((a, v) => a + v, 0)
  } else {
    revenue = (r.accommodation * nights) / r.nights
  }
  const fee = r.accommodation > 0 ? (r.channelFee * revenue) / r.accommodation : (r.channelFee * nights) / r.nights
  return { nights, revenue, fee }
}

export function kpis(reservations: Reservation[], units: Unit[], from: ISODate, to: ISODate): Kpis {
  const days = Math.max(1, Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000))
  const ids = new Set(units.map((u) => u.id))
  let sold = 0, revenue = 0, fees = 0, bookings = 0, stay = 0, lead = 0, rs = 0, rn = 0
  for (const r of reservations) {
    if (!active(r) || !ids.has(r.unitId)) continue
    const { nights: n, revenue: rev, fee } = revenueIn(r, from, to)
    if (!n) continue
    sold += n
    revenue += rev
    fees += fee
    if (r.checkIn >= from && r.checkIn < to) {
      bookings++
      stay += r.nights
      lead += Math.max(0, (Date.parse(r.checkIn) - Date.parse(r.bookedAt)) / 86_400_000)
      if (r.rating) { rs += r.rating; rn++ }
    }
  }
  const available = days * units.length
  return {
    availableNights: available,
    soldNights: sold,
    occupancy: available ? sold / available : 0,
    adr: sold ? Math.round(revenue / sold) : 0,
    revpar: available ? Math.round(revenue / available) : 0,
    revenue: Math.round(revenue),
    channelFees: Math.round(fees),
    bookings,
    avgStay: bookings ? stay / bookings : 0,
    avgLeadDays: bookings ? Math.round(lead / bookings) : 0,
    rating: rn ? rs / rn : null,
  }
}

export function monthlySeries(reservations: Reservation[], units: Unit[], fromMonth: string, count: number) {
  return Array.from({ length: count }, (_, i) => {
    const m = addMonths(fromMonth, i)
    const k = kpis(reservations, units, monthStart(m), monthStart(addMonths(m, 1)))
    return { month: m, ...k }
  })
}

export function channelMix(reservations: Reservation[], units: Unit[], from: ISODate, to: ISODate) {
  const ids = new Set(units.map((u) => u.id))
  const acc = new Map<ChannelId, { revenue: number; fees: number; nights: number; bookings: number }>()
  for (const r of reservations) {
    if (!active(r) || !ids.has(r.unitId)) continue
    const { nights: n, revenue: rev, fee } = revenueIn(r, from, to)
    if (!n) continue
    const a = acc.get(r.channel) ?? { revenue: 0, fees: 0, nights: 0, bookings: 0 }
    a.revenue += rev
    a.fees += fee
    a.nights += n
    a.bookings += 1
    acc.set(r.channel, a)
  }
  const total = [...acc.values()].reduce((s, a) => s + a.revenue, 0) || 1
  return [...acc.entries()]
    .map(([channel, a]) => ({ channel, ...a, share: a.revenue / total, effectiveFee: a.revenue ? a.fees / a.revenue : 0 }))
    .sort((a, b) => b.revenue - a.revenue)
}

/**
 * Extrato mensal do proprietário (regime de caixa por check-out, como no repasse).
 *
 * Receita bruta (diárias + taxa de limpeza)
 * − comissões de canal
 * − taxa de administração (% sobre a receita líquida de comissões)
 * − custos de limpeza (repasse de custo, coberto pela taxa de limpeza)
 * − manutenção e reposições
 * = repasse ao proprietário
 *
 * Tributos: o proprietário pessoa física apura IRPF via carnê-leão sobre o valor
 * recebido; a administradora não retém. Para PJ/holding, parametrizar `taxRate`
 * com o contador (Lucro Presumido, CNAE de locação). Validar antes de produção.
 */
export function ownerStatement(
  owner: Owner, units: Unit[], reservations: Reservation[], tasks: OpsTask[], month: string, taxRate = 0,
  /** contas fixas da unidade pagas pela plataforma no mês (condomínio, energia, internet, IPTU, seguro) — vêm do ERP */
  fixedCosts: Cents = 0,
): Statement {
  const mine = units.filter((u) => u.ownerId === owner.id)
  const ids = new Set(mine.map((u) => u.id))
  const closed = reservations.filter((r) => ids.has(r.unitId) && active(r) && monthKey(r.checkOut) === month && r.status === 'completed')
  const gross = closed.reduce((s, r) => s + r.accommodation, 0)
  const cleaningRevenue = closed.reduce((s, r) => s + r.cleaningFee, 0)
  const channelFees = closed.reduce((s, r) => s + r.channelFee, 0)
  const net = gross + cleaningRevenue - channelFees
  const managementFee = Math.round(Math.max(0, net - cleaningRevenue) * owner.managementFee)
  const monthTasks = tasks.filter((t) => ids.has(t.unitId) && monthKey(t.date) === month && t.billableToOwner && t.status === 'done')
  const cleaningCosts = monthTasks.filter((t) => t.kind === 'cleaning').reduce((s, t) => s + t.cost, 0)
  const maintenance = monthTasks.filter((t) => t.kind !== 'cleaning').reduce((s, t) => s + t.cost, 0)
  const preTax = net - managementFee - cleaningCosts - maintenance - fixedCosts
  const taxes = Math.round(Math.max(0, preTax) * taxRate)
  const payout = preTax - taxes
  const k = kpis(reservations, mine, monthStart(month), monthStart(addMonths(month, 1)))
  return {
    ownerId: owner.id, month, units: mine.map((u) => u.id),
    nights: k.soldNights, availableNights: daysInMonth(month) * mine.length,
    grossAccommodation: gross, cleaningRevenue, channelFees, managementFee, cleaningCosts, maintenance, fixedCosts, taxes, payout,
    lines: [
      { label: `Diárias (${closed.length} reservas encerradas)`, amount: gross, kind: 'credit' },
      { label: 'Taxas de limpeza cobradas', amount: cleaningRevenue, kind: 'credit' },
      { label: 'Comissões de canal (OTAs e gateway)', amount: -channelFees, kind: 'debit' },
      { label: `Taxa de administração (${Math.round(owner.managementFee * 100)}%)`, amount: -managementFee, kind: 'debit' },
      { label: 'Limpeza e enxoval', amount: -cleaningCosts, kind: 'debit' },
      { label: 'Manutenção e reposições', amount: -maintenance, kind: 'debit' },
      ...(fixedCosts ? [{ label: 'Contas da unidade pagas (condomínio, energia, internet, IPTU, seguro)', amount: -fixedCosts, kind: 'debit' as const }] : []),
      ...(taxes ? [{ label: 'Tributos retidos', amount: -taxes, kind: 'debit' as const }] : []),
      { label: 'Repasse ao proprietário', amount: payout, kind: 'total' },
    ],
  }
}
