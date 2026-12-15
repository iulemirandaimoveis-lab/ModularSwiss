import { useState } from 'react'
import { CHANNELS, CHANNEL_COLOR } from '../domain/channels'
import { monthLabel } from '../domain/dates'
import type { ChannelId } from '../domain/types'
import { Segmented } from './kit'
import { compact, money, pct } from './format'

interface MonthPoint { month: string; revenue: number; occupancy: number; adr: number; revpar: number }

/**
 * Receita de diárias por mês. Série única (sem legenda de série); o estado
 * "realizado x contratado" é codificado por cor + textura e explicado na legenda.
 */
export function RevenueChart({ data, currentMonth }: { data: MonthPoint[]; currentMonth: string }) {
  const [hover, setHover] = useState<number | null>(null)
  const [view, setView] = useState<'chart' | 'table'>('chart')
  const W = 720, H = 240, padL = 56, padB = 28, padT = 12
  const max = Math.max(1, ...data.map((d) => d.revenue))
  const nice = niceMax(max)
  const bw = (W - padL) / data.length
  const y = (v: number) => padT + (H - padT - padB) * (1 - v / nice)
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => t * nice)
  const h = hover !== null ? data[hover] : null

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-5 text-xs text-stone">
          <span className="flex items-center gap-2"><i className="h-2.5 w-2.5 rounded-[3px] bg-accent" />Realizado</span>
          <span className="flex items-center gap-2"><i className="h-2.5 w-2.5 rounded-[3px] border border-accent bg-[repeating-linear-gradient(45deg,#2E4B3F_0_1.5px,transparent_1.5px_4px)]" />Contratado (reservas futuras)</span>
        </div>
        <Segmented label="Visualização" value={view} onChange={setView} options={[{ value: 'chart', label: 'Gráfico' }, { value: 'table', label: 'Tabela' }]} />
      </div>
      {view === 'chart' ? (
        <div className="relative">
          <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Receita de diárias por mês">
            <defs>
              <pattern id="hatch" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                <rect width="5" height="5" fill="#2E4B3F" fillOpacity="0.12" />
                <line x1="0" y1="0" x2="0" y2="5" stroke="#2E4B3F" strokeWidth="1.6" />
              </pattern>
            </defs>
            {ticks.map((t) => (
              <g key={t}>
                <line x1={padL} x2={W} y1={y(t)} y2={y(t)} stroke="#1A1D1F" strokeOpacity={t === 0 ? 0.3 : 0.07} />
                <text x={padL - 8} y={y(t) + 4} textAnchor="end" fontSize="10" fill="#6B6F72" fontFamily="JetBrains Mono Variable">{t ? compact(t).replace('R$ ', '') : '0'}</text>
              </g>
            ))}
            {data.map((d, i) => {
              const x = padL + i * bw + 3
              const w = bw - 6
              const top = y(d.revenue)
              const future = d.month > currentMonth
              const r = Math.min(4, (y(0) - top) / 2)
              return (
                <g key={d.month} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
                  <rect x={padL + i * bw} y={padT} width={bw} height={H - padT - padB} fill="transparent" />
                  {d.revenue > 0 && (
                    <path
                      d={`M${x},${y(0)} V${top + r} Q${x},${top} ${x + r},${top} H${x + w - r} Q${x + w},${top} ${x + w},${top + r} V${y(0)} Z`}
                      fill={future ? 'url(#hatch)' : '#2E4B3F'}
                      stroke={future ? '#2E4B3F' : 'none'}
                      strokeWidth={future ? 1 : 0}
                      opacity={hover === null || hover === i ? 1 : 0.45}
                    />
                  )}
                  <text x={x + w / 2} y={H - 8} textAnchor="middle" fontSize="10" fill={d.month === currentMonth ? '#1A1D1F' : '#6B6F72'} fontWeight={d.month === currentMonth ? 600 : 400} fontFamily="JetBrains Mono Variable">
                    {monthLabel(d.month)}
                  </text>
                </g>
              )
            })}
          </svg>
          {h && hover !== null && (
            <div
              className="pointer-events-none absolute top-0 z-10 w-48 -translate-x-1/2 rounded-xl bg-ink px-4 py-3 text-xs text-white shadow-xl"
              style={{ left: `${((padL + (hover + 0.5) * bw) / W) * 100}%` }}
            >
              <p className="font-medium">{monthLabel(h.month, true)} {h.month > currentMonth && <span className="text-white/50">· contratado</span>}</p>
              <dl className="mt-2 grid grid-cols-2 gap-y-1 tabular-nums">
                <dt className="text-white/55">Receita</dt><dd className="text-right">{compact(h.revenue)}</dd>
                <dt className="text-white/55">Ocupação</dt><dd className="text-right">{pct(h.occupancy)}</dd>
                <dt className="text-white/55">ADR</dt><dd className="text-right">{money(h.adr)}</dd>
                <dt className="text-white/55">RevPAR</dt><dd className="text-right">{money(h.revpar)}</dd>
              </dl>
            </div>
          )}
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm tabular-nums">
            <thead className="text-left text-xs text-stone"><tr><th className="py-2 font-medium">Mês</th><th className="text-right font-medium">Receita</th><th className="text-right font-medium">Ocupação</th><th className="text-right font-medium">ADR</th><th className="text-right font-medium">RevPAR</th></tr></thead>
            <tbody>
              {data.map((d) => (
                <tr key={d.month} className="border-t border-ink/5">
                  <td className="py-2">{monthLabel(d.month, true)}{d.month > currentMonth && <span className="ml-2 text-xs text-stone">contratado</span>}</td>
                  <td className="text-right">{money(d.revenue)}</td><td className="text-right">{pct(d.occupancy)}</td><td className="text-right">{money(d.adr)}</td><td className="text-right">{money(d.revpar)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

/** Participação de receita por canal: barras rotuladas (identidade nunca só pela cor) */
export function ChannelMixBars({ rows }: { rows: { channel: ChannelId; revenue: number; share: number; effectiveFee: number; nights: number }[] }) {
  const max = Math.max(...rows.map((r) => r.share), 0.01)
  return (
    <ul className="space-y-4">
      {rows.map((r) => (
        <li key={r.channel} className="group" title={`${CHANNELS[r.channel].name}: ${money(r.revenue)} · ${r.nights} noites · comissão efetiva ${pct(r.effectiveFee, 1)}`}>
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="flex items-center gap-2"><i className="h-2.5 w-2.5 rounded-[3px]" style={{ background: CHANNEL_COLOR[r.channel] }} />{CHANNELS[r.channel].name}</span>
            <span className="tabular-nums"><span className="font-medium">{pct(r.share)}</span> <span className="text-xs text-stone">· {compact(r.revenue)}</span></span>
          </div>
          <div className="mt-1.5 h-2 rounded-full bg-ink/5">
            <div className="h-2 rounded-full transition-[width] duration-700" style={{ width: `${(r.share / max) * 100}%`, background: CHANNEL_COLOR[r.channel] }} />
          </div>
          <p className="mt-1 text-[11px] text-stone">Comissão efetiva {pct(r.effectiveFee, 1)} · {r.nights} noites</p>
        </li>
      ))}
    </ul>
  )
}

function niceMax(v: number) {
  const p = 10 ** Math.floor(Math.log10(v))
  const n = v / p
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p
}
