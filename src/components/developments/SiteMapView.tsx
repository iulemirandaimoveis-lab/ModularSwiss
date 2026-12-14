import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useMemo, useState, type KeyboardEvent } from 'react'
import { ArrowUpRight, Check, Info, MousePointerClick, X } from 'lucide-react'
import {
  LOT_STATUS_LABEL, type Development, type Lot, type LotStatus, type Typology,
} from '../../data/developments'
import { centroid, toPath } from '../../data/developments/geometry'
import { fitGroups, groupForLot, isSellable, lotRange } from '../../lib/lots'
import { interestStore } from '../../lib/interest'
import { EASE } from '../../lib/motion'
import { readParam, writeParams } from '../../lib/urlState'

/** Rótulo curto exibido no próprio lote — o status nunca depende só da cor */
const STATUS_SHORT: Partial<Record<LotStatus, string>> = {
  reservado: 'RESERV.',
  vendido: 'VENDIDO',
  'em-obra': 'EM OBRA',
  indisponivel: 'INDISP.',
}

const STATUS_STYLE: Record<LotStatus, { fill: string; stroke: string; text: string }> = {
  disponivel: { fill: 'rgba(255,255,255,0.05)', stroke: 'rgba(255,255,255,0.28)', text: 'rgba(255,255,255,0.75)' },
  reservado: { fill: 'rgba(201,162,122,0.28)', stroke: '#C9A27A', text: '#E8D3BC' },
  vendido: { fill: 'rgba(107,111,114,0.55)', stroke: 'rgba(255,255,255,0.12)', text: 'rgba(255,255,255,0.7)' },
  'em-obra': { fill: 'rgba(46,75,63,0.8)', stroke: '#7FA892', text: '#DDE9E2' },
  indisponivel: { fill: 'rgba(255,255,255,0.02)', stroke: 'rgba(255,255,255,0.08)', text: 'rgba(255,255,255,0.55)' },
}

export default function SiteMapView({ dev }: { dev: Development }) {
  const map = dev.map!
  // estado inicial vindo da URL, só se ela se refere a este empreendimento
  const fromUrl = readParam('empreendimento') === dev.slug
  const [filter, setFilter] = useState<string | null>(() => {
    const t = fromUrl ? readParam('tipologia') : null
    return dev.typologies.some((x) => x.id === t) ? t : null
  })
  const [selected, setSelected] = useState<string | null>(() => {
    const l = fromUrl ? readParam('lote') : null
    return map.lots.some((x) => x.id === l) ? l : null
  })

  useEffect(() => {
    if (!filter && !selected && readParam('empreendimento') !== dev.slug) return
    writeParams({
      empreendimento: filter || selected ? dev.slug : null,
      tipologia: filter,
      lote: selected,
    })
  }, [dev.slug, filter, selected])

  const typology = dev.typologies.find((t) => t.id === filter)
  const eligible = useMemo(() => {
    if (!typology) return null
    return new Set(fitGroups(map.lots, typology.fit).flat().map((l) => l.id))
  }, [map.lots, typology])

  const lot = map.lots.find((l) => l.id === selected)
  const group = lot && typology ? groupForLot(map.lots, typology.fit, lot.id) : lot && isSellable(lot) ? [lot] : undefined
  const groupIds = new Set(group?.map((l) => l.id))

  const fits = (l: Lot) => dev.typologies.filter((t) => groupForLot(map.lots, t.fit, l.id))

  const counts = map.lots.reduce<Partial<Record<LotStatus, number>>>((acc, l) => ({ ...acc, [l.status]: (acc[l.status] ?? 0) + 1 }), {})
  const statusesInUse = (Object.keys(LOT_STATUS_LABEL) as LotStatus[]).filter((s) => counts[s])

  const onLotKey = (e: KeyboardEvent, id: string) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      setSelected(id)
    }
  }

  const [vx, vy, vw, vh] = map.viewBox
  const unit = vw / 124 // escala de texto relativa ao tamanho do desenho

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <div className="min-w-0 lg:col-span-8">
        {/* filtro por tipologia */}
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filtrar lotes por tipologia">
          <span className="eyebrow mr-2 text-white/55">Onde cabe</span>
          {[null, ...dev.typologies.map((t) => t.id)].map((id) => {
            const t = dev.typologies.find((x) => x.id === id)
            const on = filter === id
            return (
              <button
                key={id ?? 'all'}
                type="button"
                aria-pressed={on}
                onClick={() => setFilter(id)}
                className={`rounded-full border px-3.5 py-1.5 text-xs transition-colors ${
                  on ? 'border-accent-light bg-accent-light text-ink' : 'border-white/15 text-white/70 hover:border-white/40'
                }`}
              >
                {t ? t.name.replace('Residência ', '') : 'Todos os lotes'}
              </button>
            )
          })}
        </div>

        <figure className="relative mt-4 overflow-hidden rounded-[28px] border border-white/10 bg-ink-2 p-3 sm:p-5">
          <div className="-mx-3 overflow-x-auto px-3 sm:mx-0 sm:px-0" data-lenis-prevent>
          <svg
            viewBox={`${vx} ${vy} ${vw} ${vh}`}
            className="h-auto w-full min-w-[620px] select-none sm:min-w-0"
            role="group"
            aria-label={`Mapa de lotes do ${dev.name}`}
          >
            <defs>
              <pattern id="hatch" width="1.6" height="1.6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                <line x1="0" y1="0" x2="0" y2="1.6" stroke="rgba(201,162,122,0.6)" strokeWidth="0.4" />
              </pattern>
            </defs>

            {map.streets.map((s) => {
              const [lx, ly] = s.label.at
              return (
                <g key={s.name} aria-hidden>
                  <path d={toPath(s.shape)} fill="#2B2F32" />
                  <text
                    x={lx}
                    y={ly}
                    transform={s.label.rotate ? `rotate(${s.label.rotate} ${lx} ${ly})` : undefined}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fontSize={2.1 * unit}
                    letterSpacing={0.5 * unit}
                    fill="rgba(255,255,255,0.45)"
                    className="font-mono uppercase"
                  >
                    {s.name}
                  </text>
                </g>
              )
            })}

            {map.features?.map((f) => (
              <path key={f.name} d={toPath(f.shape)} fill={f.kind === 'verde' ? 'rgba(127,168,146,0.18)' : 'rgba(255,255,255,0.06)'} aria-hidden />
            ))}

            {map.lots.map((l) => {
              const st = STATUS_STYLE[l.status]
              const inGroup = groupIds.has(l.id)
              const dim = eligible && !eligible.has(l.id)
              const hint = eligible?.has(l.id)
              const [cx, cy] = centroid(l.shape)
              return (
                <g
                  key={l.id}
                  role="button"
                  tabIndex={0}
                  aria-pressed={selected === l.id}
                  aria-label={`Lote ${l.id}, ${l.area} m², ${LOT_STATUS_LABEL[l.status]}`}
                  onClick={() => setSelected(l.id)}
                  onKeyDown={(e) => onLotKey(e, l.id)}
                  className="cursor-pointer outline-none [&:focus-visible>path]:stroke-[#B71C1C]"
                  style={{ opacity: dim ? 0.28 : 1, transition: 'opacity .35s' }}
                >
                  <path
                    d={toPath(l.shape)}
                    fill={inGroup ? '#7FA892' : hint ? 'rgba(127,168,146,0.22)' : st.fill}
                    stroke={inGroup || hint ? '#7FA892' : st.stroke}
                    strokeWidth={0.35}
                    style={{ transition: 'fill .3s, stroke .3s' }}
                  />
                  {l.status === 'reservado' && !inGroup && <path d={toPath(l.shape)} fill="url(#hatch)" />}
                  <text
                    x={cx}
                    y={cy}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fontSize={2.6 * unit}
                    fill={inGroup ? '#1A1D1F' : st.text}
                    className="pointer-events-none font-mono font-semibold"
                  >
                    {String(l.number).padStart(2, '0')}
                  </text>
                  {STATUS_SHORT[l.status] && !inGroup && (
                    <text
                      x={cx}
                      y={cy + 3 * unit}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fontSize={1.3 * unit}
                      letterSpacing={0.15 * unit}
                      fill={st.text}
                      className="pointer-events-none font-mono"
                    >
                      {STATUS_SHORT[l.status]}
                    </text>
                  )}
                </g>
              )
            })}
            {map.north !== undefined && (
              <g transform={`translate(${vx + vw - 6 * unit} ${vy + vh - 6 * unit}) rotate(${map.north})`} aria-label="Norte">
                <circle r={3.2 * unit} fill="rgba(26,29,31,0.8)" stroke="rgba(255,255,255,0.3)" strokeWidth={0.2} />
                <path d={`M0,${-2.4 * unit}L${unit},${unit}L0,${0.3 * unit}L${-unit},${unit}Z`} fill="#F2F2F0" />
                <text y={-3.8 * unit} textAnchor="middle" fontSize={1.6 * unit} fill="rgba(255,255,255,0.7)" className="font-mono">N</text>
              </g>
            )}
          </svg>
          </div>

          <figcaption className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <ul className="flex flex-wrap gap-x-4 gap-y-2 text-[11px] text-white/60">
              {statusesInUse.map((s) => (
                <li key={s} className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-sm border" style={{ background: STATUS_STYLE[s].fill, borderColor: STATUS_STYLE[s].stroke }} />
                  {LOT_STATUS_LABEL[s]} <span className="font-mono text-white/55">{counts[s]}</span>
                </li>
              ))}
              {typology && (
                <li className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-sm border border-accent-light bg-accent-light/30" /> Compatível com {typology.name}
                </li>
              )}
            </ul>
            {map.source === 'esquematico' && (
              <span className="eyebrow !text-[9px] text-white/55">Mapa esquemático</span>
            )}
          </figcaption>
        </figure>
      </div>

      {/* painel do lote */}
      <div className="min-w-0 lg:col-span-4">
        <AnimatePresence mode="wait">
          {lot ? (
            <motion.div
              key={lot.id + (typology?.id ?? '')}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.4, ease: EASE }}
              className="flex h-full flex-col rounded-[28px] border border-white/10 bg-white/[0.03] p-7"
              aria-live="polite"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <span className="eyebrow text-accent-light">Quadra {lot.block} · {LOT_STATUS_LABEL[lot.status]}</span>
                  <h4 className="mt-2 text-4xl font-semibold tracking-[-0.04em]">Lote {lot.id}</h4>
                </div>
                <button type="button" onClick={() => setSelected(null)} aria-label="Limpar seleção" className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-white/15 hover:border-white/40">
                  <X size={15} />
                </button>
              </div>

              <dl className="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-white/10 bg-white/10 text-sm">
                <Cell label="Área" value={`≈ ${lot.area} m²`} />
                <Cell label="Testada" value={`${lot.front} m`} />
                <Cell label="Frente" value={lot.street} wide />
                {lot.corner && <Cell label="Posição" value="Lote de esquina" wide />}
              </dl>

              {isSellable(lot) ? (
                <>
                  <span className="eyebrow mt-6 text-white/55">Tipologias que cabem aqui</span>
                  <ul className="mt-3 space-y-2 text-sm">
                    {dev.typologies.map((t) => {
                      const ok = fits(lot).includes(t)
                      return (
                        <li key={t.id} className={`flex items-center gap-2 ${ok ? 'text-white/85' : 'text-white/55 line-through'}`}>
                          {ok ? <Check size={14} className="text-accent-light" /> : <X size={14} />}
                          {t.name} <span className="font-mono text-xs text-white/55">· {t.lot}</span>
                        </li>
                      )
                    })}
                  </ul>

                  {group && (
                    <p className="mt-6 rounded-2xl border border-accent-light/30 bg-accent-light/10 p-4 text-sm text-white/80">
                      {lotRange(group)} · <span className="font-mono">≈ {group.reduce((s, l) => s + l.area, 0)} m²</span>
                      {typology && <span className="block text-xs text-white/50">Combinação para {typology.name}</span>}
                    </p>
                  )}
                  {typology && !group && (
                    <p className="mt-6 flex gap-2 text-sm text-white/55"><Info size={15} className="mt-0.5 shrink-0" /> A {typology.name} não cabe a partir deste lote.</p>
                  )}

                  <a
                    href="#contato"
                    onClick={() => interestStore.set(toInterest(dev, group ?? [lot], typology))}
                    className="btn-primary mt-8 self-start !bg-paper !text-ink hover:!bg-accent-light lg:mt-auto"
                  >
                    Tenho interesse <ArrowUpRight size={16} />
                  </a>
                </>
              ) : (
                <p className="mt-6 text-sm text-white/55">
                  Este lote não está disponível. Fale com o comercial para entrar na lista de espera ou conhecer lotes equivalentes.
                </p>
              )}
            </motion.div>
          ) : (
            <motion.div
              key="empty"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex h-full flex-col rounded-[28px] border border-dashed border-white/15 p-7"
            >
              <MousePointerClick className="text-accent-light" />
              <h4 className="mt-5 text-2xl font-semibold tracking-tight">Escolha seu lote.</h4>
              <p className="mt-3 text-sm text-white/55">
                Selecione uma tipologia para ver onde ela cabe e clique em um lote para ver área, frente e a combinação
                de lotes necessária.
              </p>
              <dl className="mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-white/10 bg-white/10 text-sm">
                <Cell label="Lotes no mapa" value={String(map.lots.length)} />
                <Cell label="Disponíveis" value={String(counts.disponivel ?? 0)} />
              </dl>
              {map.note && <p className="mt-auto pt-8 text-xs leading-relaxed text-white/55">{map.note}</p>}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}

function toInterest(dev: Development, lots: Lot[], typology?: Typology) {
  return {
    development: dev.slug,
    developmentName: dev.name,
    typology: typology?.name,
    lots: lots.map((l) => l.id),
    label: [dev.name, lotRange(lots), typology?.name].filter(Boolean).join(' · '),
  }
}

function Cell({ label, value, wide }: { label: string; value: string; wide?: boolean }) {
  return (
    <div className={`bg-ink p-4 ${wide ? 'col-span-2' : ''}`}>
      <dt className="eyebrow !text-[9px] text-white/55">{label}</dt>
      <dd className="mt-2 font-semibold">{value}</dd>
    </div>
  )
}
