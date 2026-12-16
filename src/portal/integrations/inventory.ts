/**
 * Livro de inventário — fonte única da verdade de disponibilidade.
 *
 * Regra de ouro do channel management: toda reserva, de qualquer canal, passa por
 * aqui ANTES de ser confirmada; em seguida o ARI é reenviado a todos os outros
 * canais. No servidor, `reserve` deve rodar numa transação serializável (ou com
 * constraint de exclusão por unidade/noite no Postgres) para que duas OTAs
 * vendendo a mesma noite ao mesmo tempo não gerem overbooking.
 */
import { eachDay } from '../domain/dates'
import type { ChannelId, ISODate } from '../domain/types'
import type { AriUpdate, ReservationEvent } from './adapter'

export type ReserveOutcome =
  | { ok: true; ari: AriUpdate[] }
  | { ok: false; reason: 'conflict'; conflictingNights: ISODate[] }
  | { ok: true; duplicate: true; ari: [] }

export class InventoryLedger {
  /** `${unitId}|${date}` -> referência que ocupa a noite */
  private nights = new Map<string, string>()
  /** idempotência: canal+ref já processados */
  private seen = new Set<string>()

  occupiedBy(unitId: string, date: ISODate) {
    return this.nights.get(`${unitId}|${date}`)
  }

  reserve(unitId: string, channel: ChannelId, ref: string, checkIn: ISODate, checkOut: ISODate): ReserveOutcome {
    const key = `${channel}:${ref}`
    if (this.seen.has(key)) return { ok: true, duplicate: true, ari: [] }
    const days = eachDay(checkIn, checkOut)
    const conflicts = days.filter((d) => {
      const owner = this.nights.get(`${unitId}|${d}`)
      return owner && owner !== key
    })
    if (conflicts.length) return { ok: false, reason: 'conflict', conflictingNights: conflicts }
    for (const d of days) this.nights.set(`${unitId}|${d}`, key)
    this.seen.add(key)
    return { ok: true, ari: days.map((date) => ({ unitId, date, available: false })) }
  }

  release(unitId: string, channel: ChannelId, ref: string, checkIn: ISODate, checkOut: ISODate): AriUpdate[] {
    const key = `${channel}:${ref}`
    const freed: AriUpdate[] = []
    for (const d of eachDay(checkIn, checkOut)) {
      if (this.nights.get(`${unitId}|${d}`) === key) {
        this.nights.delete(`${unitId}|${d}`)
        freed.push({ unitId, date: d, available: true })
      }
    }
    return freed
  }

  /** Aplica um evento normalizado de qualquer canal */
  apply(unitId: string, e: ReservationEvent): ReserveOutcome | { ok: true; ari: AriUpdate[] } {
    if (e.type === 'cancelled') return { ok: true, ari: this.release(unitId, e.channel, e.externalRef, e.payload.checkIn, e.payload.checkOut) }
    if (e.type === 'modified') {
      // alteração de datas: libera tudo da referência e tenta reservar o novo intervalo
      const key = `${e.channel}:${e.externalRef}`
      const previous: { date: ISODate }[] = []
      for (const [k, v] of this.nights) if (v === key) previous.push({ date: k.split('|')[1] })
      for (const p of previous) this.nights.delete(`${unitId}|${p.date}`)
      this.seen.delete(key)
      const out = this.reserve(unitId, e.channel, e.externalRef, e.payload.checkIn, e.payload.checkOut)
      if (!out.ok) {
        // rollback: mantém a reserva original e sinaliza o conflito para tratamento humano
        for (const p of previous) this.nights.set(`${unitId}|${p.date}`, key)
        this.seen.add(key)
        return out
      }
      const now = new Set(out.ari.map((a) => a.date))
      const freed = previous.filter((p) => !now.has(p.date)).map((p) => ({ unitId, date: p.date, available: true }))
      return { ok: true, ari: [...out.ari, ...freed] }
    }
    return this.reserve(unitId, e.channel, e.externalRef, e.payload.checkIn, e.payload.checkOut)
  }
}
