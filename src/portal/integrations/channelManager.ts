/**
 * Adapter genérico para channel manager certificado (ex.: Channex, Rentals United,
 * Stays, Hostaway). Um único contrato comercial dá acesso a Airbnb, Booking.com,
 * Expedia Group, Vrbo, Decolar e Google Vacation Rentals.
 *
 * Por que começar assim:
 * - Airbnb só libera a API para parceiros homologados; Booking e Expedia exigem
 *   certificação técnica de conectividade (meses de processo e volume mínimo).
 * - O channel manager já é certificado: go-live em semanas, não em trimestres.
 * - Custo: mensalidade por unidade. Reavaliar API direta acima de ~150 unidades.
 *
 * ESTE ARQUIVO RODA NO SERVIDOR. Os nomes de endpoint abaixo são um contrato
 * interno a ser ajustado ao provedor escolhido (cada um tem seu formato).
 */
import type { ChannelId } from '../domain/types'
import type { AriUpdate, ChannelAdapter, ReservationEvent, SyncResult } from './adapter'

export interface ChannelManagerConfig {
  baseUrl: string
  apiKey: string
  /** segredo HMAC para validar webhooks */
  webhookSecret: string
  /** id da propriedade no channel manager */
  propertyId: string
  /** unitId interno -> roomType/listing no provedor */
  roomMap: Record<string, string>
  fetchImpl?: typeof fetch
}

/** Lotes pequenos e com retentativa: OTAs aplicam rate limit por propriedade. */
const BATCH = 200

export class ChannelManagerAdapter implements ChannelAdapter {
  readonly channel: ChannelId
  private readonly cfg: ChannelManagerConfig

  constructor(channel: ChannelId, cfg: ChannelManagerConfig) {
    this.channel = channel
    this.cfg = cfg
  }

  private async call<T>(path: string, init: RequestInit, attempt = 0): Promise<T> {
    const f = this.cfg.fetchImpl ?? fetch
    const res = await f(`${this.cfg.baseUrl}${path}`, {
      ...init,
      headers: { 'content-type': 'application/json', 'user-api-key': this.cfg.apiKey, ...init.headers },
    })
    if ((res.status === 429 || res.status >= 500) && attempt < 4) {
      await new Promise((r) => setTimeout(r, 2 ** attempt * 500))
      return this.call<T>(path, init, attempt + 1)
    }
    if (!res.ok) throw new Error(`channel-manager ${res.status}: ${await res.text()}`)
    return res.json() as Promise<T>
  }

  async pushAri(updates: AriUpdate[]): Promise<SyncResult> {
    const result: SyncResult = { ok: true, accepted: 0, rejected: [] }
    for (let i = 0; i < updates.length; i += BATCH) {
      const values = updates.slice(i, i + BATCH).map((u) => ({
        property_id: this.cfg.propertyId,
        room_type_id: this.cfg.roomMap[u.unitId],
        date: u.date,
        availability: u.available ? 1 : 0,
        ...(u.rate !== undefined && { rate: (u.rate / 100).toFixed(2) }),
        ...(u.minNights !== undefined && { min_stay_arrival: u.minNights }),
        ...(u.closedToArrival !== undefined && { closed_to_arrival: u.closedToArrival }),
        ...(u.closedToDeparture !== undefined && { closed_to_departure: u.closedToDeparture }),
      }))
      const r = await this.call<{ accepted?: number; errors?: { date: string; message: string }[]; trace_id?: string }>(
        '/ari', { method: 'POST', body: JSON.stringify({ values }) },
      )
      result.accepted += r.accepted ?? values.length
      for (const e of r.errors ?? []) result.rejected.push({ date: e.date, reason: e.message })
      result.traceId = r.trace_id
    }
    result.ok = result.rejected.length === 0
    return result
  }

  async pullReservations(since: string) {
    const r = await this.call<{ events: ReservationEvent[]; cursor: string }>(
      `/booking_revisions?property_id=${encodeURIComponent(this.cfg.propertyId)}&since=${encodeURIComponent(since)}`,
      { method: 'GET' },
    )
    return { events: r.events.filter((e) => e.channel === this.channel), cursor: r.cursor }
  }

  async parseWebhook(headers: Record<string, string>, rawBody: string): Promise<ReservationEvent[]> {
    const sig = headers['x-signature'] ?? ''
    const expected = await hmacHex(this.cfg.webhookSecret, rawBody)
    if (!timingSafeEqual(sig, expected)) throw new Error('assinatura de webhook inválida')
    const body = JSON.parse(rawBody) as { events: ReservationEvent[] }
    return body.events.filter((e) => e.channel === this.channel)
  }
}

async function hmacHex(secret: string, body: string) {
  const enc = new TextEncoder()
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  const mac = await crypto.subtle.sign('HMAC', key, enc.encode(body))
  return [...new Uint8Array(mac)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

function timingSafeEqual(a: string, b: string) {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return diff === 0
}
