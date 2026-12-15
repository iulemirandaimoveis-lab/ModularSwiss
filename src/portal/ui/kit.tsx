/**
 * Kit visual do Host OS.
 *
 * Linguagem: instrumento suíço. Superfícies claras com régua fina (1 px),
 * raio pequeno e sem sombra; hierarquia por tipografia e alinhamento, não por
 * caixas. Números sempre tabulares. Monoespaçada só em identificadores de
 * documento (NFS-e, RPS, códigos), onde ela é convenção do próprio documento.
 */
import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { Check, ChevronDown } from 'lucide-react'
import { CHANNELS, CHANNEL_COLOR } from '../domain/channels'
import type { ChannelId } from '../domain/types'
import { pct } from './format'

export function Card({ title, hint, action, children, className = '', flush = false }: { title?: ReactNode; hint?: ReactNode; action?: ReactNode; children: ReactNode; className?: string; flush?: boolean }) {
  return (
    <section className={`rounded-md border border-ink/10 bg-surface ${flush ? '' : 'p-5 md:p-6'} ${className}`}>
      {(title || action) && (
        <header className={`flex flex-wrap items-start justify-between gap-3 ${flush ? 'px-5 pt-5 md:px-6 md:pt-6' : ''} mb-5`}>
          <div>
            {title && <h2 className="text-[15px] font-semibold tracking-tight">{title}</h2>}
            {hint && <p className="mt-0.5 text-xs text-stone">{hint}</p>}
          </div>
          {action}
        </header>
      )}
      {children}
    </section>
  )
}

/** Mini série temporal sem eixo: só a forma, com o último ponto marcado */
export function Sparkline({ values, className = '' }: { values: number[]; className?: string }) {
  if (values.length < 2) return null
  const W = 88, H = 26
  const min = Math.min(...values), max = Math.max(...values)
  const span = max - min || 1
  const pts = values.map((v, i) => [(i / (values.length - 1)) * W, H - 3 - ((v - min) / span) * (H - 6)] as const)
  const [lx, ly] = pts[pts.length - 1]
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} className={className} aria-hidden>
      <polyline points={pts.map((p) => p.join(',')).join(' ')} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={lx} cy={ly} r="2.5" fill="currentColor" />
    </svg>
  )
}

export interface Reading { label: string; value: ReactNode; hint?: ReactNode; delta?: number | null; trend?: number[] }

/**
 * Faixa de leituras: uma régua única dividida em células, como o painel de um
 * instrumento — em vez de N cartões idênticos.
 */
export function Readouts({ items, className = '' }: { items: Reading[]; className?: string }) {
  return (
    <dl className={`grid grid-cols-2 overflow-hidden rounded-md border border-ink/10 bg-surface md:grid-cols-3 xl:grid-flow-col xl:auto-cols-fr xl:grid-cols-none ${className}`}>
      {items.map((k) => (
        <div key={k.label} className="relative -mb-px -mr-px border-b border-r border-ink/10 p-4 md:p-5">
          <dt className="text-xs text-stone">{k.label}</dt>
          <dd className="mt-2 whitespace-nowrap text-[24px] font-semibold leading-none tracking-tight tabular-nums md:text-[26px]">{k.value}</dd>
          {k.trend && <dd className="mt-3"><Sparkline values={k.trend} className="text-accent" /></dd>}
          <dd className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-stone">
            {k.delta !== undefined && k.delta !== null && (
              <span className={`font-medium tabular-nums ${k.delta >= 0 ? 'text-accent' : 'text-swiss'}`}>
                {k.delta >= 0 ? '+' : '−'}{pct(Math.abs(k.delta), 1)}
              </span>
            )}
            {k.hint}
          </dd>
        </div>
      ))}
    </dl>
  )
}

/** compatibilidade: leitura isolada */
export function Kpi(props: Reading) {
  return <Readouts items={[props]} className="!grid-cols-1" />
}

export function ChannelBadge({ id, size = 'sm' }: { id: ChannelId; size?: 'sm' | 'md' }) {
  return (
    <span className={`inline-flex items-center gap-2 ${size === 'md' ? 'text-sm' : 'text-xs'}`}>
      <i className="h-2.5 w-2.5 shrink-0 rounded-[2px]" style={{ background: CHANNEL_COLOR[id] }} aria-hidden />
      {CHANNELS[id].name}
    </span>
  )
}

const TONE = {
  good: 'text-accent before:bg-accent',
  warn: 'text-amber before:bg-amber',
  bad: 'text-swiss before:bg-swiss',
  neutral: 'text-graphite before:bg-stone-light',
  info: 'text-ink before:bg-ink',
}
/** Estado: ponto + texto. Sem pílula colorida — cor só no sinal. */
export function Pill({ tone = 'neutral', children }: { tone?: keyof typeof TONE; children: ReactNode }) {
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap text-[12px] font-medium before:h-1.5 before:w-1.5 before:shrink-0 before:rounded-full before:content-[''] ${TONE[tone]}`}>
      {children}
    </span>
  )
}

export function Segmented<T extends string>({ value, onChange, options, label }: { value: T; onChange: (v: T) => void; options: { value: T; label: string }[]; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex rounded-md border border-ink/10 bg-surface p-0.5">
      {options.map((o) => (
        <button
          key={o.value}
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={`rounded-[5px] px-3 py-1.5 text-xs font-medium transition-colors ${value === o.value ? 'bg-ink text-paper' : 'text-graphite hover:text-ink'}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

/**
 * Seletor próprio (listbox ARIA): teclado (setas, Home/End, Enter, Esc) e
 * clique fora. Substitui o <select> nativo, que não segue a identidade.
 */
export function Select<T extends string>({ value, onChange, options, label, dark = false, className = '' }: { value: T; onChange: (v: T) => void; options: { value: T; label: string; hint?: string }[]; label: string; dark?: boolean; className?: string }) {
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const id = useId()
  const root = useRef<HTMLDivElement>(null)
  const list = useRef<HTMLUListElement>(null)
  const current = options.find((o) => o.value === value) ?? options[0]

  useEffect(() => {
    if (!open) return
    list.current?.focus()
    const close = (e: MouseEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false) }
    addEventListener('mousedown', close)
    return () => removeEventListener('mousedown', close)
  }, [open])

  const show = (v: boolean) => { if (v) setActive(Math.max(0, options.findIndex((o) => o.value === value))); setOpen(v) }
  const pick = (i: number) => { onChange(options[i].value); setOpen(false); root.current?.querySelector('button')?.focus() }
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => Math.min(options.length - 1, a + 1)) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(0, a - 1)) }
    else if (e.key === 'Home') { e.preventDefault(); setActive(0) }
    else if (e.key === 'End') { e.preventDefault(); setActive(options.length - 1) }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(active) }
    else if (e.key === 'Escape' || e.key === 'Tab') { setOpen(false) }
  }

  const tone = dark
    ? 'border-white/15 bg-white/5 text-white hover:border-white/30'
    : 'border-ink/10 bg-surface text-ink hover:border-ink/25'
  return (
    <div ref={root} className={`relative ${className}`}>
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`${label}: ${current.label}`}
        onClick={() => show(!open)}
        onKeyDown={(e) => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); show(true) } }}
        className={`flex w-full min-w-0 items-center justify-between gap-3 rounded-md border px-3 py-2 text-left text-xs font-medium transition-colors ${tone}`}
      >
        <span className="truncate">{current.label}</span>
        <ChevronDown size={14} aria-hidden className={`shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <ul
          ref={list}
          role="listbox"
          tabIndex={-1}
          aria-label={label}
          aria-activedescendant={`${id}-${active}`}
          onKeyDown={onKey}
          className="absolute right-0 z-40 mt-1 max-h-72 min-w-full overflow-auto rounded-md border border-ink/15 bg-surface p-1 text-ink shadow-[0_12px_32px_-12px_rgb(26_29_31/0.35)] outline-none"
        >
          {options.map((o, i) => (
            <li
              key={o.value}
              id={`${id}-${i}`}
              role="option"
              aria-selected={o.value === value}
              onMouseEnter={() => setActive(i)}
              onClick={() => pick(i)}
              className={`flex cursor-pointer items-center justify-between gap-6 whitespace-nowrap rounded-[4px] px-2.5 py-2 text-xs ${i === active ? 'bg-ink/[0.06]' : ''}`}
            >
              <span>
                <span className="font-medium">{o.label}</span>
                {o.hint && <span className="ml-2 text-stone">{o.hint}</span>}
              </span>
              {o.value === value && <Check size={13} aria-hidden className="text-accent" />}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export interface SplitPart { key: string; label: string; value: number; color: string; note?: string }

/**
 * Para onde vai cada real: uma régua de 100 dividida entre os destinatários
 * do pagamento, com rótulos alinhados abaixo de cada fatia. Assinatura visual
 * do produto — aparece no gateway, no extrato e no site.
 */
export function SplitBar({ parts, total, format, dark = false, caption }: { parts: SplitPart[]; total: number; format: (v: number) => string; dark?: boolean; caption?: ReactNode }) {
  const visible = parts.filter((p) => p.value > 0)
  const rule = dark ? 'border-white/20' : 'border-ink/20'
  const muted = dark ? 'text-white/70' : 'text-stone'
  return (
    <figure>
      <div className="flex h-11 w-full overflow-hidden rounded-[3px]" role="img" aria-label={visible.map((p) => `${p.label}: ${format(p.value)} (${pct(p.value / total, 1)})`).join('; ')}>
        {visible.map((p) => (
          <span key={p.key} style={{ flexGrow: p.value, background: p.color }} className={`min-w-[3px] border-r-2 last:border-r-0 ${dark ? 'border-ink' : 'border-surface'}`} />
        ))}
      </div>
      <ol className={`mt-3 grid gap-x-4 gap-y-3 text-xs sm:grid-cols-3 lg:grid-cols-5`}>
        {visible.map((p) => (
          <li key={p.key} className={`border-l-2 pl-2.5 ${rule}`} style={{ borderLeftColor: p.color }}>
            <span className={muted}>{p.label}</span>
            <span className="mt-0.5 block text-sm font-semibold tabular-nums">{pct(p.value / total, 1)}</span>
            <span className={`block tabular-nums ${muted}`}>{format(p.value)}</span>
          </li>
        ))}
      </ol>
      {caption && <figcaption className={`mt-4 text-xs leading-relaxed ${muted}`}>{caption}</figcaption>}
    </figure>
  )
}

/** Tabela de dados com régua, cabeçalho discreto e números à direita */
export function DataTable({ head, children, className = '' }: { head: { label: ReactNode; align?: 'right' | 'left'; className?: string }[]; children: ReactNode; className?: string }) {
  return (
    <div className={`-mx-5 overflow-x-auto md:-mx-6 ${className}`}>
      <table className="w-full min-w-[640px] text-sm">
        <thead>
          <tr className="border-y border-ink/10 bg-paper/60 text-left text-xs text-stone">
            {head.map((h, i) => (
              <th key={i} scope="col" className={`px-5 py-2.5 font-medium first:md:pl-6 last:md:pr-6 ${h.align === 'right' ? 'text-right' : ''} ${h.className ?? ''}`}>{h.label}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-ink/[0.07] [&_td]:px-5 [&_td]:py-3 [&_td:first-child]:md:pl-6 [&_td:last-child]:md:pr-6">{children}</tbody>
      </table>
    </div>
  )
}

export function DemoNotice() {
  return (
    <p className="border-t border-ink/10 pt-4 text-xs leading-relaxed text-stone">
      <strong className="font-medium text-graphite">Ambiente de demonstração.</strong> Dados simulados de forma determinística para
      ilustrar o produto: pessoas, fornecedores, documentos fiscais e valores são fictícios e não representam histórico real
      nem projeção de rentabilidade das unidades.
    </p>
  )
}
