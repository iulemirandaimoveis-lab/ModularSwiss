import type { Channel, ChannelId } from './types'

/**
 * Registro de canais de distribuição.
 *
 * Comissões são referências de mercado para o anfitrião e variam por contrato,
 * programa (ex.: Booking Preferred, Expedia Accelerator) e modelo de taxa do Airbnb
 * (split fee x host-only fee). Atualizar com os contratos reais.
 *
 * Estratégia de conexão (ver docs/gestao-hospedagem.md):
 * - Fase 1: tudo via channel manager certificado — acesso imediato às APIs
 *   de Airbnb, Booking e Expedia sem processo de certificação próprio.
 * - Fase 2: API direta apenas onde o volume justifica o credenciamento.
 */
export const CHANNELS: Record<ChannelId, Channel> = {
  airbnb: {
    id: 'airbnb', name: 'Airbnb', hostFee: 0.155, mode: 'channel-manager', status: 'connected',
    capabilities: { availability: true, rates: true, restrictions: true, reservations: true, messaging: true, reviews: true, content: true },
    collection: 'ota', lastSyncMinutesAgo: 1,
    note: 'API de parceiro restrita a integradores homologados; conexão via channel manager. Modelo host-only fee.',
  },
  booking: {
    id: 'booking', name: 'Booking.com', hostFee: 0.15, mode: 'channel-manager', status: 'connected',
    capabilities: { availability: true, rates: true, restrictions: true, reservations: true, messaging: true, reviews: true, content: true },
    collection: 'ota', lastSyncMinutesAgo: 2,
    note: 'Connectivity Partner via channel manager. Pagamentos pela Booking (Payments by Booking.com).',
  },
  expedia: {
    id: 'expedia', name: 'Expedia', hostFee: 0.18, mode: 'channel-manager', status: 'connected',
    capabilities: { availability: true, rates: true, restrictions: true, reservations: true, messaging: false, reviews: true, content: true },
    collection: 'ota', lastSyncMinutesAgo: 3,
    note: 'Expedia Group (Expedia, Hotels.com) via EQC/Rapid pelo channel manager. Expedia Collect.',
  },
  vrbo: {
    id: 'vrbo', name: 'Vrbo', hostFee: 0.08, mode: 'channel-manager', status: 'syncing',
    capabilities: { availability: true, rates: true, restrictions: true, reservations: true, messaging: true, reviews: true, content: true },
    collection: 'ota', lastSyncMinutesAgo: 0,
    note: 'Expedia Group, foco em casas inteiras e famílias — aderente às tipologias Dupla e Esquina.',
  },
  decolar: {
    id: 'decolar', name: 'Decolar', hostFee: 0.17, mode: 'channel-manager', status: 'connected',
    capabilities: { availability: true, rates: true, restrictions: true, reservations: true, messaging: false, reviews: false, content: false },
    collection: 'ota', lastSyncMinutesAgo: 6,
    note: 'Relevante para demanda doméstica e América Latina. Conteúdo gerido no extranet.',
  },
  google: {
    id: 'google', name: 'Google Vacation Rentals', hostFee: 0, mode: 'channel-manager', status: 'connected',
    capabilities: { availability: true, rates: true, restrictions: false, reservations: false, messaging: false, reviews: false, content: true },
    collection: 'host', lastSyncMinutesAgo: 4,
    note: 'Metabusca: exibe preço e redireciona para a reserva direta. Sem comissão de OTA.',
  },
  tripadvisor: {
    id: 'tripadvisor', name: 'Tripadvisor', hostFee: 0.15, mode: 'ical', status: 'degraded',
    capabilities: { availability: true, rates: false, restrictions: false, reservations: false, messaging: false, reviews: true, content: false },
    collection: 'ota', lastSyncMinutesAgo: 47,
    note: 'Somente iCal (bloqueio de datas, atraso de até 1 h). Risco de overbooking: manter mínimo de antecedência.',
  },
  direct: {
    id: 'direct', name: 'Reserva direta', hostFee: 0.03, mode: 'native', status: 'connected',
    capabilities: { availability: true, rates: true, restrictions: true, reservations: true, messaging: true, reviews: true, content: true },
    collection: 'host', lastSyncMinutesAgo: 0,
    note: 'Motor próprio Modular Swiss. Custo = gateway de pagamento (PIX/cartão). Maior margem e dado do hóspede.',
  },
}

export const CHANNEL_ORDER: ChannelId[] = ['airbnb', 'booking', 'expedia', 'vrbo', 'decolar', 'direct', 'google', 'tripadvisor']

/**
 * Cor de identidade por canal: paleta categórica validada (ordem fixa, nunca cíclica).
 * A cor segue o canal, não o ranking — filtros não repintam.
 */
export const CHANNEL_COLOR: Record<ChannelId, string> = {
  airbnb: '#257de0',
  booking: '#f47230',
  expedia: '#00b894',
  vrbo: '#f2a600',
  decolar: '#ee7fac',
  direct: '#008a17',
  google: '#6a4ce2',
  tripadvisor: '#ec4647',
}

export const MODE_LABEL: Record<Channel['mode'], string> = {
  api: 'API direta',
  'channel-manager': 'Channel manager',
  ical: 'iCal',
  native: 'Nativo',
}

export const STATUS_LABEL: Record<Channel['status'], string> = {
  connected: 'Conectado',
  syncing: 'Sincronizando',
  degraded: 'Degradado',
  disconnected: 'Desconectado',
}
