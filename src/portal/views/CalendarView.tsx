import { useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import type { Scope } from '../PortalApp'
import { PRICING_CTX, RESERVATIONS, TODAY } from '../data/demo'
import { CHANNEL_COLOR, CHANNEL_ORDER } from '../domain/channels'
import { addDays, diffDays, toDate, weekday } from '../domain/dates'
import { eventFor, suggestPrice } from '../domain/pricing'
import { Card, ChannelBadge } from '../ui/kit'
import { money } from '../ui/format'

const SPAN = 28
const WD = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S']

/** Calendário multi-unidade (timeline): uma linha por unidade, uma barra por reserva, cor = canal */
export default function CalendarView({ scope }: { scope: Scope }) {
  const [start, setStart] = useState(addDays(TODAY, -3))
  const days = useMemo(() => Array.from({ length: SPAN }, (_, i) => addDays(start, i)), [start])
  const end = addDays(start, SPAN)
  const used = new Set(RESERVATIONS.filter((r) => scope.units.some((u) => u.id === r.unitId)).map((r) => r.channel))

  return (
    <div className="space-y-6">
      <Card
        title={`${toDate(start).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', timeZone: 'UTC' })} — ${toDate(addDays(end, -1)).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' })}`}
        action={
          <div className="flex items-center gap-2">
            <button onClick={() => setStart(addDays(start, -14))} className="grid h-9 w-9 place-items-center rounded-full border border-ink/10 bg-white" aria-label="Duas semanas antes"><ChevronLeft size={16} /></button>
            <button onClick={() => setStart(addDays(TODAY, -3))} className="rounded-full border border-ink/10 bg-white px-3 py-2 text-xs">Hoje</button>
            <button onClick={() => setStart(addDays(start, 14))} className="grid h-9 w-9 place-items-center rounded-full border border-ink/10 bg-white" aria-label="Duas semanas depois"><ChevronRight size={16} /></button>
          </div>
        }
      >
        <div className="overflow-x-auto" data-lenis-prevent>
          <div className="min-w-[980px]">
            <div className="grid" style={{ gridTemplateColumns: `140px repeat(${SPAN}, 1fr)` }}>
              <div />
              {days.map((d) => {
                const ev = eventFor(d)
                const wknd = weekday(d) === 0 || weekday(d) === 6
                return (
                  <div key={d} className={`border-l border-ink/5 pb-2 text-center ${d === TODAY ? 'text-accent' : wknd ? 'text-ink' : 'text-stone'}`} title={ev?.label}>
                    <div className="font-mono text-[9px]">{WD[weekday(d)]}</div>
                    <div className={`text-xs ${d === TODAY ? 'font-semibold' : ''}`}>{d.slice(8)}</div>
                    <div className={`mx-auto mt-1 h-1 w-1 rounded-full ${ev ? 'bg-wood' : 'bg-transparent'}`} />
                  </div>
                )
              })}
            </div>
            {scope.units.map((u) => {
              const res = RESERVATIONS.filter((r) => r.unitId === u.id && r.status !== 'cancelled' && r.checkOut > start && r.checkIn < end)
              return (
                <div key={u.id} className="relative grid h-14 items-center border-t border-ink/5" style={{ gridTemplateColumns: `140px repeat(${SPAN}, 1fr)` }}>
                  <div className="pr-3">
                    <p className="text-sm font-medium leading-tight">{u.name}</p>
                    <p className="font-mono text-[10px] text-stone">{u.code}</p>
                  </div>
                  {days.map((d) => {
                    if (res.some((r) => r.checkIn <= d && r.checkOut > d)) return <div key={d} className={`h-full border-l border-ink/5 ${d === TODAY ? 'bg-accent/5' : ''}`} />
                    const p = suggestPrice(u, d, PRICING_CTX)
                    return (
                      <div key={d} className={`h-full border-l border-ink/5 pt-8 text-center font-mono text-[9px] text-stone/70 ${d === TODAY ? 'bg-accent/5' : ''}`}>
                        {Math.round(p.suggested / 100 / 10) * 10 >= 1000 ? `${(p.suggested / 100000).toFixed(1).replace('.', ',')}k` : Math.round(p.suggested / 100)}
                      </div>
                    )
                  })}
                  {res.map((r) => {
                    const s = Math.max(0, diffDays(start, r.checkIn))
                    const e = Math.min(SPAN, diffDays(start, r.checkOut))
                    // meio-dia: check-in 15h / check-out 11h
                    const sx = r.checkIn >= start ? s + 0.5 : 0
                    const ex = r.checkOut <= end ? e + 0.5 : SPAN
                    return (
                      <div
                        key={r.id}
                        className="absolute top-2 flex h-6 items-center overflow-hidden rounded-md px-2 text-[11px] font-medium text-white shadow-sm ring-2 ring-white"
                        style={{
                          left: `calc(140px + (100% - 140px) * ${sx / SPAN})`,
                          width: `calc((100% - 140px) * ${Math.min(ex, SPAN) - sx} / ${SPAN})`,
                          background: CHANNEL_COLOR[r.channel],
                        }}
                        title={`${r.guest} · ${r.nights} noites · ${money(r.accommodation)} · ${r.externalRef}`}
                      >
                        <span className="truncate">{r.guest}</span>
                      </div>
                    )
                  })}
                </div>
              )
            })}
          </div>
        </div>
        <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-ink/5 pt-4">
          {CHANNEL_ORDER.filter((c) => used.has(c)).map((c) => <ChannelBadge key={c} id={c} />)}
          <span className="flex items-center gap-2 text-xs text-stone"><i className="h-1.5 w-1.5 rounded-full bg-wood" />Evento / feriado</span>
          <span className="text-xs text-stone">Números = diária sugerida (R$) nas noites livres</span>
        </div>
      </Card>
      <p className="text-xs text-stone">
        Barras começam e terminam no meio do dia: check-in às 15h, check-out às 11h. Toda reserva, de qualquer canal, bloqueia
        imediatamente a data nos demais (livro de inventário único).
      </p>
    </div>
  )
}
