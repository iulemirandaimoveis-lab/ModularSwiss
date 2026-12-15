import { useMemo, useState } from 'react'
import { Download } from 'lucide-react'
import type { Scope } from '../PortalApp'
import { OWNERS, RESERVATIONS, TASKS, TODAY, UNITS } from '../data/demo'
import { addMonths, fullMonthLabel, monthKey, monthLabel } from '../domain/dates'
import { ownerStatement } from '../domain/metrics'
import { Card, DemoNotice } from '../ui/kit'
import { money, pct } from '../ui/format'

export default function Finance({ scope }: { scope: Scope }) {
  const lastClosed = addMonths(monthKey(TODAY), -1)
  const months = useMemo(() => Array.from({ length: 11 }, (_, i) => addMonths(lastClosed, -i)), [lastClosed])
  const [month, setMonth] = useState(lastClosed)
  const [ownerId, setOwnerId] = useState(scope.owner.id)
  const owner = scope.role === 'owner' ? scope.owner : OWNERS.find((o) => o.id === ownerId)!

  const st = useMemo(() => ownerStatement(owner, UNITS, RESERVATIONS, TASKS, month), [owner, month])
  const history = useMemo(() => months.map((m) => ownerStatement(owner, UNITS, RESERVATIONS, TASKS, m)).reverse(), [owner, months])
  const ytd = history.filter((h) => h.month.startsWith('2026')).reduce((a, h) => a + h.payout, 0)
  const maxPayout = Math.max(1, ...history.map((h) => h.payout))

  const exportCsv = () => {
    const rows = [['Mês', 'Diárias', 'Limpeza cobrada', 'Comissões', 'Administração', 'Limpeza', 'Manutenção', 'Repasse'],
      ...history.map((h) => [h.month, h.grossAccommodation, h.cleaningRevenue, -h.channelFees, -h.managementFee, -h.cleaningCosts, -h.maintenance, h.payout].map((v) => (typeof v === 'number' ? (v / 100).toFixed(2).replace('.', ',') : v)))]
    const blob = new Blob(['﻿' + rows.map((r) => r.join(';')).join('\n')], { type: 'text/csv;charset=utf-8' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `extrato-${owner.id}-${history[0].month}_${history.at(-1)!.month}.csv`
    a.click()
    URL.revokeObjectURL(a.href)
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        {scope.role === 'manager' && (
          <select aria-label="Proprietário" value={ownerId} onChange={(e) => setOwnerId(e.target.value)} className="rounded-full border border-ink/10 bg-white px-3 py-2 text-xs">
            {OWNERS.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
          </select>
        )}
        <select aria-label="Competência" value={month} onChange={(e) => setMonth(e.target.value)} className="rounded-full border border-ink/10 bg-white px-3 py-2 text-xs">
          {months.map((m) => <option key={m} value={m}>{fullMonthLabel(m)}</option>)}
        </select>
        <button onClick={exportCsv} className="btn-ghost ml-auto !px-4 !py-2 !text-xs"><Download size={14} />Exportar CSV (contador)</button>
      </div>

      <div className="grid gap-6 xl:grid-cols-5">
        <Card title={`Extrato de ${fullMonthLabel(month)}`} className="xl:col-span-3">
          <table className="w-full text-sm tabular-nums">
            <tbody>
              {st.lines.map((l) => (
                <tr key={l.label} className={l.kind === 'total' ? 'border-t-2 border-ink text-base font-semibold' : 'border-t border-ink/5'}>
                  <td className="py-3">{l.label}</td>
                  <td className={`py-3 text-right ${l.kind === 'debit' ? 'text-stone' : ''}`}>{money(l.amount, 2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <dl className="mt-6 grid grid-cols-3 gap-4 border-t border-ink/5 pt-4 text-xs">
            <div><dt className="text-stone">Ocupação</dt><dd className="mt-1 text-lg font-semibold tabular-nums">{pct(st.availableNights ? st.nights / st.availableNights : 0)}</dd></div>
            <div><dt className="text-stone">Margem para o proprietário</dt><dd className="mt-1 text-lg font-semibold tabular-nums">{pct(st.grossAccommodation + st.cleaningRevenue ? st.payout / (st.grossAccommodation + st.cleaningRevenue) : 0)}</dd></div>
            <div><dt className="text-stone">Data do repasse</dt><dd className="mt-1 text-lg font-semibold tabular-nums">{String(owner.payoutDay).padStart(2, '0')}/{addMonths(month, 1).slice(5)}</dd></div>
          </dl>
        </Card>

        <Card title="Repasses dos últimos 11 meses" className="xl:col-span-2">
          <p className="text-3xl font-semibold tracking-tight tabular-nums">{money(ytd)}</p>
          <p className="text-xs text-stone">acumulado em 2026 até {monthLabel(lastClosed)}</p>
          <ul className="mt-5 space-y-2">
            {history.map((h) => (
              <li key={h.month}>
                <button onClick={() => setMonth(h.month)} className={`grid w-full grid-cols-[44px_1fr_92px] items-center gap-3 rounded-lg px-1 py-0.5 text-left text-xs ${h.month === month ? 'bg-ink/5' : ''}`}>
                  <span className="font-mono text-stone">{monthLabel(h.month, true)}</span>
                  <span className="h-2 rounded-full bg-ink/5"><span className="block h-2 rounded-full bg-accent" style={{ width: `${(Math.max(0, h.payout) / maxPayout) * 100}%` }} /></span>
                  <span className="text-right tabular-nums">{money(h.payout)}</span>
                </button>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <Card title="Notas do extrato">
        <ul className="space-y-2 text-xs leading-relaxed text-stone">
          <li>· Regime de caixa por check-out: a reserva entra no extrato do mês em que a estadia termina.</li>
          <li>· A taxa de administração incide sobre as diárias líquidas de comissão; a taxa de limpeza cobrada do hóspede cobre o custo de limpeza.</li>
          <li>· Proprietário pessoa física: o repasse é rendimento de aluguel sujeito a IRPF via carnê-leão. Holding/PJ: tributação conforme regime da empresa. Valide com seu contador.</li>
          <li>· Comprovantes de despesas, NFS-e da administradora e informe anual de rendimentos ficam disponíveis para download.</li>
        </ul>
      </Card>
      <DemoNotice />
    </div>
  )
}
