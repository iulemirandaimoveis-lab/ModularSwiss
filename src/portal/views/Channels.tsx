import { Check, Minus, RefreshCw } from 'lucide-react'
import type { Scope } from '../PortalApp'
import { CHANNELS, CHANNEL_ORDER, MODE_LABEL, STATUS_LABEL } from '../domain/channels'
import type { Channel } from '../domain/types'
import { Card, ChannelBadge, Pill } from '../ui/kit'
import { pct } from '../ui/format'

const CAPS: { key: keyof Channel['capabilities']; label: string }[] = [
  { key: 'availability', label: 'Disponibilidade' },
  { key: 'rates', label: 'Preços' },
  { key: 'restrictions', label: 'Restrições (mín. noites, CTA/CTD)' },
  { key: 'reservations', label: 'Reservas (2 vias)' },
  { key: 'messaging', label: 'Mensagens com hóspede' },
  { key: 'reviews', label: 'Avaliações' },
  { key: 'content', label: 'Conteúdo (fotos, textos)' },
]

const tone = (s: Channel['status']) => (s === 'connected' ? 'good' : s === 'syncing' ? 'neutral' : s === 'degraded' ? 'warn' : 'bad') as 'good' | 'neutral' | 'warn' | 'bad'

/** Log ilustrativo do barramento de sincronização (em produção: tabela de eventos auditável) */
const LOG = [
  { t: '14:02:11', ch: 'booking', msg: 'Reserva BOO-4K2Q recebida via webhook · inventário bloqueado em 5 canais', ok: true },
  { t: '14:02:12', ch: 'airbnb', msg: 'ARI enviado: Dupla 01 · 3 noites indisponíveis', ok: true },
  { t: '13:55:40', ch: 'direct', msg: 'Pagamento PIX confirmado · reserva DIR-91HX emitida', ok: true },
  { t: '13:40:03', ch: 'expedia', msg: 'Atualização de preço: 62 datas · Festival de Inverno 2027', ok: true },
  { t: '13:15:27', ch: 'tripadvisor', msg: 'Feed iCal não consultado há 47 min · antecedência mínima elevada para 2 dias', ok: false },
  { t: '12:58:09', ch: 'vrbo', msg: 'Reprocessamento de conteúdo: 24 fotos da Esquina 01', ok: true },
] as const

export default function Channels({ scope }: { scope: Scope }) {
  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-4">
        {CHANNEL_ORDER.map((id) => {
          const c = CHANNELS[id]
          const units = scope.units.filter((u) => u.channels.includes(id)).length
          return (
            <article key={id} className="flex flex-col rounded-2xl border border-ink/10 bg-white p-5">
              <header className="flex items-start justify-between gap-3">
                <ChannelBadge id={id} size="md" />
                <Pill tone={tone(c.status)}>{c.status === 'syncing' && <RefreshCw size={11} className="animate-spin" aria-hidden />}{STATUS_LABEL[c.status]}</Pill>
              </header>
              <dl className="mt-4 grid grid-cols-2 gap-y-2 text-xs">
                <dt className="text-stone">Conexão</dt><dd className="text-right font-medium">{MODE_LABEL[c.mode]}</dd>
                <dt className="text-stone">Comissão de referência</dt><dd className="text-right font-medium tabular-nums">{pct(c.hostFee, 1)}</dd>
                <dt className="text-stone">Recebimento</dt><dd className="text-right font-medium">{c.collection === 'ota' ? 'Pela OTA' : 'Direto (gateway)'}</dd>
                <dt className="text-stone">Unidades publicadas</dt><dd className="text-right font-medium tabular-nums">{units}/{scope.units.length}</dd>
                <dt className="text-stone">Última sincronização</dt><dd className="text-right font-medium tabular-nums">{c.lastSyncMinutesAgo ? `${c.lastSyncMinutesAgo} min` : 'agora'}</dd>
              </dl>
              <p className="mt-4 flex-1 border-t border-ink/5 pt-3 text-xs leading-relaxed text-stone">{c.note}</p>
            </article>
          )
        })}
      </div>

      <div className="grid gap-6 xl:grid-cols-5">
        <Card title="Matriz de capacidades por canal" className="xl:col-span-3">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-xs">
              <thead>
                <tr className="text-left text-stone">
                  <th className="py-2 font-medium">Recurso</th>
                  {CHANNEL_ORDER.map((id) => <th key={id} className="px-1 text-center font-medium">{CHANNELS[id].name.split(' ')[0]}</th>)}
                </tr>
              </thead>
              <tbody>
                {CAPS.map((cap) => (
                  <tr key={cap.key} className="border-t border-ink/5">
                    <td className="py-2.5">{cap.label}</td>
                    {CHANNEL_ORDER.map((id) => (
                      <td key={id} className="text-center">
                        {CHANNELS[id].capabilities[cap.key]
                          ? <Check size={14} className="mx-auto text-accent" aria-label="sim" />
                          : <Minus size={14} className="mx-auto text-stone/50" aria-label="não" />}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-4 text-xs leading-relaxed text-stone">
            Paridade tarifária: o preço-base é único e cada canal recebe um ajuste para compensar a comissão, preservando a
            receita líquida. A reserva direta é sempre a menor tarifa final — respeitando as cláusulas de paridade de cada contrato.
          </p>
        </Card>

        <Card title="Barramento de sincronização" className="xl:col-span-2">
          <ol className="space-y-3">
            {LOG.map((l) => (
              <li key={l.t} className="grid grid-cols-[64px_1fr] gap-3 text-xs">
                <span className="font-mono text-stone">{l.t}</span>
                <span>
                  <ChannelBadge id={l.ch} />
                  <span className={`mt-1 block leading-relaxed ${l.ok ? 'text-graphite' : 'text-[#7a5300]'}`}>{l.msg}</span>
                </span>
              </li>
            ))}
          </ol>
        </Card>
      </div>
    </div>
  )
}
