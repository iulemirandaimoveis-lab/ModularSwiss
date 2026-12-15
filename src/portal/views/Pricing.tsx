import { useMemo, useState } from 'react'
import type { Scope } from '../PortalApp'
import { PRICING_CTX, RESERVATIONS, TODAY } from '../data/demo'
import { addDays, toDate, weekday } from '../domain/dates'
import { priceCalendar } from '../domain/pricing'
import { Card } from '../ui/kit'
import { money } from '../ui/format'

const WEEKS = 10
const WD = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb']

/** Rampa sequencial de um só tom (verde da marca), clara -> escura */
const RAMP = ['#E3ECE7', '#C3D6CB', '#9DBBAA', '#6F9A84', '#477560', '#2E4B3F']

export default function Pricing({ scope }: { scope: Scope }) {
  const [unitId, setUnitId] = useState(scope.units[0]?.id)
  const unit = scope.units.find((u) => u.id === unitId) ?? scope.units[0]
  const start = addDays(TODAY, -weekday(TODAY))
  const cal = useMemo(() => (unit ? priceCalendar(unit, start, WEEKS * 7, PRICING_CTX) : []), [unit, start])
  const [sel, setSel] = useState(TODAY)
  if (!unit) return null

  const booked = (d: string) => RESERVATIONS.some((r) => r.unitId === unit.id && r.status !== 'cancelled' && r.checkIn <= d && r.checkOut > d)
  const lo = unit.minRate, hi = unit.maxRate
  const step = (v: number) => Math.min(RAMP.length - 1, Math.floor(((v - lo) / (hi - lo)) * RAMP.length))
  const s = cal.find((c) => c.date === sel) ?? cal[0]
  const free = cal.filter((c) => c.date >= TODAY && !booked(c.date))
  const potential = free.reduce((a, c) => a + c.suggested, 0)

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <label className="text-xs text-stone">
          Unidade{' '}
          <select value={unit.id} onChange={(e) => setUnitId(e.target.value)} className="ml-2 rounded-full border border-ink/10 bg-white px-3 py-2 text-xs text-ink">
            {scope.units.map((u) => <option key={u.id} value={u.id}>{u.name} · {u.code}</option>)}
          </select>
        </label>
        <p className="text-xs text-stone">
          Base {money(unit.baseRate)} · piso {money(unit.minRate)} · teto {money(unit.maxRate)} · mínimo {unit.minNights} noites
        </p>
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <Card title="Diária sugerida — próximas semanas" className="xl:col-span-2">
          <div className="grid grid-cols-7 gap-1.5 text-center">
            {WD.map((w) => <div key={w} className="eyebrow pb-1 !text-[9px] text-stone">{w}</div>)}
            {cal.map((c) => {
              const past = c.date < TODAY
              const isBooked = booked(c.date)
              const st = step(c.suggested)
              return (
                <button
                  key={c.date}
                  onClick={() => setSel(c.date)}
                  disabled={past}
                  aria-pressed={sel === c.date}
                  aria-label={`${c.date}: ${money(c.suggested)}${isBooked ? ', reservada' : ''}`}
                  className={`relative rounded-lg px-1 py-2 text-left transition-shadow disabled:opacity-30 ${sel === c.date ? 'ring-2 ring-ink ring-offset-1' : ''}`}
                  style={{ background: RAMP[st], color: st >= 4 ? '#fff' : '#1A1D1F' }}
                >
                  <span className="block font-mono text-[10px] opacity-70">{c.date.slice(8)}{c.date.slice(8) === '01' ? `/${c.date.slice(5, 7)}` : ''}</span>
                  <span className="block text-xs font-semibold tabular-nums">{Math.round(c.suggested / 100).toLocaleString('pt-BR')}</span>
                  {isBooked && <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-current" aria-hidden />}
                </button>
              )
            })}
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-stone">
            <span className="flex items-center gap-1">
              {money(lo)}
              {RAMP.map((c) => <i key={c} className="h-2.5 w-5" style={{ background: c }} />)}
              {money(hi)}
            </span>
            <span className="flex items-center gap-1.5"><i className="h-1.5 w-1.5 rounded-full bg-ink" />Noite já reservada</span>
          </div>
        </Card>

        <div className="space-y-6">
          <Card title={toDate(s.date).toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long', timeZone: 'UTC' })}>
            <p className="text-4xl font-semibold tracking-tight tabular-nums">{money(s.suggested)}</p>
            <p className="mt-1 text-xs text-stone">mínimo de {s.minNights} noites{booked(s.date) ? ' · noite já reservada' : ''}</p>
            <ol className="mt-5 space-y-2 border-t border-ink/5 pt-4 text-sm tabular-nums">
              <li className="flex justify-between"><span className="text-stone">Diária base</span><span>{money(s.base)}</span></li>
              {s.factors.map((f) => (
                <li key={f.label} className="flex justify-between">
                  <span>{f.label}</span>
                  <span className={f.multiplier >= 1 ? 'text-accent' : 'text-swiss'}>×{f.multiplier.toFixed(2).replace('.', ',')}</span>
                </li>
              ))}
              {s.factors.length === 0 && <li className="text-stone">Sem ajustes: dia de referência.</li>}
              <li className="flex justify-between border-t border-ink/5 pt-2 font-medium"><span>Sugerido (limitado a piso/teto)</span><span>{money(s.suggested)}</span></li>
            </ol>
          </Card>
          <Card title="Receita em aberto">
            <p className="text-3xl font-semibold tracking-tight tabular-nums">{money(potential)}</p>
            <p className="mt-2 text-xs leading-relaxed text-stone">
              {free.length} noites livres no horizonte, a preço sugerido. Não é previsão: é o teto do que ainda pode ser vendido.
            </p>
          </Card>
        </div>
      </div>
      <p className="text-xs leading-relaxed text-stone">
        As sugestões são publicadas automaticamente em todos os canais dentro de piso e teto acordados com o proprietário.
        Alterações fora da faixa exigem aprovação. Em produção, o motor incorpora dados de mercado (concorrência, pickup e
        buscas) via provedor de revenue management.
      </p>
    </div>
  )
}
