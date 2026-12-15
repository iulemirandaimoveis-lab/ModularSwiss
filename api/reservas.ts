/**
 * POST /api/reservas    → pré-reserva de lotes (trava atômica + lead no CRM)
 * GET  /api/reservas?dev=<slug> → lotes pré-reservados ativos (sem dados pessoais)
 * DELETE /api/reservas  → liberação pelo CRM (Authorization: Bearer RESERVATION_ADMIN_TOKEN)
 * Configuração: docs/reservas-crm.md
 */
import { handleReservations, storeFromEnv } from '../server/reservations.js'

declare const process: { env: Record<string, string | undefined> }

const store = storeFromEnv(process.env)

export default {
  fetch(request: Request) {
    return handleReservations(request, process.env, { store, fetch, now: Date.now })
  },
}
