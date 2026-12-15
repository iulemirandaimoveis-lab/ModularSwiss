import type { ReactNode } from 'react'
import { CHANNELS, CHANNEL_COLOR } from '../domain/channels'
import type { ChannelId } from '../domain/types'
import { pct } from './format'


export function Card({ title, action, children, className = '' }: { title?: ReactNode; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-2xl border border-ink/10 bg-white p-5 md:p-6 ${className}`}>
      {(title || action) && (
        <header className="mb-5 flex flex-wrap items-center justify-between gap-3">
          {title && <h2 className="eyebrow text-stone">{title}</h2>}
          {action}
        </header>
      )}
      {children}
    </section>
  )
}

export function Kpi({ label, value, hint, delta }: { label: string; value: ReactNode; hint?: ReactNode; delta?: number | null }) {
  return (
    <div className="rounded-2xl border border-ink/10 bg-white p-5">
      <p className="eyebrow text-stone">{label}</p>
      <p className="mt-3 text-[28px] font-semibold leading-none tracking-tight tabular-nums">{value}</p>
      <p className="mt-3 flex flex-wrap items-center gap-2 text-xs text-stone">
        {delta !== undefined && delta !== null && (
          <span className={`font-medium tabular-nums ${delta >= 0 ? 'text-accent' : 'text-swiss'}`}>
            {delta >= 0 ? '▲' : '▼'} {pct(Math.abs(delta), 1)}
          </span>
        )}
        {hint}
      </p>
    </div>
  )
}

export function ChannelBadge({ id, size = 'sm' }: { id: ChannelId; size?: 'sm' | 'md' }) {
  return (
    <span className={`inline-flex items-center gap-2 ${size === 'md' ? 'text-sm' : 'text-xs'}`}>
      <i className="h-2.5 w-2.5 shrink-0 rounded-[3px]" style={{ background: CHANNEL_COLOR[id] }} aria-hidden />
      {CHANNELS[id].name}
    </span>
  )
}

const TONE = {
  good: 'bg-accent/10 text-accent',
  warn: 'bg-[#f2a600]/15 text-[#7a5300]',
  bad: 'bg-swiss/10 text-swiss',
  neutral: 'bg-ink/5 text-graphite',
}
export function Pill({ tone = 'neutral', children }: { tone?: keyof typeof TONE; children: ReactNode }) {
  return <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium ${TONE[tone]}`}>{children}</span>
}

export function Segmented<T extends string>({ value, onChange, options, label }: { value: T; onChange: (v: T) => void; options: { value: T; label: string }[]; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex rounded-full border border-ink/10 bg-white p-1">
      {options.map((o) => (
        <button
          key={o.value}
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${value === o.value ? 'bg-ink text-white' : 'text-graphite hover:text-ink'}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

export function DemoNotice() {
  return (
    <p className="rounded-xl border border-dashed border-ink/20 bg-paper px-4 py-3 text-xs leading-relaxed text-stone">
      <strong className="font-medium text-graphite">Ambiente de demonstração.</strong> Dados simulados de forma determinística para
      ilustrar o produto. Não representam histórico real nem projeção de rentabilidade das unidades.
    </p>
  )
}
