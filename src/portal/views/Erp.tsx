import { useMemo, useState } from 'react'
import type { Scope } from '../PortalApp'
import { TODAY, UNITS } from '../data/demo'
import { BANK, BILLS, BILL_LABEL, cashflow, dre, type BankLine, type BillCategory, type BillStatus } from '../data/ledger'
import { addDays, addMonths, monthKey, monthLabel, shortDate } from '../domain/dates'
import { Card, DataTable, DemoNotice, Pill, Readouts, Segmented } from '../ui/kit'
import { compact, money } from '../ui/format'

type Tab = 'contas' | 'dre' | 'caixa' | 'conciliacao'

const BILL_STATUS: Record<BillStatus, { label: string; tone: 'good' | 'warn' | 'bad' | 'info' | 'neutral' }> = {
  paid: { label: 'Paga', tone: 'good' },
  scheduled: { label: 'Agendada', tone: 'info' },
  open: { label: 'Em aberto', tone: 'neutral' },
  overdue: { label: 'Vencida', tone: 'bad' },
}

export default function Erp({ scope }: { scope: Scope }) {
  const manager = scope.role === 'manager'
  const [tab, setTab] = useState<Tab>('contas')
  const ids = useMemo(() => new Set(scope.units.map((u) => u.id)), [scope.units])
  const bills = useMemo(() => BILLS.filter((b) => (b.unitId ? ids.has(b.unitId) : manager)), [ids, manager])
  const month = monthKey(TODAY)
  const in30 = addDays(TODAY, 30)
  const due30 = bills.filter((b) => b.status !== 'paid' && b.due <= in30)
  const overdue = bills.filter((b) => b.status === 'overdue')
  const paidMonth = bills.filter((b) => b.status === 'paid' && monthKey(b.due) === month)
  const [bank, setBank] = useState<BankLine[]>(BANK)
  const reconciled = bank.filter((l) => l.status === 'matched').length
  const sum = (a: { amount: number }[]) => a.reduce((s, b) => s + b.amount, 0)

  const tabs: { value: Tab; label: string }[] = [
    { value: 'contas', label: 'Contas a pagar' },
    { value: 'dre', label: 'DRE' },
    { value: 'caixa', label: 'Fluxo de caixa' },
    ...(manager ? [{ value: 'conciliacao' as Tab, label: 'Conciliação' }] : []),
  ]

  return (
    <div className="space-y-6">
      <Readouts
        items={[
          { label: 'A pagar em 30 dias', value: money(sum(due30)), hint: `${due30.length} contas` },
          { label: 'Vencidas', value: money(sum(overdue)), hint: overdue.length ? overdue.map((b) => `${BILL_LABEL[b.category]} ${UNITS.find((u) => u.id === b.unitId)?.name ?? ''}`).join(', ') : 'nenhuma' },
          { label: 'Pagas em dezembro', value: money(sum(paidMonth)), hint: `${paidMonth.length} pagamentos com comprovante` },
          manager
            ? { label: 'Conciliação bancária', value: `${reconciled}/${bank.length}`, hint: 'lançamentos conciliados (21 dias)' }
            : { label: 'Resultado operacional em novembro', value: compact(dre(scope.units, addMonths(month, -1)).result), hint: 'depois de todas as contas' },
        ]}
      />

      <Segmented label="Módulo do ERP" value={tab} onChange={setTab} options={tabs} />

      {tab === 'contas' && <Bills bills={bills} manager={manager} />}
      {tab === 'dre' && <Dre scope={scope} />}
      {tab === 'caixa' && <Cash scope={scope} />}
      {tab === 'conciliacao' && manager && <Recon bank={bank} setBank={setBank} />}
      <DemoNotice />
    </div>
  )
}

function Bills({ bills, manager }: { bills: typeof BILLS; manager: boolean }) {
  const [filter, setFilter] = useState<'open' | 'paid'>('open')
  const [all, setAll] = useState(false)
  const horizon = addDays(TODAY, 35)
  const open = bills.filter((b) => b.status !== 'paid')
  const rows = filter === 'open'
    ? open.filter((b) => all || b.due <= horizon)
    : bills.filter((b) => b.status === 'paid').slice(-30).reverse()
  const unit = (id: string | null) => (id ? UNITS.find((u) => u.id === id)?.name : 'Operação')
  return (
    <Card
      title={filter === 'open' ? 'Contas em aberto' : 'Últimas contas pagas'}
      hint={manager ? 'Contas das unidades (pagas com o saldo do proprietário) e da operação' : 'Contas das suas unidades, pagas pela plataforma e lançadas no seu extrato'}
      action={<Segmented label="Situação" value={filter} onChange={setFilter} options={[{ value: 'open', label: 'A pagar' }, { value: 'paid', label: 'Pagas' }]} />}
    >
      <DataTable head={[{ label: 'Vencimento' }, { label: 'Fornecedor' }, { label: 'Categoria' }, { label: 'Unidade' }, { label: 'Status' }, { label: 'Valor', align: 'right' }]}>
        {rows.map((b) => (
          <tr key={b.id}>
            <td className="whitespace-nowrap text-xs tabular-nums text-stone">{shortDate(b.due)}</td>
            <td>
              <span className="font-medium">{b.supplier}</span>
              <span className="block text-xs text-stone">Doc. <span className="font-mono">{b.doc}</span>, competência {monthLabel(b.competence, true)}</span>
            </td>
            <td className="text-xs">{BILL_LABEL[b.category]}</td>
            <td className="text-xs">{unit(b.unitId)}</td>
            <td><Pill tone={BILL_STATUS[b.status].tone}>{BILL_STATUS[b.status].label}</Pill></td>
            <td className="text-right tabular-nums">{money(b.amount, 2)}</td>
          </tr>
        ))}
      </DataTable>
      {filter === 'open' && !all && open.length > rows.length && (
        <button onClick={() => setAll(true)} className="mt-4 text-xs font-medium text-accent hover:underline">Ver também as {open.length - rows.length} contas lançadas para depois de {shortDate(horizon)}</button>
      )}
      <p className="mt-4 text-xs leading-relaxed text-stone">
        Boletos e faturas chegam por e-mail dedicado ou DDA e são lidos automaticamente (código de barras, valor, vencimento). Contas acima de
        R$ 1.000 ou fora do padrão do fornecedor pedem aprovação do proprietário no app antes do pagamento.
      </p>
    </Card>
  )
}

const OPEX_ORDER: (BillCategory | 'limpeza')[] = ['limpeza', 'condominio', 'energia', 'internet', 'iptu', 'seguro', 'manutencao']
const OPEX_LABEL = { ...BILL_LABEL, limpeza: 'Limpeza e enxoval' }

function Dre({ scope }: { scope: Scope }) {
  const last = addMonths(monthKey(TODAY), -1)
  const cols = useMemo(() => Array.from({ length: 6 }, (_, i) => dre(scope.units, addMonths(last, i - 5))), [scope.units, last])
  const ytdCols = useMemo(() => Array.from({ length: 11 }, (_, i) => dre(scope.units, addMonths('2026-01', i))), [scope.units])
  const ytd = (f: (c: (typeof cols)[number]) => number) => ytdCols.reduce((s, c) => s + f(c), 0)
  const row = (label: string, f: (c: (typeof cols)[number]) => number, kind: 'line' | 'sub' | 'total' = 'line') => (
    <tr key={label} className={kind === 'total' ? 'border-t-2 border-ink font-semibold' : kind === 'sub' ? 'bg-paper/60 font-medium' : ''}>
      <th scope="row" className={`whitespace-nowrap px-5 py-2.5 text-left font-[inherit] md:pl-6 ${kind === 'line' ? 'pl-8 text-graphite md:pl-9' : ''}`}>{label}</th>
      {cols.map((c) => <td key={c.month} className="text-right tabular-nums">{fmt(f(c))}</td>)}
      <td className="text-right tabular-nums">{fmt(ytd(f))}</td>
    </tr>
  )
  return (
    <Card title="Demonstração do resultado" hint={`${scope.role === 'owner' ? 'Suas unidades' : 'Portfólio'}, por competência (mês do check-out). Valores em reais.`} flush>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[820px] text-sm">
          <thead>
            <tr className="border-y border-ink/10 bg-paper/60 text-xs text-stone">
              <th scope="col" className="px-5 py-2.5 text-left font-medium md:pl-6">Linha</th>
              {cols.map((c) => <th key={c.month} scope="col" className="px-5 py-2.5 text-right font-medium">{monthLabel(c.month, true)}</th>)}
              <th scope="col" className="px-5 py-2.5 text-right font-medium md:pr-6">2026</th>
            </tr>
          </thead>
          <tbody className="[&_td]:px-5 [&_td]:py-2.5 [&_td:last-child]:md:pr-6">
            {row('Receita de hospedagem', (c) => c.revenue, 'sub')}
            {row('Comissões de canal', (c) => -c.channel)}
            {row('Taxas do gateway', (c) => -c.gateway)}
            {row('Taxa da plataforma', (c) => -c.platform)}
            {row('Receita líquida', (c) => c.net, 'sub')}
            {OPEX_ORDER.map((k) => row(OPEX_LABEL[k], (c) => -(c.opex[k] ?? 0)))}
            {row('Resultado operacional', (c) => c.result, 'total')}
          </tbody>
        </table>
      </div>
      <p className="px-5 pb-5 pt-4 text-xs leading-relaxed text-stone md:px-6">
        Resultado antes do imposto de renda do proprietário. Exporta para o contador em CSV ou integra ao sistema contábil por API (plano de contas mapeado).
      </p>
    </Card>
  )
}
const fmt = (v: number) => (v ? (v < 0 ? '−' : '') + (Math.abs(v) / 100).toLocaleString('pt-BR', { maximumFractionDigits: 0 }) : '—')

function Cash({ scope }: { scope: Scope }) {
  const days = useMemo(() => cashflow(scope.units, scope.role), [scope.units, scope.role])
  const weeks = Array.from({ length: 13 }, (_, i) => {
    const slice = days.slice(i * 7, i * 7 + 7)
    return { from: slice[0].date, inflow: slice.reduce((s, d) => s + d.inflow, 0), outflow: slice.reduce((s, d) => s + d.outflow, 0), balance: slice.at(-1)!.balance }
  })
  const max = Math.max(1, ...weeks.flatMap((w) => [w.inflow, w.outflow]))
  const [lo, hi] = [Math.min(0, ...weeks.map((w) => w.balance)), Math.max(1, ...weeks.map((w) => w.balance))]
  const W = 720, H = 220, pad = 28
  const x = (i: number) => pad + (i + 0.5) * ((W - pad) / weeks.length)
  const yb = (v: number) => 12 + (1 - (v - lo) / (hi - lo || 1)) * (H - 40)
  const bw = ((W - pad) / weeks.length) * 0.32
  return (
    <Card
      title="Fluxo de caixa projetado, 13 semanas"
      hint={scope.role === 'owner' ? 'Sua parte dos recebíveis menos as contas das suas unidades' : 'Recebíveis na conta de pagamento menos contas da operação e das unidades'}
      action={<span className="flex gap-4 text-xs text-stone"><Legend color="bg-accent" label="Entradas" /><Legend color="bg-swiss/80" label="Saídas" /><Legend color="bg-ink" label="Posição acumulada" line /></span>}
    >
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Entradas e saídas por semana e posição acumulada">
        <line x1={pad} x2={W} y1={yb(0)} y2={yb(0)} stroke="currentColor" className="text-ink/25" />
        {weeks.map((w, i) => {
          const base = H - 22
          const hIn = (w.inflow / max) * (H - 60), hOut = (w.outflow / max) * (H - 60)
          return (
            <g key={w.from}>
              <rect x={x(i) - bw - 1} y={base - hIn} width={bw} height={hIn} rx="2" className="fill-accent" />
              <rect x={x(i) + 1} y={base - hOut} width={bw} height={hOut} rx="2" className="fill-swiss/80" />
              <text x={x(i)} y={H - 6} textAnchor="middle" fontSize="10" className="fill-stone">{shortDate(w.from)}</text>
            </g>
          )
        })}
        <polyline points={weeks.map((w, i) => `${x(i)},${yb(w.balance)}`).join(' ')} fill="none" stroke="currentColor" strokeWidth="2" className="text-ink" />
        {weeks.map((w, i) => <circle key={w.from} cx={x(i)} cy={yb(w.balance)} r="3" className="fill-ink" />)}
      </svg>
      <DataTable className="mt-6" head={[{ label: 'Semana de' }, { label: 'Entradas', align: 'right' }, { label: 'Saídas', align: 'right' }, { label: 'Posição acumulada', align: 'right' }]}>
        {weeks.map((w) => (
          <tr key={w.from}>
            <td className="text-xs tabular-nums">{shortDate(w.from)}</td>
            <td className="text-right tabular-nums">{money(w.inflow)}</td>
            <td className="text-right tabular-nums text-stone">{w.outflow ? `−${money(w.outflow)}` : '—'}</td>
            <td className={`text-right font-medium tabular-nums ${w.balance < 0 ? 'text-swiss' : ''}`}>{money(w.balance)}</td>
          </tr>
        ))}
      </DataTable>
      <p className="mt-4 text-xs leading-relaxed text-stone">
        A projeção considera só o que já está contratado: reservas pagas a liquidar e contas lançadas. Reservas futuras ainda não vendidas ficam de fora.
      </p>
    </Card>
  )
}

function Legend({ color, label, line }: { color: string; label: string; line?: boolean }) {
  return <span className="inline-flex items-center gap-1.5"><i className={`${color} ${line ? 'h-0.5 w-3.5' : 'h-2.5 w-2.5 rounded-[2px]'}`} aria-hidden />{label}</span>
}

function Recon({ bank, setBank }: { bank: BankLine[]; setBank: (b: BankLine[]) => void }) {
  const set = (id: string, patch: Partial<BankLine>) => setBank(bank.map((l) => (l.id === id ? { ...l, ...patch } : l)))
  return (
    <Card title="Conciliação bancária" hint="Extrato da conta de pagamento (Open Finance) contra recebíveis do gateway e contas do ERP, últimos 21 dias">
      <DataTable head={[{ label: 'Data' }, { label: 'Lançamento no banco' }, { label: 'Valor', align: 'right' }, { label: 'Situação' }, { label: <span className="sr-only">Ação</span>, align: 'right' }]}>
        {bank.map((l) => (
          <tr key={l.id}>
            <td className="whitespace-nowrap text-xs tabular-nums text-stone">{shortDate(l.date)}</td>
            <td>
              <span className="font-medium">{l.description}</span>
              {l.match && <span className="block text-xs text-stone">Par: <span className="font-mono">{l.match}</span></span>}
            </td>
            <td className={`text-right tabular-nums ${l.amount < 0 ? 'text-stone' : ''}`}>{money(l.amount, 2)}</td>
            <td>
              {l.status === 'matched' && <Pill tone="good">Conciliado</Pill>}
              {l.status === 'suggested' && <Pill tone="warn">Par sugerido, confirmar</Pill>}
              {l.status === 'unmatched' && <Pill tone="bad">Sem correspondência</Pill>}
            </td>
            <td className="text-right">
              {l.status === 'suggested' && <button onClick={() => set(l.id, { status: 'matched' })} className="rounded-[4px] border border-ink/15 px-2.5 py-1 text-xs font-medium hover:border-ink">Confirmar</button>}
              {l.status === 'unmatched' && <button onClick={() => set(l.id, { status: 'matched', match: 'Tarifas bancárias' })} className="rounded-[4px] border border-ink/15 px-2.5 py-1 text-xs font-medium hover:border-ink">Lançar como tarifa</button>}
            </td>
          </tr>
        ))}
      </DataTable>
    </Card>
  )
}
