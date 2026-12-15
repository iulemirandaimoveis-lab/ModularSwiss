import { useMemo, useState } from 'react'
import { Download, FileCheck2 } from 'lucide-react'
import type { Scope } from '../PortalApp'
import { OWNERS } from '../data/demo'
import { FISCAL, NFSE, carneLeaoYear, statementFor, type Nfse } from '../data/ledger'
import { addMonths, fullMonthLabel, monthLabel, shortDate } from '../domain/dates'
import { IVA_DUAL_2026 } from '../domain/finance'
import type { Owner } from '../domain/types'
import { Card, DataTable, DemoNotice, Pill, Readouts, Select } from '../ui/kit'
import { money, pct } from '../ui/format'

const NF_STATUS = {
  authorized: { label: 'Autorizada', tone: 'good' as const },
  rejected: { label: 'Rejeitada', tone: 'bad' as const },
  scheduled: { label: 'Emissão agendada', tone: 'info' as const },
}

const PLATFORM = { name: 'Modular Swiss Host Tecnologia Ltda.', doc: '**.***.***/0001-**', city: FISCAL.municipality }

export default function Fiscal({ scope }: { scope: Scope }) {
  const manager = scope.role === 'manager'
  const notes = useMemo(() => NFSE.filter((n) => manager || n.ownerId === scope.owner.id), [manager, scope.owner.id])
  const [sel, setSel] = useState<string>(() => notes.find((n) => n.status === 'authorized')?.id ?? notes[0].id)
  const note = notes.find((n) => n.id === sel) ?? notes[0]
  const [ownerId, setOwnerId] = useState(OWNERS[0].id)
  const owner = manager ? OWNERS.find((o) => o.id === ownerId)! : scope.owner
  const authorized = notes.filter((n) => n.status === 'authorized')
  const next = notes.find((n) => n.status === 'scheduled')

  return (
    <div className="space-y-6">
      <Readouts
        items={[
          { label: 'NFS-e emitidas em 2026', value: authorized.length, hint: 'taxa da plataforma, uma por proprietário e mês' },
          { label: 'Serviço faturado', value: money(authorized.reduce((s, n) => s + n.service, 0)), hint: 'base do ISS' },
          { label: `ISS (${pct(FISCAL.issRate)})`, value: money(authorized.reduce((s, n) => s + n.iss, 0)), hint: `${FISCAL.municipality}, item ${FISCAL.serviceCode}` },
          { label: 'Rejeições', value: notes.filter((n) => n.status === 'rejected').length, hint: 'corrigidas e reenviadas automaticamente' },
          { label: 'Próxima emissão', value: next ? shortDate(next.issuedAt) : '—', hint: 'no fechamento do mês' },
        ]}
      />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_440px]">
        <Card title="Notas fiscais de serviço" hint="Emitidas no Emissor Nacional da NFS-e a partir do fechamento do extrato" flush>
          <ul className="max-h-[560px] divide-y divide-ink/[0.07] overflow-auto border-t border-ink/10" data-lenis-prevent>
            {notes.map((n) => {
              const o = OWNERS.find((x) => x.id === n.ownerId)!
              const active = n.id === note.id
              return (
                <li key={n.id}>
                  <button onClick={() => setSel(n.id)} aria-pressed={active} className={`grid w-full grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 px-5 py-3 text-left text-sm transition-colors md:px-6 ${active ? 'bg-paper' : 'hover:bg-paper/60'}`}>
                    <span className="font-medium">{n.number ? `NFS-e ${String(n.number).padStart(6, '0')}` : `RPS ${n.rps}`}<span className="ml-2 font-normal text-stone">{fullMonthLabel(n.competence)}</span></span>
                    <span className="text-right tabular-nums">{money(n.service, 2)}</span>
                    <span className="text-xs text-stone">{o.name}</span>
                    <span className="justify-self-end"><Pill tone={NF_STATUS[n.status].tone}>{NF_STATUS[n.status].label}</Pill></span>
                  </button>
                </li>
              )
            })}
          </ul>
        </Card>
        <NfseDocument note={note} />
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <h2 className="text-lg font-semibold tracking-tight">Imposto do proprietário</h2>
        {manager && <Select label="Proprietário" value={ownerId} onChange={setOwnerId} className="w-64" options={OWNERS.map((o) => ({ value: o.id, label: o.name, hint: o.taxpayer === 'pf' ? 'PF' : 'PJ' }))} />}
      </div>
      {owner.taxpayer === 'pf' ? <CarneLeao owner={owner} /> : <Holding owner={owner} />}

      <Card title="Reforma tributária">
        <p className="max-w-3xl text-sm leading-relaxed text-graphite">
          Em 2026, ano de teste da LC 214/2025, as NFS-e trazem o destaque informativo de CBS ({pct(IVA_DUAL_2026.cbs, 1)}) e IBS ({pct(IVA_DUAL_2026.ibs, 1)}), sem
          recolhimento adicional. A partir de 2027 as alíquotas passam a valer de forma escalonada e a locação de imóveis tem regime específico, com
          redutor. O motor fiscal guarda alíquotas por vigência, então a mudança entra por parâmetro, sem nova versão do app.
        </p>
      </Card>
      <DemoNotice />
    </div>
  )
}

/** Representação da NFS-e (DANFSe) como documento em papel */
function NfseDocument({ note }: { note: Nfse }) {
  const owner = OWNERS.find((o) => o.id === note.ownerId)!
  return (
    <article aria-label="Documento da NFS-e selecionada" className="relative self-start bg-[#FFFEFA] px-6 pb-8 pt-7 text-ink shadow-[0_1px_0_rgb(26_29_31/0.08),0_18px_40px_-24px_rgb(26_29_31/0.45)] [background-image:linear-gradient(transparent_0_calc(100%-1px),rgb(26_29_31/0.04)_calc(100%-1px))] [background-size:100%_28px]">
      <span aria-hidden className="absolute inset-x-0 -bottom-2 h-2 [background:radial-gradient(circle_at_6px_0,#FFFEFA_5px,transparent_5.5px)_0_0/12px_8px_repeat-x]" />
      <header className="flex items-start justify-between gap-4 border-b-2 border-ink pb-4">
        <div>
          <p className="text-[11px] text-stone">Documento auxiliar da</p>
          <h3 className="text-lg font-semibold leading-tight tracking-tight">Nota Fiscal de Serviço eletrônica</h3>
        </div>
        <div className="text-right">
          <p className="font-mono text-xl font-semibold">{note.number ? String(note.number).padStart(6, '0') : '——'}</p>
          <p className="font-mono text-[11px] text-stone">RPS {note.rps}</p>
        </div>
      </header>

      {note.status === 'rejected' && (
        <p role="alert" className="mt-4 border-l-2 border-swiss bg-swiss/5 px-3 py-2 text-xs text-swiss">{note.error}</p>
      )}
      {note.status === 'scheduled' && (
        <p className="mt-4 border-l-2 border-ink bg-ink/5 px-3 py-2 text-xs text-graphite">Prévia: a nota é emitida em {shortDate(note.issuedAt)}, depois do fechamento de {fullMonthLabel(note.competence)}.</p>
      )}

      <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 text-xs">
        <Field k="Emissão" v={shortDate(note.issuedAt)} />
        <Field k="Competência" v={monthLabel(note.competence, true)} />
        <Field k="Prestador" v={PLATFORM.name} wide />
        <Field k="CNPJ do prestador" v={PLATFORM.doc} mono />
        <Field k="Município" v={PLATFORM.city} />
        <Field k="Tomador" v={owner.name} wide />
        <Field k={owner.taxpayer === 'pf' ? 'CPF' : 'CNPJ'} v={owner.document} mono />
        <Field k="Item LC 116" v={FISCAL.serviceCode} mono />
        <Field k="Discriminação" v={`${FISCAL.serviceLabel}. Taxa de administração de hospedagem por temporada, competência ${monthLabel(note.competence, true)}, conforme extrato.`} wide />
      </dl>

      <table className="mt-5 w-full text-xs tabular-nums">
        <tbody className="[&_td]:py-1.5">
          <tr className="border-t border-ink/15"><td>Valor do serviço</td><td className="text-right">{money(note.service, 2)}</td></tr>
          <tr><td>ISS ({pct(FISCAL.issRate)}), recolhido pelo prestador</td><td className="text-right">{money(note.iss, 2)}</td></tr>
          <tr className="text-stone"><td>CBS {pct(IVA_DUAL_2026.cbs, 1)} (destaque informativo)</td><td className="text-right">{money(note.cbs, 2)}</td></tr>
          <tr className="text-stone"><td>IBS {pct(IVA_DUAL_2026.ibs, 1)} (destaque informativo)</td><td className="text-right">{money(note.ibs, 2)}</td></tr>
          <tr className="border-t-2 border-ink text-sm font-semibold"><td className="!pt-2">Valor líquido</td><td className="!pt-2 text-right">{money(note.service, 2)}</td></tr>
        </tbody>
      </table>

      <footer className="mt-5 flex items-end justify-between gap-4 border-t border-dashed border-ink/25 pt-4">
        <div>
          <p className="text-[11px] text-stone">Código de verificação</p>
          <p className="font-mono text-sm tracking-wider">{note.verification ? note.verification.match(/.{1,4}/g)!.join('-') : 'pendente'}</p>
        </div>
        {note.status === 'authorized' && (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-accent"><FileCheck2 size={15} aria-hidden />Autorizada</span>
        )}
      </footer>
    </article>
  )
}

function Field({ k, v, wide, mono }: { k: string; v: string; wide?: boolean; mono?: boolean }) {
  return (
    <div className={wide ? 'col-span-2' : ''}>
      <dt className="text-[11px] text-stone">{k}</dt>
      <dd className={`mt-0.5 leading-snug ${mono ? 'font-mono' : ''}`}>{v}</dd>
    </div>
  )
}

function CarneLeao({ owner }: { owner: Owner }) {
  const rows = useMemo(() => carneLeaoYear(owner), [owner])
  const total = rows.reduce((a, r) => ({ gross: a.gross + r.gross, deductions: a.deductions + r.deductions, tax: a.tax + r.tax }), { gross: 0, deductions: 0, tax: 0 })
  const download = () => {
    const payouts = rows.map((r) => statementFor(owner, r.month).payout).reduce((a, b) => a + b, 0)
    const text = [
      'INFORME DE RENDIMENTOS DE ALUGUEL — 2026 (jan–nov, DEMONSTRAÇÃO)',
      `Beneficiário: ${owner.name} (${owner.document})`,
      `Fonte: ${PLATFORM.name}`,
      '',
      `Rendimento bruto de aluguel: ${money(total.gross, 2)}`,
      `Despesas dedutíveis (administração, comissões, condomínio, IPTU): ${money(total.deductions, 2)}`,
      `Valor líquido repassado: ${money(payouts, 2)}`,
      `IRPF apurado no carnê-leão: ${money(total.tax, 2)}`,
      '',
      'Mês;Bruto;Deduções;Base;Imposto',
      ...rows.map((r) => [r.month, r.gross, r.deductions, r.base, r.tax].map((v) => (typeof v === 'number' ? (v / 100).toFixed(2).replace('.', ',') : v)).join(';')),
    ].join('\n')
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob(['﻿' + text], { type: 'text/plain;charset=utf-8' }))
    a.download = `informe-rendimentos-2026-${owner.id}.txt`
    a.click()
    URL.revokeObjectURL(a.href)
  }
  return (
    <Card
      title={`Carnê-leão de ${owner.name}`}
      hint="Aluguel recebido por pessoa física: o próprio proprietário recolhe o IRPF mês a mês. O app calcula, gera a guia e avisa o vencimento."
      action={<button onClick={download} className="inline-flex items-center gap-2 rounded-md border border-ink/15 px-3 py-2 text-xs font-medium hover:border-ink"><Download size={14} aria-hidden />Informe de rendimentos</button>}
    >
      <DataTable head={[{ label: 'Mês' }, { label: 'Aluguel bruto', align: 'right' }, { label: 'Deduções', align: 'right' }, { label: 'Base', align: 'right' }, { label: 'Imposto', align: 'right' }, { label: 'Vencimento da guia', align: 'right' }]}>
        {rows.map((r) => (
          <tr key={r.month}>
            <td className="text-xs">{fullMonthLabel(r.month)}</td>
            <td className="text-right tabular-nums">{money(r.gross, 2)}</td>
            <td className="text-right tabular-nums text-stone">−{money(r.deductions, 2)}</td>
            <td className="text-right tabular-nums">{money(r.base, 2)}</td>
            <td className="text-right font-medium tabular-nums">{money(r.tax, 2)}</td>
            <td className="text-right text-xs tabular-nums text-stone">{shortDate(r.due)}</td>
          </tr>
        ))}
        <tr className="border-t-2 border-ink font-semibold">
          <td>Total</td>
          <td className="text-right tabular-nums">{money(total.gross, 2)}</td>
          <td className="text-right tabular-nums">−{money(total.deductions, 2)}</td>
          <td />
          <td className="text-right tabular-nums">{money(total.tax, 2)}</td>
          <td />
        </tr>
      </DataTable>
      <p className="mt-4 text-xs leading-relaxed text-stone">
        Deduções do aluguel: comissões e taxa de administração (despesas de cobrança), condomínio e IPTU pagos pelo locador. Tabela progressiva mensal e
        redutor de 2026 parametrizados; a apuração final e o envio ficam com o contador do proprietário.
      </p>
    </Card>
  )
}

function Holding({ owner }: { owner: Owner }) {
  const months = Array.from({ length: 11 }, (_, i) => addMonths('2026-01', i))
  const revenue = months.reduce((s, m) => { const st = statementFor(owner, m); return s + st.grossAccommodation + st.cleaningRevenue }, 0)
  return (
    <Card title={`${owner.name}: pessoa jurídica`} hint="Sem carnê-leão. O app entrega a receita por competência para a escrituração da holding.">
      <dl className="grid gap-6 sm:grid-cols-3">
        <div><dt className="text-xs text-stone">Receita de locação 2026 (jan–nov)</dt><dd className="mt-1 text-2xl font-semibold tabular-nums">{money(revenue)}</dd></div>
        <div><dt className="text-xs text-stone">Notas de serviço recebidas</dt><dd className="mt-1 text-2xl font-semibold tabular-nums">{NFSE.filter((n) => n.ownerId === owner.id && n.status === 'authorized').length}</dd></div>
        <div><dt className="text-xs text-stone">Integração contábil</dt><dd className="mt-1 text-sm leading-relaxed">Lançamentos diários por API ou arquivo, com plano de contas da holding</dd></div>
      </dl>
      <p className="mt-5 text-xs leading-relaxed text-stone">
        A tributação depende do regime da holding (lucro presumido ou real) e da natureza da receita; o enquadramento é definido pelo contador da empresa.
      </p>
    </Card>
  )
}
