import { useEffect, useState } from 'react'
import { lotId } from './lots'

/**
 * Disponibilidade comercial dos lotes, lida da planilha do comercial (CSV publicado).
 *
 * A planilha é a fonte da verdade; o site só exibe. Reserva e venda continuam no comercial
 * (nunca no navegador). Sem planilha configurada, nenhum status é exibido — o site não inventa
 * disponibilidade. Formato e publicação: docs/planilha-comercial.md.
 */

export type LotStatus = 'disponivel' | 'reservado' | 'vendido' | 'bloqueado'

export const LOT_STATUS: Record<LotStatus, { label: string; hint: string }> = {
  disponivel: { label: 'Disponível', hint: 'Terreno à venda: projeto e terreno na mesma negociação.' },
  reservado: { label: 'Reservado', hint: 'Em negociação. Consulte a equipe comercial.' },
  vendido: { label: 'Vendido', hint: 'Já tem dono. É o proprietário? Simule e construa com a Modular Swiss.' },
  bloqueado: { label: 'Indisponível', hint: 'Fora de comercialização no momento.' },
}

export interface InventoryEntry {
  status: LotStatus
  price?: number
  note?: string
}

export interface Inventory {
  entries: Map<string, InventoryEntry>
  /** data mais recente informada na coluna de atualização (texto livre da planilha) */
  updatedAt?: string
  /** linhas ignoradas, com o motivo — diagnóstico para o comercial */
  issues: string[]
  counts: Record<LotStatus, number>
}

/* ---------------- CSV ---------------- */

/** CSV (RFC 4180) com detecção de separador: vírgula (Google Sheets), ponto e vírgula (Excel pt-BR) ou tab. */
export function parseCsv(text: string): string[][] {
  const src = text.replace(/^\uFEFF/, '')
  const nl = src.search(/\r?\n/)
  const head = nl < 0 ? src : src.slice(0, nl)
  const delim = [',', ';', '\t'].map((d) => [d, head.split(d).length] as const).sort((a, b) => b[1] - a[1])[0][0]
  const rows: string[][] = []
  let row: string[] = []
  let cell = ''
  let quoted = false
  for (let i = 0; i < src.length; i++) {
    const c = src[i]
    if (quoted) {
      if (c === '"' && src[i + 1] === '"') {
        cell += '"'
        i++
      } else if (c === '"') quoted = false
      else cell += c
    } else if (c === '"') quoted = true
    else if (c === delim) {
      row.push(cell)
      cell = ''
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && src[i + 1] === '\n') i++
      row.push(cell)
      rows.push(row)
      row = []
      cell = ''
    } else cell += c
  }
  if (cell || row.length) {
    row.push(cell)
    rows.push(row)
  }
  return rows.filter((r) => r.some((c) => c.trim()))
}

const norm = (s: string) =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()

const COLUMNS: Record<'q' | 'n' | 'status' | 'price' | 'note' | 'updated', string[]> = {
  q: ['quadra', 'qd', 'q'],
  n: ['lote', 'lt', 'n', 'numero', 'numero do lote'],
  status: ['status', 'situacao', 'disponibilidade', 'situacao comercial'],
  price: ['preco', 'valor', 'preco de tabela', 'valor de tabela', 'preco r', 'valor r', 'tabela'],
  note: ['obs', 'observacao', 'observacoes'],
  updated: ['atualizado', 'atualizado em', 'atualizacao', 'data', 'data de atualizacao'],
}

const STATUS_WORDS: [LotStatus, string[]][] = [
  ['disponivel', ['disponivel', 'livre', 'a venda', 'venda', 'liberado']],
  ['reservado', ['reservado', 'reserva', 'em negociacao', 'negociacao', 'proposta', 'em analise']],
  ['vendido', ['vendido', 'quitado', 'escriturado', 'contrato assinado', 'contratado']],
  ['bloqueado', ['bloqueado', 'indisponivel', 'permuta', 'caucionado', 'suspenso', 'retido']],
]

export function parseStatus(raw: string): LotStatus | null {
  const v = norm(raw)
  if (!v) return null
  for (const [status, words] of STATUS_WORDS) if (words.some((w) => v === w || v.startsWith(`${w} `))) return status
  return null
}

/** "R$ 120.000,00" · "120000" · "120.000" · "120,5 mil" → número em reais (ou null). */
export function parsePrice(raw: string): number | null {
  let v = raw.trim().toLowerCase().replace(/r\$|\s/g, '')
  if (!v) return null
  let mult = 1
  if (v.endsWith('mil')) {
    mult = 1000
    v = v.slice(0, -3)
  }
  if (v.includes(',')) v = v.replace(/\./g, '').replace(',', '.') // padrão brasileiro
  else if (/^\d{1,3}(\.\d{3})+$/.test(v)) v = v.replace(/\./g, '') // só separador de milhar
  const n = Number(v) * mult
  return Number.isFinite(n) && n > 0 ? Math.round(n) : null
}

const firstInt = (raw: string) => {
  const m = raw.match(/\d+/)
  return m ? Number(m[0]) : null
}

export function parseInventory(text: string): Inventory {
  const rows = parseCsv(text)
  const issues: string[] = []
  const entries = new Map<string, InventoryEntry>()
  const counts: Record<LotStatus, number> = { disponivel: 0, reservado: 0, vendido: 0, bloqueado: 0 }
  if (!rows.length) return { entries, issues: ['Planilha vazia.'], counts }

  const header = rows[0].map(norm)
  const col = Object.fromEntries(
    Object.entries(COLUMNS).map(([k, names]) => [k, header.findIndex((h) => names.includes(h))]),
  ) as Record<keyof typeof COLUMNS, number>
  if (col.q < 0 || col.n < 0 || col.status < 0) {
    return { entries, issues: ['Cabeçalho precisa das colunas Quadra, Lote e Status.'], counts }
  }

  let updatedAt: string | undefined
  rows.slice(1).forEach((r, i) => {
    const line = i + 2
    const q = firstInt(r[col.q] ?? '')
    const n = firstInt(r[col.n] ?? '')
    const status = parseStatus(r[col.status] ?? '')
    if (q === null || n === null) {
      issues.push(`Linha ${line}: quadra/lote ausente.`)
      return
    }
    if (!status) {
      issues.push(`Linha ${line}: status "${(r[col.status] ?? '').trim()}" não reconhecido.`)
      return
    }
    const id = lotId(q, n)
    const prev = entries.get(id)
    if (prev) {
      issues.push(`Linha ${line}: lote ${id} repetido (vale a última linha).`)
      counts[prev.status]--
    }
    counts[status]++
    const price = col.price >= 0 ? parsePrice(r[col.price] ?? '') : null
    const note = col.note >= 0 ? (r[col.note] ?? '').trim() : ''
    entries.set(id, { status, ...(price ? { price } : {}), ...(note ? { note } : {}) })
    const up = col.updated >= 0 ? (r[col.updated] ?? '').trim() : ''
    if (up && (!updatedAt || dateKey(up) > dateKey(updatedAt))) updatedAt = up
  })
  return { entries, updatedAt, issues, counts }
}

/** dd/mm/aaaa → aaaammdd para comparar; outros formatos comparam como texto */
const dateKey = (s: string) => {
  const m = s.match(/(\d{1,2})\/(\d{1,2})\/(\d{2,4})/)
  return m ? `${m[3].padStart(4, '20')}${m[2].padStart(2, '0')}${m[1].padStart(2, '0')}` : s
}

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
export function lotsStatus(inv: Inventory | null, q: number, ns: number[]) {
  if (!inv) return null
  const es = ns.map((n) => inv.entries.get(lotId(q, n)))
  if (es.some((e) => !e)) return { status: null, price: undefined, missing: true as const }
  const rank: LotStatus[] = ['disponivel', 'reservado', 'bloqueado', 'vendido']
  const status = es.map((e) => e!.status).sort((a, b) => rank.indexOf(b) - rank.indexOf(a))[0]
  const prices = es.map((e) => e!.price)
  const price = prices.every((p) => p) ? prices.reduce<number>((a, p) => a + (p ?? 0), 0) : undefined
  return { status, price, missing: false as const }
}
