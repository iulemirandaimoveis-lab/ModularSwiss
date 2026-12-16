import { addDays, diffDays, weekday } from './dates'
import type { Cents, ISODate, PriceSuggestion, Unit } from './types'

/**
 * Motor de precificação dinâmica (revenue management).
 *
 * Preço = base × sazonalidade × dia da semana × evento × pacing × antecedência,
 * limitado por piso/teto definidos com o proprietário. Cada fator é explicável —
 * o proprietário vê POR QUE a diária mudou, não só o número.
 *
 * Calendário calibrado para Garanhuns-PE (clima de altitude): alta no inverno
 * (jun–ago), pico no Festival de Inverno (FIG, julho) e São João, alta em fim de
 * ano e feriados. Datas de eventos devem ser revisadas anualmente.
 */

/** multiplicador mensal (índice 0 = janeiro) */
const SEASON = [1.05, 0.9, 0.85, 0.9, 0.95, 1.2, 1.4, 1.2, 1.0, 0.95, 0.95, 1.15]

interface Event { from: string; to: string; label: string; multiplier: number; minNights: number }

/** datas MM-DD (inclusivas). Revisar anualmente com o calendário oficial. */
const EVENTS: Event[] = [
  { from: '06-20', to: '06-29', label: 'São João', multiplier: 1.35, minNights: 3 },
  { from: '07-10', to: '07-27', label: 'Festival de Inverno de Garanhuns', multiplier: 1.6, minNights: 4 },
  { from: '12-23', to: '12-26', label: 'Natal', multiplier: 1.3, minNights: 3 },
  { from: '12-28', to: '12-31', label: 'Réveillon', multiplier: 1.7, minNights: 4 },
  { from: '01-01', to: '01-02', label: 'Réveillon', multiplier: 1.4, minNights: 2 },
  { from: '04-03', to: '04-05', label: 'Semana Santa', multiplier: 1.25, minNights: 2 },
  { from: '09-05', to: '09-07', label: 'Independência', multiplier: 1.15, minNights: 2 },
  { from: '10-10', to: '10-12', label: 'Feriado de outubro', multiplier: 1.15, minNights: 2 },
  { from: '11-14', to: '11-16', label: 'Proclamação da República', multiplier: 1.12, minNights: 2 },
]

export function eventFor(date: ISODate): Event | undefined {
  const md = date.slice(5)
  return EVENTS.find((e) => md >= e.from && md <= e.to)
}

export interface PricingContext {
  today: ISODate
  /** ocupação já vendida do portfólio para a data (0–1) */
  bookedShare: (date: ISODate) => number
}

const round = (c: Cents) => Math.round(c / 1000) * 1000 // arredonda para R$ 10

export function suggestPrice(unit: Unit, date: ISODate, ctx: PricingContext): PriceSuggestion {
  const factors: PriceSuggestion['factors'] = []
  const month = Number(date.slice(5, 7)) - 1
  const s = SEASON[month]
  if (s !== 1) factors.push({ label: s > 1 ? 'Alta temporada' : 'Baixa temporada', multiplier: s })

  const wd = weekday(date)
  if (wd === 5 || wd === 6) factors.push({ label: 'Fim de semana', multiplier: 1.18 })
  else if (wd >= 1 && wd <= 3) factors.push({ label: 'Meio de semana', multiplier: 0.92 })

  const ev = eventFor(date)
  if (ev) factors.push({ label: ev.label, multiplier: ev.multiplier })

  const lead = diffDays(ctx.today, date)
  const share = ctx.bookedShare(date)
  // pacing: demanda acima do esperado para a antecedência => sobe; abaixo => desce
  const expected = lead <= 7 ? 0.6 : lead <= 30 ? 0.4 : lead <= 90 ? 0.2 : 0.08
  const pace = share - expected
  if (Math.abs(pace) > 0.1) factors.push({ label: pace > 0 ? 'Demanda acima do ritmo' : 'Demanda abaixo do ritmo', multiplier: 1 + Math.max(-0.12, Math.min(0.2, pace * 0.4)) })

  // last minute: preencher noites órfãs sem destruir o ADR
  if (lead >= 0 && lead <= 3 && share < 0.5 && !ev) factors.push({ label: 'Última hora', multiplier: 0.88 })
  // reserva muito antecipada em data-pico: proteger inventário
  if (lead > 120 && ev) factors.push({ label: 'Proteção de inventário', multiplier: 1.08 })

  const raw = factors.reduce((acc, f) => acc * f.multiplier, unit.baseRate)
  const suggested = round(Math.min(unit.maxRate, Math.max(unit.minRate, raw)))
  const minNights = Math.max(unit.minNights, ev?.minNights ?? (wd === 5 || wd === 6 ? 2 : unit.minNights))
  return { date, base: unit.baseRate, suggested, factors, minNights }
}

export function priceCalendar(unit: Unit, from: ISODate, days: number, ctx: PricingContext) {
  return Array.from({ length: days }, (_, i) => suggestPrice(unit, addDays(from, i), ctx))
}
