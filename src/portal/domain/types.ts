/**
 * Modelo de domínio do Modular Swiss Host — gestão de renda por temporada.
 *
 * Convenções:
 * - Valores monetários em centavos (inteiros) para evitar erro de ponto flutuante
 *   em repasses. Formatação só na borda (UI).
 * - Datas como ISO `YYYY-MM-DD` (dia civil, fuso do imóvel: America/Recife).
 *   Uma reserva ocupa as noites [checkIn, checkOut).
 */

export type ISODate = string
export type Cents = number

export type ChannelId =
  | 'airbnb'
  | 'booking'
  | 'expedia'
  | 'vrbo'
  | 'decolar'
  | 'google'
  | 'tripadvisor'
  | 'direct'

/** Como o canal é conectado. Define o que é possível sincronizar. */
export type ConnectionMode =
  /** API oficial de parceiro (exige certificação/credenciamento junto à OTA) */
  | 'api'
  /** via channel manager certificado (Channex, Rentals United, Stays etc.) */
  | 'channel-manager'
  /** calendário iCal: só bloqueio de datas, sem preço nem dados do hóspede */
  | 'ical'
  /** motor de reservas próprio (site Modular Swiss) */
  | 'native'

export type ChannelStatus = 'connected' | 'syncing' | 'degraded' | 'disconnected'

export interface Channel {
  id: ChannelId
  name: string
  /** comissão/tarifa típica cobrada do anfitrião, fração (0.15 = 15%) */
  hostFee: number
  mode: ConnectionMode
  status: ChannelStatus
  /** o que a conexão sincroniza nos dois sentidos */
  capabilities: {
    availability: boolean
    rates: boolean
    restrictions: boolean
    reservations: boolean
    messaging: boolean
    reviews: boolean
    content: boolean
  }
  /** cobrança: a OTA recebe do hóspede e repassa (merchant) ou o anfitrião cobra (agency) */
  collection: 'ota' | 'host'
  lastSyncMinutesAgo: number
  note: string
}

export type TypologyId = 'padrao' | 'dupla' | 'esquina'

export interface Unit {
  id: string
  code: string
  name: string
  typology: TypologyId
  ownerId: string
  bedrooms: number
  maxGuests: number
  /** diária base de referência, antes de sazonalidade e demanda */
  baseRate: Cents
  minRate: Cents
  maxRate: Cents
  cleaningFee: Cents
  minNights: number
  channels: ChannelId[]
  image: string
}

export type Taxpayer = 'pf' | 'pj'

export interface Owner {
  id: string
  name: string
  /** pessoa física (carnê-leão) ou jurídica (holding patrimonial) */
  taxpayer: Taxpayer
  /** CPF/CNPJ mascarado para exibição (LGPD: o dado completo fica só no backend) */
  document: string
  /** taxa de administração sobre a receita líquida de comissões OTA */
  managementFee: number
  payoutDay: number
}

/** meios de pagamento do gateway próprio; `ota` = recebido e repassado pela plataforma de reserva */
export type PayMethod = 'pix' | 'credit' | 'boleto' | 'ota'
export type DirectMethod = Exclude<PayMethod, 'ota'>

export type ReservationStatus = 'confirmed' | 'checked-in' | 'completed' | 'cancelled'

export interface Reservation {
  id: string
  unitId: string
  channel: ChannelId
  /** código da reserva no canal de origem (idempotência da sincronização) */
  externalRef: string
  guest: string
  guests: number
  checkIn: ISODate
  checkOut: ISODate
  nights: number
  /** valor das diárias (sem limpeza) */
  accommodation: Cents
  /**
   * diária de cada noite, na ordem de checkIn a checkOut (soma exata = accommodation).
   * Ausente em fontes que só informam o total: a receita é então rateada por noite.
   */
  nightly?: Cents[]
  cleaningFee: Cents
  /** comissão do canal; em reserva direta, a taxa do gateway (MDR) */
  channelFee: Cents
  /** só em reserva direta: como o hóspede pagou no gateway próprio */
  payment?: { method: DirectMethod; installments: number }
  status: ReservationStatus
  bookedAt: ISODate
  rating?: number
}

export type TaskKind = 'cleaning' | 'inspection' | 'maintenance' | 'checkin' | 'laundry'
export type TaskStatus = 'pending' | 'in-progress' | 'done' | 'blocked'

export interface OpsTask {
  id: string
  unitId: string
  kind: TaskKind
  date: ISODate
  title: string
  assignee: string
  status: TaskStatus
  cost: Cents
  reservationId?: string
  /** despesa que entra no extrato do proprietário */
  billableToOwner: boolean
}

export interface PriceSuggestion {
  date: ISODate
  base: Cents
  suggested: Cents
  factors: { label: string; multiplier: number }[]
  minNights: number
}

export interface Statement {
  ownerId: string
  month: string // YYYY-MM
  units: string[]
  nights: number
  availableNights: number
  grossAccommodation: Cents
  cleaningRevenue: Cents
  channelFees: Cents
  managementFee: Cents
  cleaningCosts: Cents
  maintenance: Cents
  fixedCosts: Cents
  /** retenção de tributos aplicável à pessoa do proprietário (parametrizável) */
  taxes: Cents
  payout: Cents
  lines: { label: string; amount: Cents; kind: 'credit' | 'debit' | 'total' }[]
}
