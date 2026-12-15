/**
 * Estado compartilhável por URL (query string), sem roteador.
 * Ex.: /?empreendimento=bougainville&tipologia=dupla&lote=A-15#bougainville-lotes
 * Usa replaceState: não polui o histórico de navegação.
 */
export function readParam(key: string): string | null {
  if (typeof window === 'undefined') return null
  return new URLSearchParams(window.location.search).get(key)
}

export function writeParams(patch: Record<string, string | null | undefined>) {
  if (typeof window === 'undefined') return
  const url = new URL(window.location.href)
  Object.entries(patch).forEach(([k, v]) => (v ? url.searchParams.set(k, v) : url.searchParams.delete(k)))
  window.history.replaceState(window.history.state, '', url)
}
