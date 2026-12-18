import { useId, useState, type FormEvent } from 'react'
import { CalendarClock, Check, Loader2 } from 'lucide-react'
import { chaletEstimate, chaletStore, chaletSummary } from '../lib/chalet'
import type { SelectedLot } from '../lib/plot'
import { reserveLots, untilLabel, type ReservationResult } from '../lib/reservations'
import { CONSENT_TEXT, RESERVATION_TERMS } from '../lib/reservationTerms'
import { getAttribution } from '../lib/attribution'
import { lotsLabel } from '../lib/lots'
import { compactBrl } from '../lib/site'

type Phase = 'idle' | 'form' | 'sending' | 'done'

/**
 * Pré-reserva do lote escolhido: o servidor trava o lote (sem duplicidade entre clientes) e
 * entrega o lead ao CRM. Lote vendido, bloqueado ou já reservado não oferece a ação.
 */
export default function ReservePanel({ lot, devName, onReserved }: { lot: SelectedLot; devName: string; onReserved: () => void }) {
  const id = useId()
  const [phase, setPhase] = useState<Phase>('idle')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [result, setResult] = useState<ReservationResult | null>(null)

  if (lot.status && lot.status !== 'disponivel' && phase !== 'done') {
    return lot.status === 'reservado' ? (
      <p className="mt-3 text-xs text-white/60">Este lote está pré-reservado. Entre na fila de espera pelo formulário de contato.</p>
    ) : null
  }

  async function submit(ev: FormEvent<HTMLFormElement>) {
    ev.preventDefault()
    const data = Object.fromEntries(new FormData(ev.currentTarget)) as Record<string, string>
    const errs: Record<string, string> = {}
    if ((data.name ?? '').trim().length < 2) errs.name = 'Informe seu nome'
    if (!/^\S+@\S+\.\S+$/.test(data.email ?? '')) errs.email = 'E-mail inválido'
    if ((data.phone ?? '').replace(/\D/g, '').length < 10) errs.phone = 'Telefone com DDD'
    if (!data.consent) errs.consent = 'Necessário para registrar a pré-reserva'
    setErrors(errs)
    if (Object.keys(errs).length) return
    setPhase('sending')
    const cfg = chaletStore.get()
    const e = chaletEstimate(cfg)
    const r = await reserveLots({
      dev: lot.dev, q: lot.q, ns: lot.ns,
      name: data.name, email: data.email, phone: data.phone, consent: true,
      website: data.website,
      configuration: chaletSummary(cfg),
      estimate: `${compactBrl(e.low)} – ${compactBrl(e.high)} · ${e.weeks} semanas`,
      attribution: (getAttribution() as Record<string, string> | null) ?? undefined,
    })
    setResult(r)
    if (r.ok) {
      setPhase('done')
      onReserved()
    } else {
      setPhase('form')
      if (r.status === 409) onReserved()
    }
  }

  if (phase === 'done' && result?.ok) {
    return (
      <div role="status" className="mt-4 rounded-2xl border border-accent-light/40 bg-accent-light/10 p-4 text-sm">
        <p className="flex items-center gap-2 font-medium"><Check size={16} className="text-accent-light" /> Pré-reserva registrada</p>
        <p className="mt-2 text-white/75">
          Protocolo <span className="font-mono text-white">{result.protocol}</span> · válida até {untilLabel(result.until)}.
        </p>
        <p className="mt-1 text-xs text-white/60">O comercial entra em contato para confirmar a disponibilidade e enviar a proposta.</p>
      </div>
    )
  }

  if (phase === 'idle') {
    return (
      <div className="mt-4">
        <button
          type="button"
          onClick={() => setPhase('form')}
          className="flex min-h-11 items-center gap-2 rounded-full bg-paper px-4 text-sm font-medium text-ink transition-colors hover:bg-accent-light"
        >
          <CalendarClock size={16} /> Pré-reservar este terreno
        </button>
        <p className="mt-2 text-[11px] leading-relaxed text-white/55">{RESERVATION_TERMS}</p>
      </div>
    )
  }

  const field = 'mt-1 w-full rounded-xl border border-white/15 bg-ink px-3 py-2.5 text-sm text-white placeholder:text-white/40 focus:border-accent-light focus:outline-none'
  return (
    <form onSubmit={submit} noValidate className="mt-4 grid gap-3 border-t border-white/10 pt-4" aria-label={`Pré-reserva: ${devName}, ${lotsLabel(lot.q, lot.ns)}`}>
      <p className="text-sm font-medium">Pré-reserva · {lotsLabel(lot.q, lot.ns)}</p>
      {(['name', 'email', 'phone'] as const).map((k) => (
        <div key={k} className="text-xs text-white/65">
          {/* a mensagem de erro fica fora do <label>: entra por aria-describedby, sem alterar o nome do campo */}
          <label htmlFor={`${id}-${k}`}>{k === 'name' ? 'Nome' : k === 'email' ? 'E-mail' : 'Telefone (WhatsApp)'}</label>
          <input
            id={`${id}-${k}`}
            name={k}
            type={k === 'email' ? 'email' : k === 'phone' ? 'tel' : 'text'}
            autoComplete={k === 'name' ? 'name' : k === 'email' ? 'email' : 'tel'}
            aria-invalid={!!errors[k]}
            aria-describedby={errors[k] ? `${id}-${k}-err` : undefined}
            className={field}
          />
          {errors[k] && <span id={`${id}-${k}-err`} className="mt-1 block text-[#e8a39d]">{errors[k]}</span>}
        </div>
      ))}
      {/* honeypot: invisível para pessoas, preenchido por robôs */}
      <input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 opacity-0" />
      <label className="flex items-start gap-2 text-[11px] leading-relaxed text-white/65">
        <input
          name="consent"
          type="checkbox"
          className="mt-0.5 h-4 w-4 shrink-0 accent-[#7FA892]"
          aria-invalid={!!errors.consent}
          aria-describedby={errors.consent ? `${id}-consent-err` : undefined}
        />
        <span>{CONSENT_TEXT}</span>
      </label>
      {errors.consent && <span id={`${id}-consent-err`} className="text-xs text-[#e8a39d]">{errors.consent}</span>}
      {result && !result.ok && (
        <p role="alert" className="text-xs text-[#e8a39d]">
          {result.error}{' '}
          {result.code !== 'reservado' && result.code !== 'indisponivel' && <a href="#contato" className="underline">Falar com o comercial</a>}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="submit"
          disabled={phase === 'sending'}
          className="flex min-h-11 items-center gap-2 rounded-full bg-paper px-4 text-sm font-medium text-ink transition-colors hover:bg-accent-light disabled:opacity-60"
        >
          {phase === 'sending' ? <Loader2 size={16} className="animate-spin" /> : <CalendarClock size={16} />} Confirmar pré-reserva
        </button>
        <button type="button" onClick={() => setPhase('idle')} className="min-h-11 rounded-full px-3 text-xs text-white/60 hover:text-white">
          Cancelar
        </button>
      </div>
    </form>
  )
}
