import { useCallback, useEffect, useState } from 'react'
import type { Inventory, LotStatus } from './inventoryCore'

/**
 * Pré-reserva de lotes pelo site (api/reservas → trava atômica + lead no CRM).
 * Ativada por VITE_RESERVAS=1 depois que KV e CRM estiverem configurados na Vercel (docs/reservas-crm.md).
 */
export const RESERVATIONS_ENABLED = import.meta.env.VITE_RESERVAS === '1'
const ENDPOINT = '/api/reservas'

/** lote → validade da pré-reserva (ISO) */
export type ReservationMap = Map<string, string>

export function useReservations(dev: string, enabled: boolean) {
  const [data, setData] = useState<ReservationMap | null>(null)
  const [tick, setTick] = useState(0)
  useEffect(() => {
    if (!enabled || !RESERVATIONS_ENABLED) return
    let alive = true
    fetch(`${ENDPOINT}?dev=${encodeURIComponent(dev)}`, { cache: 'no-store' })
      .then((r) => (r.ok ? (r.json() as Promise<{ reservations: { id: string; until: string }[] }>) : null))
      .then((j) => {
        if (!alive || !j) return
        const now = Date.now()
        setData(new Map(j.reservations.filter((r) => Date.parse(r.until) > now).map((r) => [r.id, r.until])))
      })
      .catch(() => alive && setData(null))
    return () => {
      alive = false
    }
  }, [dev, enabled, tick])
  const refresh = useCallback(() => setTick((t) => t + 1), [])
  return { data: RESERVATIONS_ENABLED ? data : null, refresh }
}

/**
 * Sobrepõe as pré-reservas do site à planilha: lote disponível (ou fora da planilha) com
 * pré-reserva ativa aparece como reservado. Vendido/bloqueado na planilha prevalecem.
 */
export function withReservations(inv: Inventory | null, res: ReservationMap | null): Inventory | null {
  if (!res?.size) return inv
  const entries = new Map(inv?.entries ?? [])
  const counts: Record<LotStatus, number> = inv ? { ...inv.counts } : { disponivel: 0, reservado: 0, vendido: 0, bloqueado: 0 }
  res.forEach((_, id) => {
    const cur = entries.get(id)
    if (cur && cur.status !== 'disponivel') return
    if (cur) counts.disponivel--
    counts.reservado++
    entries.set(id, { ...cur, status: 'reservado', note: 'Pré-reservado pelo site' })
  })
  return { ...(inv ?? { issues: [] }), entries, counts }
}

export interface ReservationRequest {
  dev: string
  q: string
  ns: number[]
  name: string
  email: string
  phone: string
  consent: boolean
  website?: string
  configuration?: string
  estimate?: string
  attribution?: Record<string, string>
}

export type ReservationResult =
  | { ok: true; protocol: string; until: string; ids: string[] }
  | { ok: false; status: number; error: string; code?: string }

export async function reserveLots(req: ReservationRequest): Promise<ReservationResult> {
  try {
    const r = await fetch(ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(req) })
    const j = (await r.json().catch(() => ({}))) as Record<string, unknown>
    if (r.ok) return { ok: true, protocol: String(j.protocol), until: String(j.until), ids: (j.ids as string[]) ?? [] }
    return { ok: false, status: r.status, error: String(j.error ?? 'Não foi possível registrar a pré-reserva.'), code: j.code as string | undefined }
  } catch {
    return { ok: false, status: 0, error: 'Sem conexão. Tente novamente ou fale com o comercial.' }
  }
}

export const untilLabel = (iso: string) =>
  new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })
