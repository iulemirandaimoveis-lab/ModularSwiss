/**
 * iCal (RFC 5545) — conexão de último recurso para canais sem API.
 * Sincroniza SOMENTE bloqueio de datas: sem preço, sem dados do hóspede, com
 * atraso de 15 min a algumas horas (depende de quando o canal consulta o feed).
 * Risco real de overbooking: usar com antecedência mínima e buffer.
 */
import { addDays } from '../domain/dates'
import type { ISODate, Reservation } from '../domain/types'

const ymd = (d: ISODate) => d.replaceAll('-', '')
const fromYmd = (s: string): ISODate => `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)}`

/** Feed exportado para o canal: bloqueia todas as noites ocupadas da unidade */
export function exportIcal(unitCode: string, reservations: Reservation[], blocks: { from: ISODate; to: ISODate }[] = [], stamp = new Date()) {
  const dtstamp = stamp.toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z'
  const events = [
    ...reservations.filter((r) => r.status !== 'cancelled').map((r) => ({ uid: `${r.id}@modularswiss`, from: r.checkIn, to: r.checkOut })),
    ...blocks.map((b, i) => ({ uid: `blk-${unitCode}-${i}@modularswiss`, from: b.from, to: b.to })),
  ]
  // o resumo não expõe nome do hóspede nem canal (LGPD: minimização)
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Modular Swiss Host//PT-BR', 'CALSCALE:GREGORIAN',
    ...events.flatMap((e) => [
      'BEGIN:VEVENT', `UID:${e.uid}`, `DTSTAMP:${dtstamp}`,
      `DTSTART;VALUE=DATE:${ymd(e.from)}`, `DTEND;VALUE=DATE:${ymd(e.to)}`,
      'SUMMARY:Indisponível', 'END:VEVENT',
    ]),
    'END:VCALENDAR',
  ].join('\r\n')
}

/** Lê um feed iCal de canal externo e devolve os intervalos bloqueados [from, to) */
export function parseIcal(text: string): { uid: string; from: ISODate; to: ISODate }[] {
  // desdobra linhas continuadas (RFC 5545 §3.1)
  const lines = text.replace(/\r?\n[ \t]/g, '').split(/\r?\n/)
  const out: { uid: string; from: ISODate; to: ISODate }[] = []
  let cur: { uid?: string; from?: ISODate; to?: ISODate } | null = null
  for (const line of lines) {
    if (line === 'BEGIN:VEVENT') cur = {}
    else if (line === 'END:VEVENT' && cur) {
      if (cur.from) out.push({ uid: cur.uid ?? `${cur.from}`, from: cur.from, to: cur.to ?? addDays(cur.from, 1) })
      cur = null
    } else if (cur) {
      const [key, value = ''] = line.split(/:(.*)/s)
      const name = key.split(';')[0]
      const date = value.match(/^(\d{8})/)?.[1]
      if (name === 'UID') cur.uid = value
      if (name === 'DTSTART' && date) cur.from = fromYmd(date)
      if (name === 'DTEND' && date) cur.to = fromYmd(date)
    }
  }
  return out
}
