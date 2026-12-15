import { Fragment, useMemo, useState } from 'react'
import { ChevronRight, Landmark, QrCode, CreditCard, Receipt as Boleto } from 'lucide-react'
import type { Scope } from '../PortalApp'
import { TODAY, UNITS } from '../data/demo'
import { TXNS, type Txn, type TxnStatus } from '../data/ledger'
import { CHANNELS } from '../domain/channels'
import { addDays, diffDays, monthKey, shortDate } from '../domain/dates'
import { ANTICIPATION_MONTHLY, GATEWAY, anticipationCost, gatewayFee, splitPayment } from '../domain/finance'
import type { DirectMethod, PayMethod } from '../domain/types'
import { Card, DataTable, DemoNotice, Pill, Readouts, Segmented, SplitBar } from '../ui/kit'
import { money, pct } from '../ui/format'
import { splitParts } from '../ui/palette'

const METHOD_LABEL: Record<PayMethod, string> = { pix: 'PIX', credit: 'Cartão', boleto: 'Boleto', ota: 'Repasse OTA' }
const STATUS: Record<TxnStatus, { label: string; tone: 'good' | 'warn' | 'bad' | 'neutral' | 'info' }> = {
  settled: { label: 'Liquidado', tone: 'good' },
  scheduled: { label: 'A liquidar', tone: 'info' },
  awaiting: { label: 'Aguardando pagamento', tone: 'warn' },
  refunded: { label: 'Estornado', tone: 'neutral' },
  chargeback: { label: 'Contestação aberta', tone: 'bad' },
}

const net = (t: Txn) => t.split.gross - t.split.channel - t.split.gateway

export default function Payments({ scope }: { scope: Scope }) {
  const ids = useMemo(() => new Set(scope.units.map((u) => u.id)), [scope.units])
  const mine = useMemo(() => TXNS.filter((t) => ids.has(t.unitId)), [ids])
  const [method, setMethod] = useState<PayMethod | 'all'>('all')
  const [open, setOpen] = useState<string | null>(null)
  const [limit, setLimit] = useState(25)
  const month = monthKey(TODAY)

  const live = mine.filter((t) => t.status !== 'refunded')
  const settledMonth = live.filter((t) => t.status === 'settled' && monthKey(t.settlesAt) === month)
  const scheduled = live.filter((t) => t.status === 'scheduled')
  const awaiting = live.filter((t) => t.status === 'awaiting')
  const disputed = live.filter((t) => t.status === 'chargeback')
  const direct = live.filter((t) => t.method !== 'ota')
  const directGross = direct.reduce((s, t) => s + t.split.gross, 0)
  const own = scope.role === 'owner'
  const sum = (a: Txn[], f: (t: Txn) => number) => a.reduce((s, t) => s + f(t), 0)
  const share = (t: Txn) => (own ? t.split.owner : net(t))

  // divisão agregada dos pagamentos liquidados nos últimos 90 dias
  const window = live.filter((t) => t.settlesAt > addDays(TODAY, -90) && t.settlesAt <= TODAY)
  const agg = window.reduce((a, t) => ({
    owner: a.owner + t.split.owner, platform: a.platform + t.split.platform, channel: a.channel + t.split.channel,
    cleaning: a.cleaning + t.split.cleaning, gateway: a.gateway + t.split.gateway, gross: a.gross + t.split.gross,
  }), { owner: 0, platform: 0, channel: 0, cleaning: 0, gateway: 0, gross: 0 })

  // agenda de liquidação: próximos 28 dias
  const days = Array.from({ length: 28 }, (_, i) => addDays(TODAY, i))
  const byDay = days.map((d) => ({ d, v: sum(live.filter((t) => (t.status === 'scheduled' || t.status === 'awaiting') && t.settlesAt === d), share) }))
  const maxDay = Math.max(1, ...byDay.map((x) => x.v))

  // antecipação: só recebíveis de cartão a liquidar
  const cards = scheduled.filter((t) => t.method === 'credit')
  const cardValue = sum(cards, share)
  const cardCost = cards.reduce((s, t) => s + anticipationCost(share(t), diffDays(TODAY, t.settlesAt)), 0)

  const rows = mine.filter((t) => method === 'all' || t.method === method)
  const unitName = (id: string) => UNITS.find((u) => u.id === id)?.name ?? id

  return (
    <div className="space-y-6">
      <Readouts
        items={[
          { label: own ? 'Sua parte liquidada em dezembro' : 'Liquidado em dezembro', value: money(sum(settledMonth, share)), hint: `${settledMonth.length} pagamentos` },
          { label: 'A liquidar', value: money(sum(scheduled, share)), hint: `${scheduled.length} recebíveis agendados` },
          { label: 'Aguardando pagamento', value: money(sum(awaiting, share)), hint: awaiting.length ? `${awaiting.length} boleto(s) emitido(s)` : 'nenhuma cobrança em aberto' },
          { label: 'Custo do gateway', value: pct(directGross ? sum(direct, (t) => t.split.gateway) / directGross : 0, 2), hint: 'médio nas reservas diretas' },
          { label: 'Em contestação', value: money(sum(disputed, (t) => t.split.gross)), hint: disputed.length ? 'defesa enviada à bandeira' : 'sem disputas' },
        ]}
      />

      <Card
        title="Para onde foi cada real"
        hint={`Pagamentos liquidados nos últimos 90 dias: ${money(agg.gross)} pagos pelos hóspedes`}
      >
        <SplitBar
          parts={splitParts(agg)}
          total={agg.gross || 1}
          format={(v) => money(v)}
          caption="O split acontece no momento da liquidação: cada parte vai direto para o seu destinatário, sem passar pela conta de ninguém. Comissão de canal só existe em reservas de OTA; MDR, só em reservas diretas."
        />
      </Card>

      <div className="grid gap-6 xl:grid-cols-3">
        <Card title="Agenda de liquidação" hint={own ? 'Sua parte, por dia, nas próximas 4 semanas' : 'Entradas na conta de pagamento, por dia'} className="xl:col-span-2">
          <div className="flex h-36 items-end gap-[3px]" role="list" aria-label="Valores a liquidar por dia">
            {byDay.map(({ d, v }) => (
              <div key={d} role="listitem" className="group relative flex h-full flex-1 flex-col justify-end" aria-label={`${shortDate(d)}: ${money(v)}`}>
                <span className={`block rounded-t-[3px] ${v ? 'bg-accent' : 'bg-ink/10'}`} style={{ height: v ? `${Math.max(4, (v / maxDay) * 100)}%` : '2px' }} />
                {v > 0 && (
                  <span className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 hidden -translate-x-1/2 whitespace-nowrap rounded-[4px] bg-ink px-2 py-1 text-[11px] text-paper group-hover:block">
                    {shortDate(d)}: {money(v)}
                  </span>
                )}
              </div>
            ))}
          </div>
          <div className="mt-2 flex justify-between text-[11px] tabular-nums text-stone">
            <span>hoje</span><span>{shortDate(days[7])}</span><span>{shortDate(days[14])}</span><span>{shortDate(days[21])}</span><span>{shortDate(days[27])}</span>
          </div>
        </Card>

        <Card title="Antecipação de recebíveis" hint="Cartão parcelado a liquidar">
          <dl className="space-y-3 text-sm">
            <div className="flex justify-between"><dt className="text-stone">Disponível para antecipar</dt><dd className="font-semibold tabular-nums">{money(cardValue)}</dd></div>
            <div className="flex justify-between"><dt className="text-stone">Custo ({pct(ANTICIPATION_MONTHLY, 2)} a.m. pro rata)</dt><dd className="tabular-nums text-swiss">−{money(cardCost)}</dd></div>
            <div className="flex justify-between border-t border-ink/10 pt-3"><dt>Cai na conta hoje</dt><dd className="text-lg font-semibold tabular-nums">{money(cardValue - cardCost)}</dd></div>
          </dl>
          <p className="mt-4 text-xs leading-relaxed text-stone">
            {own ? 'A antecipação é opcional e só acontece com o seu aceite no app.' : 'A antecipação da parte do proprietário exige aceite dele no app.'} Sem antecipação, o cartão liquida em D+{GATEWAY.credit.settleDays} por parcela.
          </p>
        </Card>
      </div>

      {!own && <ChargeSimulator />}

      <Card
        title="Transações"
        hint="Cada pagamento com o seu split. Selecione uma linha para ver a divisão."
        action={<Segmented<PayMethod | 'all'> label="Meio de pagamento" value={method} onChange={(v) => { setMethod(v); setLimit(25) }} options={[{ value: 'all', label: 'Todos' }, { value: 'pix', label: 'PIX' }, { value: 'credit', label: 'Cartão' }, { value: 'boleto', label: 'Boleto' }, { value: 'ota', label: 'OTA' }]} />}
      >
        <ul className="-mx-5 divide-y divide-ink/[0.07] border-y border-ink/10 md:hidden">
          {rows.slice(0, limit).map((t) => (
            <li key={t.id}>
              <button onClick={() => setOpen(open === t.id ? null : t.id)} aria-expanded={open === t.id} className="grid w-full grid-cols-[1fr_auto] gap-x-3 gap-y-1 px-5 py-3 text-left">
                <span className="min-w-0 truncate text-sm font-medium">{t.payer}</span>
                <span className="text-right text-sm font-medium tabular-nums">{t.status === 'refunded' ? '—' : money(share(t))}</span>
                <span className="min-w-0 truncate text-xs text-stone">{t.method === 'ota' ? CHANNELS[t.channel].name : METHOD_LABEL[t.method]}, {unitName(t.unitId)}</span>
                <span className="justify-self-end"><Pill tone={STATUS[t.status].tone}>{STATUS[t.status].label}</Pill></span>
              </button>
              {open === t.id && <div className="px-5 pb-5"><SplitBar parts={splitParts(t.split)} total={t.split.gross} format={(v) => money(v, 2)} /></div>}
            </li>
          ))}
        </ul>
        <div className="hidden md:block">
        <DataTable head={[{ label: 'Reserva feita' }, { label: 'Pagador' }, { label: 'Meio' }, { label: 'Status' }, { label: 'Valor pago', align: 'right' }, { label: own ? 'Sua parte' : 'Líquido', align: 'right' }, { label: <span className="sr-only">Detalhe</span> }]}>
          {rows.slice(0, limit).map((t) => {
            const expanded = open === t.id
            return (
              <Fragment key={t.id}>
                <tr className={`cursor-pointer transition-colors hover:bg-paper/70 ${expanded ? 'bg-paper/70' : ''}`} onClick={() => setOpen(expanded ? null : t.id)}>
                  <td className="whitespace-nowrap text-xs tabular-nums text-stone">{shortDate(t.createdAt)}</td>
                  <td>
                    <span className="font-medium">{t.payer}</span>
                    <span className="block text-xs text-stone">{unitName(t.unitId)}, reserva {t.reservationId}</span>
                  </td>
                  <td className="whitespace-nowrap text-xs">
                    <span className="block text-[11px] text-stone">{t.status === 'settled' ? 'liquidou' : 'liquida'} {shortDate(t.settlesAt)}</span>
                    {t.method === 'ota' ? CHANNELS[t.channel].name : `${METHOD_LABEL[t.method]}${t.installments > 1 ? ` ${t.installments}x` : ''}`}
                  </td>
                  <td><Pill tone={STATUS[t.status].tone}>{STATUS[t.status].label}</Pill></td>
                  <td className="text-right tabular-nums">{money(t.split.gross, 2)}</td>
                  <td className="text-right font-medium tabular-nums">{t.status === 'refunded' ? '—' : money(share(t), 2)}</td>
                  <td className="w-8">
                    <button aria-expanded={expanded} aria-label={`Ver divisão do pagamento ${t.id}`} onClick={(e) => { e.stopPropagation(); setOpen(expanded ? null : t.id) }} className="grid h-7 w-7 place-items-center rounded-[4px] hover:bg-ink/5">
                      <ChevronRight size={14} className={`transition-transform ${expanded ? 'rotate-90' : ''}`} aria-hidden />
                    </button>
                  </td>
                </tr>
                {expanded && (
                  <tr className="bg-paper/70">
                    <td colSpan={7} className="!pb-6">
                      <SplitBar parts={splitParts(t.split)} total={t.split.gross} format={(v) => money(v, 2)} />
                      <p className="mt-3 text-xs text-stone">
                        Transação {t.id}, liquidação {t.status === 'settled' ? 'em' : 'prevista para'} {shortDate(t.settlesAt)}.
                        {t.status === 'chargeback' && ' Contestação: comprovantes de check-in e conversas enviados ao adquirente'}
                        {t.status === 'refunded' && ' Reserva cancelada dentro da política: valor devolvido ao hóspede'}
                      </p>
                    </td>
                  </tr>
                )}
              </Fragment>
            )
          })}
        </DataTable>
        </div>
        {rows.length > limit && (
          <button onClick={() => setLimit((l) => l + 25)} className="mt-4 text-xs font-medium text-accent hover:underline">
            Mostrar mais {Math.min(25, rows.length - limit)} de {rows.length - limit} restantes
          </button>
        )}
      </Card>
      <DemoNotice />
    </div>
  )
}

const METHODS: { id: DirectMethod; label: string; icon: typeof QrCode }[] = [
  { id: 'pix', label: 'PIX', icon: QrCode },
  { id: 'credit', label: 'Cartão', icon: CreditCard },
  { id: 'boleto', label: 'Boleto', icon: Boleto },
]

/** Simulador de cobrança: mostra o split antes de gerar o link de pagamento */
function ChargeSimulator() {
  const [nights, setNights] = useState(3)
  const [rate, setRate] = useState(980)
  const [method, setMethod] = useState<DirectMethod>('pix')
  const [inst, setInst] = useState(3)
  const cleaning = 22_000
  const accommodation = nights * rate * 100
  const gross = accommodation + cleaning
  const fee = gatewayFee(method, gross, method === 'credit' ? inst : 1)
  const s = splitPayment({ gross, accommodation, cleaningFee: cleaning, channelFee: 0, gatewayFee: fee, platformRate: 0.2 })
  const field = 'w-full rounded-md border border-ink/10 bg-surface px-3 py-2 text-sm tabular-nums'

  return (
    <Card title="Cobrar uma reserva direta" hint="Simule antes de enviar o link de pagamento ao hóspede">
      <div className="grid gap-8 lg:grid-cols-[280px_1fr]">
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <label className="text-xs text-stone">Noites<input type="number" min={1} max={30} value={nights} onChange={(e) => setNights(Math.max(1, Math.min(30, Number(e.target.value) || 1)))} className={`mt-1 ${field}`} /></label>
            <label className="text-xs text-stone">Diária (R$)<input type="number" min={100} step={10} value={rate} onChange={(e) => setRate(Math.max(100, Number(e.target.value) || 100))} className={`mt-1 ${field}`} /></label>
          </div>
          <div role="radiogroup" aria-label="Meio de pagamento" className="grid grid-cols-3 gap-2">
            {METHODS.map(({ id, label, icon: Icon }) => (
              <button key={id} role="radio" aria-checked={method === id} onClick={() => setMethod(id)} className={`flex flex-col items-center gap-1.5 rounded-md border px-2 py-3 text-xs font-medium transition-colors ${method === id ? 'border-ink bg-ink text-paper' : 'border-ink/10 hover:border-ink/30'}`}>
                <Icon size={16} aria-hidden />{label}
              </button>
            ))}
          </div>
          {method === 'credit' && (
            <label className="block text-xs text-stone">Parcelas: {inst}x
              <input type="range" min={1} max={6} value={inst} onChange={(e) => setInst(Number(e.target.value))} className="mt-2 w-full accent-[#2E4B3F]" />
            </label>
          )}
          <p className="flex items-start gap-2 text-xs leading-relaxed text-stone"><Landmark size={14} className="mt-0.5 shrink-0" aria-hidden />Hóspede paga {money(gross, 2)} ({nights} noites + limpeza de {money(cleaning)}). Taxa do meio: {money(fee, 2)}.</p>
        </div>
        <SplitBar parts={splitParts(s)} total={gross} format={(v) => money(v, 2)} caption="Exemplo com taxa da plataforma de 20% sobre as diárias. O link de pagamento expira em 30 minutos no PIX e o boleto vence em 1 dia útil." />
      </div>
    </Card>
  )
}
