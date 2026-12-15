import { useMemo, useState } from 'react'
import { Search } from 'lucide-react'
import type { Scope } from '../PortalApp'
import { RESERVATIONS, TODAY } from '../data/demo'
import { CHANNELS, CHANNEL_ORDER } from '../domain/channels'
import { shortDate } from '../domain/dates'
import type { ChannelId, Reservation } from '../domain/types'
import { Card, ChannelBadge, Pill, Segmented } from '../ui/kit'
import { money } from '../ui/format'

const STATUS: Record<Reservation['status'], { label: string; tone: 'good' | 'warn' | 'bad' | 'neutral' }> = {
  confirmed: { label: 'Confirmada', tone: 'good' },
  'checked-in': { label: 'Hospedado', tone: 'warn' },
  completed: { label: 'Concluída', tone: 'neutral' },
  cancelled: { label: 'Cancelada', tone: 'bad' },
}

export default function Reservations({ scope }: { scope: Scope }) {
  const [when, setWhen] = useState<'upcoming' | 'past' | 'all'>('upcoming')
  const [channel, setChannel] = useState<ChannelId | 'all'>('all')
  const [q, setQ] = useState('')
  const ids = useMemo(() => new Set(scope.units.map((u) => u.id)), [scope.units])
  const unit = (id: string) => scope.units.find((u) => u.id === id)

  const rows = useMemo(() => {
    const s = q.trim().toLowerCase()
    const list = RESERVATIONS.filter((r) =>
      ids.has(r.unitId) &&
      (when === 'all' || (when === 'upcoming' ? r.checkOut > TODAY : r.checkOut <= TODAY)) &&
      (channel === 'all' || r.channel === channel) &&
      (!s || r.guest.toLowerCase().includes(s) || r.externalRef.toLowerCase().includes(s) || unit(r.unitId)?.name.toLowerCase().includes(s)),
    )
    return when === 'past' ? [...list].reverse() : list
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ids, when, channel, q])

  const totals = rows.filter((r) => r.status !== 'cancelled').reduce((a, r) => ({ gross: a.gross + r.accommodation + r.cleaningFee, fee: a.fee + r.channelFee }), { gross: 0, fee: 0 })

  return (
    <Card>
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <Segmented label="Período" value={when} onChange={setWhen} options={[{ value: 'upcoming', label: 'Em curso e futuras' }, { value: 'past', label: 'Histórico' }, { value: 'all', label: 'Todas' }]} />
        <select aria-label="Canal" value={channel} onChange={(e) => setChannel(e.target.value as ChannelId | 'all')} className="rounded-full border border-ink/10 bg-white px-3 py-2 text-xs">
          <option value="all">Todos os canais</option>
          {CHANNEL_ORDER.map((c) => <option key={c} value={c}>{CHANNELS[c].name}</option>)}
        </select>
        <label className="flex flex-1 items-center gap-2 rounded-full border border-ink/10 bg-white px-3 py-2 text-xs sm:max-w-xs">
          <Search size={14} className="text-stone" aria-hidden />
          <span className="sr-only">Buscar</span>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Hóspede, código ou unidade" className="w-full bg-transparent outline-none" />
        </label>
        <p className="ml-auto text-xs text-stone tabular-nums">{rows.length} reservas · bruto {money(totals.gross)} · comissões {money(totals.fee)}</p>
      </div>
      <div className="max-h-[70vh] overflow-auto" data-lenis-prevent>
        <table className="w-full min-w-[860px] text-sm">
          <thead className="sticky top-0 bg-white text-left text-xs text-stone">
            <tr>
              <th className="py-2 font-medium">Período</th><th className="font-medium">Unidade</th><th className="font-medium">Hóspede</th>
              <th className="font-medium">Canal</th><th className="font-medium">Status</th>
              <th className="text-right font-medium">Diárias</th><th className="text-right font-medium">Comissão</th><th className="text-right font-medium">Líquido</th>
            </tr>
          </thead>
          <tbody className="tabular-nums">
            {rows.map((r) => (
              <tr key={r.id} className={`border-t border-ink/5 ${r.status === 'cancelled' ? 'text-stone line-through decoration-ink/20' : ''}`}>
                <td className="py-2.5 font-mono text-xs">{shortDate(r.checkIn)} → {shortDate(r.checkOut)} <span className="text-stone">· {r.nights}n</span></td>
                <td>{unit(r.unitId)?.name}</td>
                <td>{r.guest} <span className="text-xs text-stone">· {r.guests}p</span><div className="font-mono text-[10px] text-stone no-underline">{r.externalRef}</div></td>
                <td><ChannelBadge id={r.channel} /></td>
                <td><Pill tone={STATUS[r.status].tone}>{STATUS[r.status].label}</Pill></td>
                <td className="text-right">{money(r.accommodation)}</td>
                <td className="text-right text-stone">−{money(r.channelFee)}</td>
                <td className="text-right font-medium">{money(r.accommodation + r.cleaningFee - r.channelFee)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!rows.length && <p className="py-10 text-center text-sm text-stone">Nenhuma reserva encontrada com esses filtros.</p>}
      </div>
    </Card>
  )
}
