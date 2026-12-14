import { useEffect, useState } from 'react'
import { parseInventory, type Inventory } from './inventoryCore'

export * from './inventoryCore'

/* ---------------- carga ---------------- */

const cache = new Map<string, Promise<Inventory>>()

export function loadInventory(src: string, timeoutMs = 8000): Promise<Inventory> {
  const hit = cache.get(src)
  if (hit) return hit
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), timeoutMs)
  const pending = fetch(src, { signal: ctrl.signal, cache: 'no-cache' })
    .then((r) => {
      if (!r.ok) throw new Error(`planilha indisponível (${r.status})`)
      return r.text()
    })
    .then(parseInventory)
    .catch((e: Error) => {
      cache.delete(src)
      throw new Error(e.name === 'AbortError' ? 'planilha não respondeu a tempo' : e.message)
    })
    .finally(() => clearTimeout(timer))
  cache.set(src, pending)
  return pending
}

export type InventoryState =
  | { state: 'off' }
  | { state: 'loading' }
  | { state: 'ready'; data: Inventory }
  | { state: 'error'; message: string }

/** Disponibilidade do loteamento (`src` vazio = planilha não configurada). */
export function useInventory(src: string | undefined, enabled = true): InventoryState {
  const [s, set] = useState<InventoryState>(src ? { state: 'loading' } : { state: 'off' })
  useEffect(() => {
    if (!src || !enabled) return
    let alive = true
    loadInventory(src).then(
      (data) => alive && set({ state: 'ready', data }),
      (e: Error) => alive && set({ state: 'error', message: e.message }),
    )
    return () => {
      alive = false
    }
  }, [src, enabled])
  return s
}

/** Situação comercial de um conjunto de lotes: o pior status vale para o conjunto; preços somam. */
