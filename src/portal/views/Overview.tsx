import { useMemo, useState } from 'react'
import { AlertTriangle, Star } from 'lucide-react'
import type { Scope } from '../PortalApp'
import { RESERVATIONS, TASKS, TODAY } from '../data/demo'
import { CHANNELS } from '../domain/channels'
import { addDays, addMonths, monthKey, monthStart, shortDate } from '../domain/dates'
import { channelMix, kpis, monthlySeries } from '../domain/metrics'
import { ChannelMixBars, RevenueChart } from '../ui/charts'
import { Card, ChannelBadge, DemoNotice, Kpi, Segmented } from '../ui/kit'
import { compact, money, pct } from '../ui/format'

type Period = 'month' | 'ytd' | 'next90'

export default function Overview({ scope }: { scope: Scope }) {
  const [period, setPeriod] = useState<Period>('month')
  const month = monthKey(TODAY)

  const { from, to, prevFrom, prevTo, label } = useMemo(() => {
    if (period === 'month') return { from: monthStart(month), to: monthStart(addMonths(month, 1)), prevFrom: monthStart(addMonths(month, -12)), prevTo: monthStart(addMonths(month, -11)), label: 'vs. mesmo mês do ano anterior' }
    if (period === 'ytd') return { from: '2026-01-01', to: addDays(TODAY, 1), prevFrom: '', prevTo: '', label: 'acumulado no ano' }
    return { from: TODAY, to: addDays(TODAY, 90), prevFrom: '', prevTo: '', label: 'reservas já contratadas' }
  }, [period, month])

  const k = useMemo(() => kpis(RESERVATIONS, scope.units, from, to), [scope.units, from, to])
  // a base de demonstração começa em jan/26: sem ano anterior, o delta fica oculto
  const prev = prevFrom && prevFrom >= '2026-01-01' ? kpis(RESERVATIONS, scope.units, prevFrom, prevTo) : null
  const d = (a: number, b?: number) => (prev && b ? (a - b) / b : null)
  const series = useMemo(() => monthlySeries(RESERVATIONS, scope.units, '2026-01', 18), [scope.units])
  const mix = useMemo(() => channelMix(RESERVATIONS, scope.units, from, to), [scope.units, from, to])

  const ids = new Set(scope.units.map((u) => u.id))
  const arrivals = RESERVATIONS.filter((r) => ids.has(r.unitId) && r.status === 'confirmed' && r.checkIn >= TODAY && r.checkIn < addDays(TODAY, 10)).slice(0, 6)
  const unitName = (id: string) => scope.units.find((u) => u.id === id)?.name ?? id
  const alerts = [
    ...Object.values(CHANNELS).filter((c) => c.status === 'degraded' && scope.units.some((u) => u.channels.includes(c.id))).map((c) => `${c.name}: sincronização degradada (${c.lastSyncMinutesAgo} min). Mínimo de antecedência elevado para 2 dias.`),
    ...TASKS.filter((t) => ids.has(t.unitId) && t.status === 'blocked').map((t) => `${unitName(t.unitId)}: ${t.title} aguardando aprovação de orçamento (${money(t.cost)}).`),
  ]

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Segmented label="Período" value={period} onChange={setPeriod} options={[{ value: 'month', label: 'Dezembro' }, { value: 'ytd', label: '2026' }, { value: 'next90', label: 'Próximos 90 dias' }]} />
        <p className="text-xs text-stone">Atualizado agora · {label}</p>
      </div>

      <div className="grid grid-cols-2 gap-3 md:gap-4 xl:grid-cols-6">
        <Kpi label="Receita de diárias" value={compact(k.revenue)} delta={d(k.revenue, prev?.revenue)} />
        <Kpi label="Ocupação" value={pct(k.occupancy)} hint={`${k.soldNights}/${k.availableNights} noites`} delta={d(k.occupancy, prev?.occupancy)} />
        <Kpi label="Diária média (ADR)" value={money(k.adr)} delta={d(k.adr, prev?.adr)} />
        <Kpi label="RevPAR" value={money(k.revpar)} hint="receita por noite disponível" />
        <Kpi label="Reservas" value={k.bookings} hint={`${k.avgStay.toFixed(1).replace('.', ',')} noites em média`} />
        <Kpi label="Avaliação" value={k.rating ? <span className="inline-flex items-center gap-1.5">{k.rating.toFixed(2).replace('.', ',')}<Star size={18} className="fill-ink" aria-hidden /></span> : '—'} hint={`antecedência ${k.avgLeadDays} dias`} />
      </div>

      {alerts.length > 0 && (
        <div role="status" className="rounded-2xl border border-[#f2a600]/40 bg-[#f2a600]/10 p-4">
          <p className="flex items-center gap-2 text-sm font-medium text-[#7a5300]"><AlertTriangle size={16} aria-hidden />Atenção da gestora</p>
          <ul className="mt-2 space-y-1 text-sm text-graphite">{alerts.map((a) => <li key={a}>· {a}</li>)}</ul>
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-3">
        <Card title="Receita de diárias por mês" className="xl:col-span-2">
          <RevenueChart data={series} currentMonth={month} />
        </Card>
        <Card title="Mix de canais no período">
          {mix.length ? <ChannelMixBars rows={mix} /> : <p className="text-sm text-stone">Sem reservas no período.</p>}
        </Card>
      </div>

      <Card title="Próximas chegadas">
        {arrivals.length ? (
          <ul className="divide-y divide-ink/5">
            {arrivals.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                <span className="w-24 font-mono text-xs text-stone">{shortDate(r.checkIn)} → {shortDate(r.checkOut)}</span>
                <span className="min-w-40 flex-1 font-medium">{unitName(r.unitId)} <span className="font-normal text-stone">· {r.guest} · {r.guests} hóspedes</span></span>
                <ChannelBadge id={r.channel} />
                <span className="w-28 text-right tabular-nums">{money(r.accommodation)}</span>
              </li>
            ))}
          </ul>
        ) : <p className="text-sm text-stone">Nenhuma chegada nos próximos 10 dias.</p>}
      </Card>

      <DemoNotice />
    </div>
  )
}
