import { useMemo, useState } from 'react'
import { Download } from 'lucide-react'
import type { Scope } from '../PortalApp'
import { OWNERS, TODAY } from '../data/demo'
import { statementFor } from '../data/ledger'
import { addMonths, fullMonthLabel, monthKey, monthLabel } from '../domain/dates'
import { Card, DemoNotice, Select, SplitBar } from '../ui/kit'
import { SPLIT_COLOR } from '../ui/palette'
import { money, pct } from '../ui/format'

export default function Finance({ scope }: { scope: Scope }) {
  const lastClosed = addMonths(monthKey(TODAY), -1)
  const months = useMemo(() => Array.from({ length: 11 }, (_, i) => addMonths(lastClosed, -i)), [lastClosed])
  const [month, setMonth] = useState(lastClosed)
  const [ownerId, setOwnerId] = useState(scope.owner.id)
  const owner = scope.role === 'owner' ? scope.owner : OWNERS.find((o) => o.id === ownerId)!

  const st = useMemo(() => statementFor(owner, month), [owner, month])
  const history = useMemo(() => months.map((m) => statementFor(owner, m)).reverse(), [owner, months])
  const ytd = history.filter((h) => h.month.startsWith('2026')).reduce((a, h) => a + h.payout, 0)
  const maxPayout = Math.max(1, ...history.map((h) => h.payout))

  const exportCsv = () => {
    const rows = [['Mês', 'Diárias', 'Limpeza cobrada', 'Comissões', 'Administração', 'Limpeza', 'Manutenção', 'Contas da unidade', 'Repasse'],
      ...history.map((h) => [h.month, h.grossAccommodation, h.cleaningRevenue, -h.channelFees, -h.managementFee, -h.cleaningCosts, -h.maintenance, -h.fixedCosts, h.payout].map((v) => (typeof v === 'number' ? (v / 100).toFixed(2).replace('.', ',') : v)))]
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
          <Select label="Proprietário" value={ownerId} onChange={setOwnerId} className="w-60" options={OWNERS.map((o) => ({ value: o.id, label: o.name }))} />
        )}
        <Select label="Competência" value={month} onChange={setMonth} className="w-48" options={months.map((m) => ({ value: m, label: fullMonthLabel(m) }))} />
        <button onClick={exportCsv} className="btn-ghost ml-auto !px-4 !py-2 !text-xs"><Download size={14} />Exportar CSV (contador)</button>
      </div>

      <div className="grid gap-6 xl:grid-cols-5">
        <Card title={`Extrato de ${fullMonthLabel(month)}`} hint="Fechado no último dia do mês; repasse por PIX no dia combinado" className="xl:col-span-3">
          <div className="mb-6">
            <SplitBar
              total={Math.max(1, st.grossAccommodation + st.cleaningRevenue)}
              format={(v) => money(v)}
              parts={[
                { key: 'owner', label: 'Seu repasse', value: Math.max(0, st.payout), color: SPLIT_COLOR.owner },
                { key: 'costs', label: 'Contas e manutenção', value: st.maintenance + st.fixedCosts, color: '#7a7f83' },
                { key: 'platform', label: 'Plataforma', value: st.managementFee, color: SPLIT_COLOR.platform },
                { key: 'channel', label: 'Canais e gateway', value: st.channelFees, color: SPLIT_COLOR.channel },
                { key: 'cleaning', label: 'Limpeza', value: st.cleaningCosts, color: SPLIT_COLOR.cleaning },
              ]}
            />
          </div>
          <table className="w-full text-sm tabular-nums">
            <tbody>
              {st.lines.map((l) => (
                <tr key={l.label} className={l.kind === 'total' ? 'border-t-2 border-ink text-base font-semibold' : 'border-t border-ink/[0.07]'}>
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
                  <span className="tabular-nums text-stone">{monthLabel(h.month, true)}</span>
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
          <li>· Contas da unidade (condomínio, energia, internet, IPTU, seguro) são pagas pelo ERP da plataforma e entram aqui com comprovante.</li>
          <li>· A NFS-e da taxa da plataforma e o informe de rendimentos ficam no módulo Fiscal.</li>
        </ul>
      </Card>
      <DemoNotice />
    </div>
  )
}
