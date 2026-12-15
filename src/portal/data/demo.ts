/**
 * Base de DEMONSTRAÇÃO, gerada de forma determinística (semente fixa).
 * Substituída pela API do backend em produção (ver src/portal/integrations).
 * Nenhum número aqui é histórico real ou projeção de rentabilidade.
 */
import { CHANNELS } from '../domain/channels'
import { addDays, diffDays, toDate } from '../domain/dates'
import { suggestPrice } from '../domain/pricing'
import { gatewayFee } from '../domain/finance'
import { allocateCents } from '../domain/metrics'
import type { ChannelId, DirectMethod, ISODate, OpsTask, Owner, Reservation, Unit } from '../domain/types'

export const TODAY: ISODate = '2026-12-15'
const HISTORY_FROM: ISODate = '2026-01-01'
const HORIZON_TO: ISODate = '2027-06-30'

function rng(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = s
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const R = (v: number) => Math.round(v * 100) // reais -> centavos

export const OWNERS: Owner[] = [
  { id: 'own-1', name: 'Família Albuquerque', taxpayer: 'pf', document: '***.482.117-**', managementFee: 0.2, payoutDay: 10 },
  { id: 'own-2', name: 'Marina Toledo', taxpayer: 'pf', document: '***.903.554-**', managementFee: 0.2, payoutDay: 10 },
  { id: 'own-3', name: 'Holding RCM Participações', taxpayer: 'pj', document: '**.215.903/0001-**', managementFee: 0.18, payoutDay: 10 },
]

const IMG = '/images/empreendimentos/bougainville'
export const UNITS: Unit[] = [
  { id: 'u-p01', code: 'BGV-P01', name: 'Padrão 01', typology: 'padrao', ownerId: 'own-1', bedrooms: 3, maxGuests: 6, baseRate: R(780), minRate: R(520), maxRate: R(1900), cleaningFee: R(220), minNights: 2, channels: ['airbnb', 'booking', 'decolar', 'direct', 'google'], image: `${IMG}/tip-padrao.webp` },
  { id: 'u-p02', code: 'BGV-P02', name: 'Padrão 02', typology: 'padrao', ownerId: 'own-2', bedrooms: 3, maxGuests: 6, baseRate: R(780), minRate: R(520), maxRate: R(1900), cleaningFee: R(220), minNights: 2, channels: ['airbnb', 'booking', 'expedia', 'direct', 'google', 'tripadvisor'], image: `${IMG}/padrao-fachada.webp` },
  { id: 'u-p03', code: 'BGV-P03', name: 'Padrão 03', typology: 'padrao', ownerId: 'own-3', bedrooms: 3, maxGuests: 6, baseRate: R(760), minRate: R(500), maxRate: R(1850), cleaningFee: R(220), minNights: 2, channels: ['airbnb', 'booking', 'expedia', 'direct', 'google'], image: `${IMG}/padrao-gourmet.webp` },
  { id: 'u-d01', code: 'BGV-D01', name: 'Dupla 01', typology: 'dupla', ownerId: 'own-1', bedrooms: 4, maxGuests: 10, baseRate: R(1450), minRate: R(950), maxRate: R(3600), cleaningFee: R(380), minNights: 2, channels: ['airbnb', 'booking', 'vrbo', 'expedia', 'direct', 'google'], image: `${IMG}/tip-dupla.webp` },
  { id: 'u-d02', code: 'BGV-D02', name: 'Dupla 02', typology: 'dupla', ownerId: 'own-3', bedrooms: 4, maxGuests: 10, baseRate: R(1450), minRate: R(950), maxRate: R(3600), cleaningFee: R(380), minNights: 2, channels: ['airbnb', 'booking', 'vrbo', 'decolar', 'direct', 'google'], image: `${IMG}/dupla-fachada.webp` },
  { id: 'u-e01', code: 'BGV-E01', name: 'Esquina 01', typology: 'esquina', ownerId: 'own-3', bedrooms: 5, maxGuests: 12, baseRate: R(2700), minRate: R(1800), maxRate: R(6500), cleaningFee: R(560), minNights: 3, channels: ['airbnb', 'booking', 'vrbo', 'expedia', 'direct', 'google'], image: `${IMG}/tip-esquina.webp` },
]

const GUESTS = ['Ana Beatriz L.', 'Rafael M.', 'Juliana C.', 'Pedro H.', 'Camila S.', 'Lucas A.', 'Fernanda R.', 'Bruno T.', 'Larissa P.', 'Gustavo F.', 'Mariana V.', 'Thiago N.', 'Patrícia G.', 'Eduardo B.', 'Renata O.', 'Diego K.', 'Aline M.', 'Felipe D.', 'Carolina E.', 'Rodrigo J.']

/** mix de canal-alvo por peso; reserva direta cresce à medida que a marca amadurece */
const CHANNEL_WEIGHT: Partial<Record<ChannelId, number>> = { airbnb: 0.38, booking: 0.24, expedia: 0.08, vrbo: 0.1, decolar: 0.05, direct: 0.15 }

/** probabilidade de iniciar uma estadia na data (demanda latente) */
function demand(date: ISODate) {
  const m = Number(date.slice(5, 7))
  const base = [0.32, 0.22, 0.2, 0.24, 0.24, 0.42, 0.55, 0.4, 0.26, 0.25, 0.27, 0.36][m - 1]
  const wd = toDate(date).getUTCDay()
  return base * (wd === 4 || wd === 5 ? 1.7 : wd === 6 ? 0.9 : 0.75)
}

function build() {
  const rand = rng(20261215)
  const reservations: Reservation[] = []
  const tasks: OpsTask[] = []
  const booked = new Map<string, number>() // date -> unidades ocupadas
  const ctx = { today: TODAY, bookedShare: (d: ISODate) => (booked.get(d) ?? 0) / UNITS.length }

  let seq = 1000
  for (const unit of UNITS) {
    let d = HISTORY_FROM
    while (d < HORIZON_TO) {
      const lead = diffDays(TODAY, d)
      // no futuro, só parte da demanda já converteu (curva de pacing)
      const conversion = lead <= 0 ? 1 : lead <= 14 ? 0.85 : lead <= 45 ? 0.55 : lead <= 120 ? 0.28 : 0.1
      if (rand() < demand(d) * conversion) {
        const price = suggestPrice(unit, d, ctx)
        const nights = Math.max(price.minNights, 2 + Math.floor(rand() * (unit.typology === 'padrao' ? 3 : 4)))
        const checkOut = addDays(d, nights)
        const options = unit.channels.filter((c) => CHANNEL_WEIGHT[c])
        let r = rand() * options.reduce((a, c) => a + (CHANNEL_WEIGHT[c] ?? 0), 0)
        const channel = options.find((c) => (r -= CHANNEL_WEIGHT[c] ?? 0) <= 0) ?? options[0]
        const base = Array.from({ length: nights }, (_, i) => suggestPrice(unit, addDays(d, i), ctx).suggested)
        const factor = 0.94 + rand() * 0.1
        const accommodation = Math.round(base.reduce((a, v) => a + v, 0) * factor)
        const nightly = allocateCents(accommodation, base)
        const cancelled = rand() < 0.05
        const status: Reservation['status'] = cancelled ? 'cancelled' : checkOut <= TODAY ? 'completed' : d <= TODAY ? 'checked-in' : 'confirmed'
        const id = `R${seq++}`
        const gross = accommodation + unit.cleaningFee
        // meio de pagamento da reserva direta (gerador separado: não altera a sequência principal)
        let payment: Reservation['payment']
        if (channel === 'direct') {
          const p = rng(seq * 31)()
          const method: DirectMethod = p < 0.58 ? 'pix' : p < 0.92 ? 'credit' : 'boleto'
          payment = { method, installments: method === 'credit' ? 1 + Math.floor(rng(seq * 17)() * 6) : 1 }
        }
        reservations.push({
          id, unitId: unit.id, channel,
          externalRef: `${channel.slice(0, 3).toUpperCase()}-${(seq * 7919).toString(36).toUpperCase()}`,
          guest: GUESTS[Math.floor(rand() * GUESTS.length)],
          guests: Math.min(unit.maxGuests, 2 + Math.floor(rand() * (unit.maxGuests - 1))),
          checkIn: d, checkOut, nights, accommodation, nightly,
          cleaningFee: unit.cleaningFee,
          channelFee: payment ? gatewayFee(payment.method, gross, payment.installments) : Math.round(gross * CHANNELS[channel].hostFee),
          payment,
          status,
          // reserva futura foi feita até hoje; passada, com antecedência de até 60 dias
          bookedAt: lead > 0 ? addDays(TODAY, -Math.floor(rand() * Math.min(45, 150 - Math.min(lead, 149)))) : addDays(d, -Math.max(1, Math.floor(rand() * 60))),
          rating: status === 'completed' && rand() < 0.75 ? (rand() < 0.82 ? 5 : 4) : undefined,
        })
        if (!cancelled) {
          for (let i = 0; i < nights; i++) {
            const n = addDays(d, i)
            booked.set(n, (booked.get(n) ?? 0) + 1)
          }
          const done = checkOut < TODAY
          tasks.push({
            id: `T${seq}c`, unitId: unit.id, kind: 'cleaning', date: checkOut,
            title: 'Limpeza de saída + enxoval', assignee: rand() < 0.5 ? 'Equipe Norte' : 'Equipe Sul',
            status: done ? 'done' : checkOut === TODAY ? 'in-progress' : 'pending',
            cost: Math.round(unit.cleaningFee * 0.85), reservationId: id, billableToOwner: true,
          })
          tasks.push({
            id: `T${seq}i`, unitId: unit.id, kind: 'checkin', date: d,
            title: `Check-in ${nights} noites · fechadura digital`, assignee: 'Concierge',
            status: d < TODAY ? 'done' : 'pending', cost: 0, reservationId: id, billableToOwner: false,
          })
        }
        d = addDays(checkOut, rand() < 0.3 ? 0 : 1 + Math.floor(rand() * 3))
      } else d = addDays(d, 1)
    }
    // manutenção preventiva trimestral + ocorrências
    for (const md of ['03-12', '06-05', '09-10', '12-02']) {
      const date = `2026-${md}`
      tasks.push({ id: `T${seq++}m`, unitId: unit.id, kind: 'inspection', date, title: 'Preventiva trimestral: piscina, HVAC, estanqueidade', assignee: 'Manutenção', status: 'done', cost: R(unit.typology === 'esquina' ? 640 : 420), billableToOwner: true })
    }
    if (rand() < 0.7) tasks.push({ id: `T${seq++}x`, unitId: unit.id, kind: 'maintenance', date: addDays(TODAY, Math.floor(rand() * 6)), title: rand() < 0.5 ? 'Troca de bomba da piscina' : 'Ajuste de esquadria da suíte', assignee: 'Manutenção', status: rand() < 0.4 ? 'blocked' : 'pending', cost: R(380 + Math.floor(rand() * 900)), billableToOwner: true })
  }
  reservations.sort((a, b) => a.checkIn.localeCompare(b.checkIn))
  tasks.sort((a, b) => a.date.localeCompare(b.date))
  return { reservations, tasks, ctx }
}

const built = build()
export const RESERVATIONS = built.reservations
export const TASKS = built.tasks
export const PRICING_CTX = built.ctx
