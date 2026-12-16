import { describe, expect, it, vi } from 'vitest'
import {
  sameSecret,
  CONSENT_VERSION, RESERVABLE_DEVELOPMENTS, handleReservations, memoryStore, redisStore, storeFromEnv, validate,
  type Deps, type Env, type LockStore,
} from '../reservations'
import { PLANNED_DEVELOPMENTS } from '../../src/data/developments'

const URL_ = 'https://site.test/api/reservas'
const CRM = 'https://crm.test/hook'
const SHEET = 'https://planilha.test/alto.csv'

const body = (over: Record<string, unknown> = {}) => ({
  dev: 'alto-bellevue', q: 'a', ns: [4, 3], name: 'Maria Souza', email: 'Maria@Exemplo.com.br', phone: '(87) 99999-0000', consent: true,
  ...over,
})

const post = (b: unknown, ip = '10.0.0.1') =>
  new Request(URL_, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-forwarded-for': ip }, body: JSON.stringify(b) })

type Call = { url: string; init?: RequestInit }

function setup(opts: { crmOk?: boolean; sheet?: string; store?: LockStore; now?: () => number; env?: Env } = {}) {
  const calls: Call[] = []
  const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input)
    calls.push({ url, init })
    if (url === CRM) return new Response('{}', { status: opts.crmOk === false ? 500 : 200 })
    if (url === SHEET) return new Response(opts.sheet ?? '', { status: opts.sheet ? 200 : 404 })
    return new Response('not found', { status: 404 })
  }) as unknown as typeof fetch
  const now = opts.now ?? (() => Date.parse('2026-12-14T12:00:00Z'))
  const deps: Deps = { store: opts.store ?? memoryStore(now), fetch: fetchMock, now }
  const env: Env = { CRM_WEBHOOK_URL: CRM, CRM_WEBHOOK_SECRET: 's3gredo', INVENTORY_ALTO_BELLEVUE: opts.sheet ? SHEET : undefined, ...opts.env }
  const call = (req: Request) => handleReservations(req, env, deps)
  return { call, calls, deps, env }
}

describe('validação do pedido', () => {
  it('normaliza quadra, e-mail e ordem dos lotes', () => {
    const r = validate(body())
    expect(r.ok && r.value).toMatchObject({ q: 'A', ns: [3, 4], email: 'maria@exemplo.com.br' })
  })
  it.each([
    [{ dev: 'outro' }, /Empreendimento/],
    [{ q: 'quadra' }, /Quadra/],
    [{ ns: [] }, /1 a 4/],
    [{ ns: [1, 2, 3, 4, 5] }, /1 a 4/],
    [{ ns: [2, 2] }, /1 a 4/],
    [{ email: 'x@' }, /E-mail/],
    [{ phone: '9999' }, /DDD/],
    [{ consent: false }, /consentimento/],
  ])('rejeita %o', (over, msg) => {
    const r = validate(body(over))
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.error).toMatch(msg)
  })
  it('loteamentos aceitos = loteamentos com planta no site', () => {
    expect([...RESERVABLE_DEVELOPMENTS].sort()).toEqual(PLANNED_DEVELOPMENTS.map((d) => d.slug).sort())
  })
})

describe('pré-reserva', () => {
  it('trava os lotes, entrega o lead assinado ao CRM e lista sem dados pessoais', async () => {
    const { call, calls } = setup()
    const r = await call(post(body()))
    expect(r.status).toBe(201)
    const j = await r.json()
    expect(j.protocol).toMatch(/^MS-[A-Z0-9]{8}$/)
    expect(j.ids).toEqual(['A-03', 'A-04'])
    expect(j.until).toBe('2026-12-16T12:00:00.000Z') // 48 h

    const crm = calls.find((c) => c.url === CRM)!
    const payload = JSON.parse(String(crm.init!.body))
    expect(payload).toMatchObject({
      event: 'lote.pre_reserva', empreendimento: 'alto-bellevue', quadra: 'A', lotes: [3, 4],
      lead: { nome: 'Maria Souza', email: 'maria@exemplo.com.br' },
      consentimento: { aceito: true, versao: CONSENT_VERSION },
      situacaoPlanilha: 'nao-consultada',
    })
    // assinatura HMAC-SHA256 do corpo, verificável pelo CRM
    const key = await crypto.subtle.importKey('raw', new TextEncoder().encode('s3gredo'), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
    const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(String(crm.init!.body)))
    const hex = [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, '0')).join('')
    expect((crm.init!.headers as Record<string, string>)['X-ModularSwiss-Signature']).toBe(`sha256=${hex}`)

    const list = await call(new Request(`${URL_}?dev=alto-bellevue`))
    const text = await list.text()
    expect(JSON.parse(text).reservations.map((x: { id: string }) => x.id).sort()).toEqual(['A-03', 'A-04'])
    expect(text).not.toMatch(/maria|9999/i)
  })

  it('não permite pré-reserva duplicada, nem em pedidos simultâneos', async () => {
    const { call } = setup()
    const [a, b] = await Promise.all([call(post(body({ ns: [3, 4] }), '1.1.1.1')), call(post(body({ ns: [4, 5] }), '2.2.2.2'))])
    expect([a.status, b.status].sort()).toEqual([201, 409])
    const again = await call(post(body({ ns: [5] }), '3.3.3.3'))
    // o pedido que perdeu não deixou trava parcial no lote 5 (tudo ou nada)
    expect(again.status).toBe(a.status === 201 ? 201 : 409)
  })

  it('se o CRM falha, desfaz a trava (não existe pré-reserva que o comercial não conheça)', async () => {
    const store = memoryStore()
    const down = setup({ crmOk: false, store })
    const r = await down.call(post(body()))
    expect(r.status).toBe(502)
    const up = setup({ store })
    expect((await up.call(post(body(), '9.9.9.9'))).status).toBe(201)
  })

  it('respeita a planilha comercial: lote vendido não aceita pré-reserva', async () => {
    const { call, calls } = setup({ sheet: 'Quadra;Lote;Status\nA;3;Vendido\nA;4;Disponível' })
    const r = await call(post(body()))
    expect(r.status).toBe(409)
    expect((await r.json()).code).toBe('indisponivel')
    expect(calls.some((c) => c.url === CRM)).toBe(false)
  })

  it('lote disponível na planilha segue para o CRM com a situação consultada', async () => {
    const { call, calls } = setup({ sheet: 'Quadra;Lote;Status\nA;3;Disponível\nA;4;Disponível' })
    expect((await call(post(body()))).status).toBe(201)
    expect(JSON.parse(String(calls.find((c) => c.url === CRM)!.init!.body)).situacaoPlanilha).toBe('disponivel')
  })

  it('expira sozinha após o prazo', async () => {
    let t = Date.parse('2026-12-14T12:00:00Z')
    const now = () => t
    const store = memoryStore(now)
    const { call } = setup({ store, now, env: { RESERVATION_TTL_HOURS: '24' } })
    expect((await call(post(body()))).status).toBe(201)
    t += 23 * 3600_000
    expect((await call(post(body(), '5.5.5.5'))).status).toBe(409)
    t += 2 * 3600_000
    expect((await call(post(body(), '6.6.6.6'))).status).toBe(201)
  })

  it('bloqueia robôs (honeypot) e excesso de tentativas por IP', async () => {
    const { call } = setup()
    expect((await call(post(body({ website: 'http://spam' })))).status).toBe(400)
    const statuses = []
    for (let i = 0; i < 6; i++) statuses.push((await call(post(body({ ns: [10 + i] }), '7.7.7.7'))).status)
    expect(statuses.at(-1)).toBe(429)
  })

  it('o CRM libera lotes com token de administração', async () => {
    const { call } = setup({ env: { RESERVATION_ADMIN_TOKEN: 'adm' } })
    await call(post(body()))
    const del = (auth?: string) =>
      call(new Request(URL_, { method: 'DELETE', headers: auth ? { authorization: auth } : {}, body: JSON.stringify({ dev: 'alto-bellevue', q: 'A', ns: [3, 4] }) }))
    expect((await del()).status).toBe(401)
    expect((await del('Bearer errado')).status).toBe(401)
    expect((await del('Bearer adm')).status).toBe(204)
    expect((await call(post(body(), '8.8.8.8'))).status).toBe(201)
  })
})

describe('configuração de produção', () => {
  it('sem Redis em produção, não reserva (memória não é atômica entre instâncias)', async () => {
    expect(storeFromEnv({ VERCEL_ENV: 'production' })).toBeNull()
    expect(storeFromEnv({ VERCEL_ENV: 'preview' })).not.toBeNull()
    const r = await handleReservations(post(body()), { VERCEL_ENV: 'production' }, { store: null, fetch, now: Date.now })
    expect(r.status).toBe(503)
  })
  it('sem CRM em produção, não reserva', async () => {
    const { call } = setup({ env: { VERCEL_ENV: 'production', CRM_WEBHOOK_URL: undefined } })
    expect((await call(post(body()))).status).toBe(503)
  })
  it('Redis via REST: trava atômica em um único EVAL', async () => {
    const sent: unknown[] = []
    const f = (async (_: RequestInfo | URL, init?: RequestInit) => {
      sent.push(JSON.parse(String(init!.body)))
      return new Response(JSON.stringify({ result: 1 }))
    }) as typeof fetch
    const s = redisStore('https://kv.test', 'tok', f)
    expect(await s.acquireAll(['k1', 'k2'], 'v', 60)).toBe(true)
    expect(sent[0]).toEqual(['EVAL', expect.stringContaining("redis.call('EXISTS',k)"), 2, 'k1', 'k2', 'v', 60])
  })
})

describe('sameSecret', () => {
  it('aceita só o segredo idêntico, inclusive com tamanhos diferentes', async () => {
    expect(await sameSecret('Bearer abc123', 'Bearer abc123')).toBe(true)
    expect(await sameSecret('Bearer abc124', 'Bearer abc123')).toBe(false)
    expect(await sameSecret('Bearer abc', 'Bearer abc123')).toBe(false)
    expect(await sameSecret('', 'Bearer abc123')).toBe(false)
  })
})
