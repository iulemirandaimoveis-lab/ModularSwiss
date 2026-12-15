/**
 * Contrato de integração com canais de distribuição (OTAs).
 *
 * O núcleo (PMS) nunca fala com uma OTA diretamente: fala com um ChannelAdapter.
 * Isso permite começar 100% via channel manager certificado e migrar canal a canal
 * para API direta sem tocar em reservas, financeiro ou portal do proprietário.
 *
 * ARQUITETURA (o que roda onde):
 * - Este contrato e os mapeadores são compartilhados com o backend.
 * - Credenciais, webhooks e chamadas às OTAs rodam SOMENTE no servidor
 *   (nunca no navegador): chaves de API em cofre, webhooks com assinatura HMAC.
 */
import type { Cents, ChannelId, ISODate, Reservation } from '../domain/types'

/** Atualização ARI — Availability, Rates & Inventory — por unidade e data */
export interface AriUpdate {
  unitId: string
  date: ISODate
  available: boolean
  rate?: Cents
  minNights?: number
  closedToArrival?: boolean
  closedToDeparture?: boolean
}

/** Evento de reserva normalizado, independente do canal de origem */
export interface ReservationEvent {
  type: 'created' | 'modified' | 'cancelled'
  channel: ChannelId
  externalRef: string
  /** id da listagem no canal -> mapeado para unitId pelo ListingMap */
  listingId: string
  receivedAt: string
  payload: Omit<Reservation, 'id' | 'unitId' | 'channel' | 'externalRef' | 'status'>
}

export interface SyncResult {
  ok: boolean
  accepted: number
  rejected: { date: ISODate; reason: string }[]
  /** id de rastreio no provedor, para auditoria/suporte */
  traceId?: string
}

export interface ChannelAdapter {
  readonly channel: ChannelId
  /** empurra disponibilidade/preço/restrições. Deve ser idempotente. */
  pushAri(updates: AriUpdate[]): Promise<SyncResult>
  /** busca reservas alteradas desde um cursor (fallback quando webhook falha) */
  pullReservations(since: string): Promise<{ events: ReservationEvent[]; cursor: string }>
  /** valida e normaliza um webhook recebido. Lança erro se a assinatura for inválida. */
  parseWebhook(headers: Record<string, string>, rawBody: string): Promise<ReservationEvent[]>
  /** confirma recebimento ao canal (algumas OTAs exigem ack explícito) */
  acknowledge?(externalRef: string): Promise<void>
}

/** Mapeamento listagem do canal <-> unidade interna */
export type ListingMap = Record<ChannelId, Record<string, string>>
