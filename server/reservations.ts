/**
 * Pré-reserva de lotes integrada ao CRM (Vercel Function: api/reservas.ts).
 *
 * Fluxo de um POST:
 *  1. valida o pedido (formato, consentimento LGPD, honeypot) e limita a taxa por IP;
 *  2. consulta a planilha comercial (fonte da verdade): lote vendido/reservado/bloqueado → 409;
 *  3. trava TODOS os lotes de forma atômica no Redis (tudo ou nada, com expiração) → 409 se algum já está preso;
 *  4. entrega o lead ao CRM por webhook assinado (HMAC-SHA256). Se o CRM falhar, a trava é desfeita (502):
 *     não existe pré-reserva que o comercial não conheça.
 *
 * O Redis guarda só protocolo e validade (sem dados pessoais). Os dados do cliente vão apenas ao CRM.
 * Não é contrato nem reserva definitiva: é prioridade de atendimento por tempo limitado, confirmada pelo comercial.
 */

// extensões .js explícitas: o runtime Node (ESM) da Vercel não resolve imports sem extensão
import { lotsStatus, parseInventory, type LotStatus } from '../src/lib/inventoryCore.js'
import { lotId, normQuadra } from '../src/lib/ids.js'
import { CONSENT_TEXT, CONSENT_VERSION } from '../src/lib/reservationTerms.js'

/** Loteamentos com planta no site (mantido em sincronia com o registro por teste automatizado). */
export const RESERVABLE_DEVELOPMENTS = ['bougainville', 'alto-bellevue'] as const

export { CONSENT_TEXT, CONSENT_VERSION }

export type Env = Record<string, string | undefined>

/* ------------------------------------------------------------------ */
/* Armazenamento: Redis (Upstash / Vercel KV, via REST) ou memória      */
/* ------------------------------------------------------------------ */

export interface LockStore {
  /** grava todas as chaves só se NENHUMA existir (atômico), com expiração em segundos */
  acquireAll(keys: string[], value: string, ttlSec: number): Promise<boolean>
  /** remove as chaves; com `expect`, só as que ainda guardam aquele valor (não apaga reserva de outro) */
  releaseAll(keys: string[], expect?: string): Promise<void>
  /** pares chave/valor com o prefixo */
  list(prefix: string): Promise<{ key: string; value: string }[]>
  /** contador com janela de expiração (limite de taxa) */
  incr(key: string, ttlSec: number): Promise<number>
}

export function memoryStore(now: () => number = Date.now): LockStore {
  const data = new Map<string, { value: string; exp: number }>()
  const live = (k: string) => {
    const e = data.get(k)
    if (e && e.exp <= now()) data.delete(k)
    return data.get(k)
  }
  return {
    async acquireAll(keys, value, ttl) {
      if (keys.some((k) => live(k))) return false
      keys.forEach((k) => data.set(k, { value, exp: now() + ttl * 1000 }))
      return true
    },
    async releaseAll(keys, expect) {
      keys.forEach((k) => {
        const e = live(k)
        if (e && (expect === undefined || e.value === expect)) data.delete(k)
      })
    },
    async list(prefix) {
      return [...data.keys()].filter((k) => k.startsWith(prefix) && live(k)).map((k) => ({ key: k, value: data.get(k)!.value }))
    },
    async incr(key, ttl) {
      const e = live(key)
      const n = (e ? Number(e.value) : 0) + 1
      data.set(key, { value: String(n), exp: e?.exp ?? now() + ttl * 1000 })
      return n
    },
  }
}

const LUA_ACQUIRE = `for _,k in ipairs(KEYS) do if redis.call('EXISTS',k)==1 then return 0 end end
for _,k in ipairs(KEYS) do redis.call('SET',k,ARGV[1],'EX',tonumber(ARGV[2])) end
return 1`
const LUA_RELEASE = `for _,k in ipairs(KEYS) do if ARGV[1]=='' or redis.call('GET',k)==ARGV[1] then redis.call('DEL',k) end end
return 1`
const LUA_INCR = `local n=redis.call('INCR',KEYS[1]) if n==1 then redis.call('EXPIRE',KEYS[1],tonumber(ARGV[1])) end return n`

/** Redis via API REST (Upstash ou Vercel KV). Sem dependência: um POST por comando. */
export function redisStore(url: string, token: string, f: typeof fetch = fetch): LockStore {
  const cmd = async <T>(args: (string | number)[]): Promise<T> => {
    const r = await f(url, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(args),
    })
    const j = (await r.json()) as { result?: T; error?: string }
    if (!r.ok || j.error) throw new Error(`redis: ${j.error ?? r.status}`)
    return j.result as T
  }
  return {
    async acquireAll(keys, value, ttl) {
      return (await cmd<number>(['EVAL', LUA_ACQUIRE, keys.length, ...keys, value, ttl])) === 1
    },
    async releaseAll(keys, expect) {
      await cmd(['EVAL', LUA_RELEASE, keys.length, ...keys, expect ?? ''])
    },
    async list(prefix) {
      const keys: string[] = []
      let cursor = '0'
      do {
        const [next, batch] = await cmd<[string, string[]]>(['SCAN', cursor, 'MATCH', `${prefix}*`, 'COUNT', 1000])
        keys.push(...batch)
        cursor = next
      } while (cursor !== '0')
      if (!keys.length) return []
      const values = await cmd<(string | null)[]>(['MGET', ...keys])
      return keys.flatMap((key, i) => (values[i] ? [{ key, value: values[i]! }] : []))
    },
    async incr(key, ttl) {
      return cmd<number>(['EVAL', LUA_INCR, 1, key, ttl])
    },
  }
}

/* ------------------------------------------------------------------ */
/* Validação                                                            */
/* ------------------------------------------------------------------ */

export interface ReservationInput {
  dev: string
  q: string
  ns: number[]
  name: string
  email: string
  phone: string
  consent: boolean
  /** campo invisível: robôs preenchem, pessoas não */
  website?: string
  configuration?: string
  estimate?: string
  attribution?: Record<string, string>
}

const str = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '')

export function validate(body: unknown): { ok: true; value: ReservationInput } | { ok: false; error: string } {
  if (!body || typeof body !== 'object') return { ok: false, error: 'Pedido inválido.' }
  const b = body as Record<string, unknown>
  const dev = str(b.dev, 60)
  if (!(RESERVABLE_DEVELOPMENTS as readonly string[]).includes(dev)) return { ok: false, error: 'Empreendimento inválido.' }
  const q = normQuadra(str(b.q, 4))
  if (!/^(\d{1,3}|[A-Z]{1,2})$/.test(q)) return { ok: false, error: 'Quadra inválida.' }
  const ns = Array.isArray(b.ns) ? b.ns : []
  if (!ns.length || ns.length > 4 || !ns.every((n) => Number.isInteger(n) && n > 0 && n < 1000) || new Set(ns).size !== ns.length) {
    return { ok: false, error: 'Selecione de 1 a 4 lotes.' }
  }
  const name = str(b.name, 120)
  const email = str(b.email, 160).toLowerCase()
  const phone = str(b.phone, 30)
  if (name.length < 2) return { ok: false, error: 'Informe seu nome.' }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return { ok: false, error: 'E-mail inválido.' }
  if (phone.replace(/\D/g, '').length < 10) return { ok: false, error: 'Telefone com DDD.' }
  if (b.consent !== true) return { ok: false, error: 'O consentimento é necessário para registrar a pré-reserva.' }
  const attribution = b.attribution && typeof b.attribution === 'object'
    ? Object.fromEntries(Object.entries(b.attribution as Record<string, unknown>).slice(0, 12).map(([k, v]) => [k.slice(0, 40), str(v, 200)]))
    : undefined
  return {
    ok: true,
    value: {
      dev, q, ns: [...(ns as number[])].sort((a, z) => a - z), name, email, phone, consent: true,
      website: str(b.website, 200),
      configuration: str(b.configuration, 1200) || undefined,
      estimate: str(b.estimate, 200) || undefined,
      attribution,
    },
  }
}

/* ------------------------------------------------------------------ */
/* Handler                                                              */
/* ------------------------------------------------------------------ */

export interface Deps {
  store: LockStore | null
  fetch: typeof fetch
  now: () => number
}

const PREFIX = 'ms:reserva:'
const keyOf = (dev: string, q: string, n: number) => `${PREFIX}${dev}:${lotId(q, n)}`
const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } })

/** Store a partir das variáveis da Vercel (KV ou Upstash). Memória só fora de produção ou se pedido explicitamente. */
export function storeFromEnv(env: Env): LockStore | null {
  const url = env.KV_REST_API_URL || env.UPSTASH_REDIS_REST_URL
  const token = env.KV_REST_API_TOKEN || env.UPSTASH_REDIS_REST_TOKEN
  if (url && token) return redisStore(url, token)
  if (env.VERCEL_ENV !== 'production' || env.RESERVATION_STORE === 'memory') return memoryStore()
  return null
}

const envKey = (dev: string) => dev.toUpperCase().replace(/[^A-Z0-9]/g, '_')

export function protocol(now: number) {
  const r = new Uint8Array(3)
  crypto.getRandomValues(r)
  return `MS-${now.toString(36).slice(-4).toUpperCase()}${[...r].map((b) => b.toString(36).padStart(2, '0')).join('').slice(0, 4).toUpperCase()}`
}

/**
 * Comparação de segredo em tempo constante: compara os SHA-256 (mesmo tamanho) byte a byte sem
 * retorno antecipado, para o tempo de resposta não revelar quantos caracteres do token acertaram.
 */
export async function sameSecret(a: string, b: string) {
  const enc = new TextEncoder()
  const [x, y] = await Promise.all([crypto.subtle.digest('SHA-256', enc.encode(a)), crypto.subtle.digest('SHA-256', enc.encode(b))])
  const u = new Uint8Array(x)
  const v = new Uint8Array(y)
  let diff = 0
  for (let i = 0; i < u.length; i++) diff |= u[i] ^ v[i]
  return diff === 0
}

async function hmac(secret: string, body: string) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(body))
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

/** Situação na planilha comercial; null quando não há planilha ou ela não respondeu. */
async function sheetStatus(env: Env, deps: Deps, v: ReservationInput): Promise<{ status: LotStatus | null; consulted: boolean }> {
  const src = env[`INVENTORY_${envKey(v.dev)}`] || env[`VITE_INVENTORY_${envKey(v.dev)}`]
  if (!src) return { status: null, consulted: false }
  try {
    const r = await deps.fetch(src, { signal: AbortSignal.timeout(5000) })
    if (!r.ok) return { status: null, consulted: false }
    const st = lotsStatus(parseInventory(await r.text()), v.q, v.ns)
    return { status: st?.status ?? null, consulted: true }
  } catch {
    return { status: null, consulted: false }
  }
}

export async function handleReservations(req: Request, env: Env, deps: Deps): Promise<Response> {
  const url = new URL(req.url)
  const ttlHours = Math.min(168, Math.max(1, Number(env.RESERVATION_TTL_HOURS) || 48))
  const isProd = env.VERCEL_ENV === 'production'

  if (!deps.store) return json({ error: 'Pré-reserva indisponível no momento.', code: 'sem-armazenamento' }, 503)
  const store = deps.store

  /* ---- lista de lotes pré-reservados (sem dados pessoais) ---- */
  if (req.method === 'GET') {
    const dev = url.searchParams.get('dev') ?? ''
    if (!(RESERVABLE_DEVELOPMENTS as readonly string[]).includes(dev)) return json({ error: 'Empreendimento inválido.' }, 400)
    const rows = await store.list(`${PREFIX}${dev}:`)
    const reservations = rows.flatMap(({ key, value }) => {
      try {
        const { until } = JSON.parse(value) as { until: string }
        return [{ id: key.slice(`${PREFIX}${dev}:`.length), until }]
      } catch {
        return []
      }
    })
    return json({ dev, ttlHours, reservations })
  }

  /* ---- liberação pelo CRM (negócio perdido, venda concluída, expiração manual) ---- */
  if (req.method === 'DELETE') {
    const auth = req.headers.get('authorization') ?? ''
    if (!env.RESERVATION_ADMIN_TOKEN || !(await sameSecret(auth, `Bearer ${env.RESERVATION_ADMIN_TOKEN}`))) return json({ error: 'Não autorizado.' }, 401)
    const body = (await req.json().catch(() => null)) as { dev?: string; q?: string; ns?: number[] } | null
    const dev = body?.dev ?? ''
    if (!(RESERVABLE_DEVELOPMENTS as readonly string[]).includes(dev) || !body?.q || !Array.isArray(body.ns)) {
      return json({ error: 'Informe dev, q e ns.' }, 400)
    }
    await store.releaseAll(body.ns.map((n) => keyOf(dev, normQuadra(body.q!), n)))
    return new Response(null, { status: 204 })
  }

  if (req.method !== 'POST') return json({ error: 'Método não suportado.' }, 405)

  /* ---- pré-reserva ---- */
  if (!env.CRM_WEBHOOK_URL && isProd) return json({ error: 'Pré-reserva indisponível no momento.', code: 'sem-crm' }, 503)

  const ip = (req.headers.get('x-forwarded-for') ?? '').split(',')[0].trim() || 'anon'
  if ((await store.incr(`ms:rl:${ip}`, 600)) > 5) return json({ error: 'Muitas tentativas. Tente novamente em alguns minutos.' }, 429)

  const parsed = validate(await req.json().catch(() => null))
  if (!parsed.ok) return json({ error: parsed.error }, 400)
  const v = parsed.value
  if (v.website) return json({ error: 'Pedido inválido.' }, 400)

  const sheet = await sheetStatus(env, deps, v)
  if (sheet.status && sheet.status !== 'disponivel') {
    return json({ error: 'Este lote não está disponível para pré-reserva.', code: 'indisponivel', status: sheet.status }, 409)
  }

  const now = deps.now()
  const prot = protocol(now)
  const until = new Date(now + ttlHours * 3600_000).toISOString()
  const keys = v.ns.map((n) => keyOf(v.dev, v.q, n))
  const lockValue = JSON.stringify({ protocol: prot, until })
  if (!(await store.acquireAll(keys, lockValue, ttlHours * 3600))) {
    return json({ error: 'Um dos lotes acabou de ser pré-reservado por outra pessoa.', code: 'reservado' }, 409)
  }

  const event = {
    event: 'lote.pre_reserva',
    protocolo: prot,
    criadoEm: new Date(now).toISOString(),
    expiraEm: until,
    empreendimento: v.dev,
    quadra: v.q,
    lotes: v.ns,
    ids: v.ns.map((n) => lotId(v.q, n)),
    situacaoPlanilha: sheet.consulted ? (sheet.status ?? 'nao-cadastrado') : 'nao-consultada',
    lead: { nome: v.name, email: v.email, telefone: v.phone },
    consentimento: { aceito: true, versao: CONSENT_VERSION, texto: CONSENT_TEXT, em: new Date(now).toISOString() },
    configuracao: v.configuration,
    estimativa: v.estimate,
    origem: 'site-modularswiss',
    atribuicao: v.attribution,
  }

  if (env.CRM_WEBHOOK_URL) {
    const body = JSON.stringify(event)
    const headers: Record<string, string> = { 'Content-Type': 'application/json', 'X-ModularSwiss-Event': 'lote.pre_reserva' }
    if (env.CRM_WEBHOOK_SECRET) headers['X-ModularSwiss-Signature'] = `sha256=${await hmac(env.CRM_WEBHOOK_SECRET, body)}`
    let delivered = false
    try {
      const r = await deps.fetch(env.CRM_WEBHOOK_URL, { method: 'POST', headers, body, signal: AbortSignal.timeout(8000) })
      delivered = r.ok
    } catch {
      delivered = false
    }
    if (!delivered) {
      await store.releaseAll(keys, lockValue)
      return json({ error: 'Não conseguimos registrar a pré-reserva agora. Fale com o comercial.', code: 'crm' }, 502)
    }
  }

  return json({ protocol: prot, until, ids: event.ids, ttlHours }, 201)
}
