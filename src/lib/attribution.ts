/**
 * Origem do lead (first-touch da sessão): UTMs, referrer e página de entrada.
 * Capturada no carregamento — antes que âncoras e replaceState alterem a URL —
 * e anexada ao formulário. Sem cookies nem dados pessoais.
 */
const KEY = 'ms:attribution'
const UTM = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'gclid', 'fbclid'] as const

export type Attribution = Partial<Record<(typeof UTM)[number], string>> & {
  landing: string
  referrer?: string
  firstSeen: string
}

function capture(): Attribution | null {
  if (typeof window === 'undefined') return null
  try {
    const saved = sessionStorage.getItem(KEY)
    if (saved) return JSON.parse(saved) as Attribution
    const q = new URLSearchParams(window.location.search)
    const a: Attribution = {
      landing: window.location.pathname + window.location.search + window.location.hash,
      referrer: document.referrer && !document.referrer.startsWith(window.location.origin) ? document.referrer : undefined,
      firstSeen: new Date().toISOString(),
    }
    UTM.forEach((k) => {
      const v = q.get(k)
      if (v) a[k] = v.slice(0, 200)
    })
    sessionStorage.setItem(KEY, JSON.stringify(a))
    return a
  } catch {
    return null // storage bloqueado (modo privado etc.): segue sem atribuição
  }
}

const attribution = capture()

export const getAttribution = () => attribution
