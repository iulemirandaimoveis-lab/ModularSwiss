import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Maximize2, Minus, Plus, Search, X } from 'lucide-react'
import { configStore, useConfig } from '../lib/configurator'
import { adjacent, combine, connected, loadLotMap, lotId, lotsLabel, type Lot, type LotMap } from '../lib/lots'
import { FOCUS_DEVELOPMENT } from '../data/developments'

/** O configurador implanta no empreendimento em foco da operação. */
const PLAN_SRC = FOCUS_DEVELOPMENT.plan?.src ?? '/data/bougainville-lotes.json'

type View = { x: number; y: number; w: number; h: number }

const MAX_LOTS = 4

/**
 * Planta real do Bougainville: navegue (arrastar, pinça, roda), escolha 1 a 4 lotes
 * confrontantes da mesma quadra e o motor 3D passa a implantar o projeto nesse terreno.
 */
export default function LotPicker() {
  const config = useConfig()
  const host = useRef<HTMLDivElement>(null)
  const [map, setMap] = useState<LotMap | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [near, setNear] = useState(false)
  const [view, setView] = useState<View | null>(null)
  const [hint, setHint] = useState<string | null>(null)
  const [query, setQuery] = useState('')

  // carrega a planta só quando a seção se aproxima da viewport
  useEffect(() => {
    const el = host.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: '600px' })
    io.observe(el)
    return () => io.disconnect()
  }, [])
  useEffect(() => {
    if (!near || map) return
    loadLotMap(PLAN_SRC).then(
      (m) => {
        setMap(m)
        setView(fitView(0, 0, m.meta.width, m.meta.height, 60))
      },
      (e: Error) => setError(e.message),
    )
  }, [near, map])

  const selected = useMemo(
    () => (map && config.lot ? config.lot.ns.map((n) => map.byId.get(lotId(config.lot!.q, n))).filter(Boolean) as Lot[] : []),
    [map, config.lot],
  )

  const apply = useCallback((lots: Lot[]) => {
    if (!lots.length) {
      configStore.set({ lot: null })
      return
    }
    const c = combine(lots)
    configStore.set({ lot: { q: lots[0].q, ns: lots.map((l) => l.n), ...c } })
  }, [])

  const toggle = useCallback(
    (lot: Lot) => {
      setHint(null)
      const cur = selected
      if (cur.some((l) => l.id === lot.id)) {
        const rest = cur.filter((l) => l.id !== lot.id)
        apply(connected(rest) ? rest : [])
        return
      }
      if (cur.length && cur[0].q === lot.q && cur.some((l) => adjacent(l, lot))) {
        if (cur.length >= MAX_LOTS) {
          setHint(`Máximo de ${MAX_LOTS} lotes por projeto.`)
          return
        }
        apply([...cur, lot])
        return
      }
      if (cur.length) setHint('Novo lote: só é possível somar lotes confrontantes da mesma quadra.')
      apply([lot])
    },
    [selected, apply],
  )

  const zoomTo = useCallback(
    (lots: Lot[] | { x: number; y: number }[], pad = 40) => {
      if (!map) return
      const pts = lots.flatMap((l) => ('pts' in l ? l.pts : [[l.x, l.y] as [number, number]]))
      const xs = pts.map((p) => p[0])
      const ys = pts.map((p) => p[1])
      setView(fitView(Math.min(...xs) - pad, Math.min(...ys) - pad, Math.max(...xs) + pad, Math.max(...ys) + pad))
    },
    [map],
  )

  const search = (e: React.FormEvent) => {
    e.preventDefault()
    if (!map) return
    const nums = query.match(/\d+/g)?.map(Number) ?? []
    if (!nums.length) return
    const [q, n] = nums
    if (n !== undefined) {
      const lot = map.byId.get(lotId(q, n))
      if (!lot) return setHint(`Lote ${n} da quadra ${q} não encontrado na planta.`)
      apply([lot])
      zoomTo([lot], 60)
      return
    }
    const inQ = map.lots.filter((l) => l.q === q)
    if (!inQ.length) return setHint(`Quadra ${q} sem lotes identificados na planta.`)
    setHint(null)
    zoomTo(inQ, 30)
  }

  const fit = (() => {
    if (!config.lot) return null
    const n = config.lot.ns.length
    return n === 1 ? 'padrao' : n === 2 ? 'dupla' : 'esquina'
  })()

  return (
    <div ref={host} className="grid gap-6 lg:grid-cols-12">
      <div className="relative h-[440px] overflow-hidden rounded-[28px] border border-white/10 bg-ink-2 lg:col-span-8 lg:h-[520px]">
        {map && view ? (
          <MapCanvas map={map} view={view} setView={setView} selected={selected} onPick={toggle} />
        ) : (
          <div className="absolute inset-0 grid place-items-center text-sm text-white/55">
            {error ? `Não foi possível carregar a planta: ${error}` : 'Carregando planta do loteamento…'}
          </div>
        )}

        <form onSubmit={search} className="absolute left-4 top-4 flex items-center gap-2 rounded-full border border-white/15 bg-ink/80 py-1.5 pl-3.5 pr-1.5 backdrop-blur">
          <Search size={14} className="text-white/50" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Quadra 27, lote 05"
            aria-label="Buscar quadra e lote"
            className="w-36 bg-transparent text-sm text-white placeholder:text-white/55 focus:outline-none sm:w-44"
          />
          <button className="rounded-full bg-white/10 px-3 py-1 text-xs text-white/80 hover:bg-white/20">Ir</button>
        </form>

        {map && (
          <div className="absolute right-4 top-4 flex flex-col overflow-hidden rounded-2xl border border-white/15 bg-ink/80 backdrop-blur">
            <MapBtn label="Aproximar" onClick={() => setView((v) => v && zoomView(v, 0.6, v.x + v.w / 2, v.y + v.h / 2))}><Plus size={15} /></MapBtn>
            <MapBtn label="Afastar" onClick={() => setView((v) => v && clampView(map, zoomView(v, 1.6, v.x + v.w / 2, v.y + v.h / 2)))}><Minus size={15} /></MapBtn>
            <MapBtn label="Ver loteamento inteiro" onClick={() => setView(fitView(0, 0, map.meta.width, map.meta.height, 60))}><Maximize2 size={14} /></MapBtn>
          </div>
        )}

        <div className="pointer-events-none absolute bottom-4 left-4 right-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-white/50">
          <Legend color="#3a4247">Lote</Legend>
          <Legend color="#7FA892">Selecionado</Legend>
          <span>Toque no lote; toque nos vizinhos da mesma quadra para somar até {MAX_LOTS}.</span>
        </div>
      </div>

      <div className="flex flex-col gap-4 lg:col-span-4">
        <div className="rounded-[24px] border border-white/10 bg-white/[0.03] p-5">
          <span className="eyebrow text-white/60">Terreno escolhido</span>
          {config.lot ? (
            <>
              <p className="mt-3 text-xl font-semibold tracking-tight">{lotsLabel(config.lot.q, config.lot.ns)}</p>
              <dl className="mt-4 grid grid-cols-3 gap-3 border-t border-white/10 pt-4 text-sm">
                <Info label="Área" value={`${config.lot.area} m²`} />
                <Info label="Testada" value={`${config.lot.w} m`} />
                <Info label="Profund." value={`${config.lot.d} m`} />
              </dl>
              {selected.some((l) => !l.traced) && (
                <p className="mt-3 text-[11px] leading-relaxed text-white/55">
                  Parte das divisas foi estimada a partir da numeração (linhas interrompidas no CAD).
                </p>
              )}
              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  onClick={() => zoomTo(selected, 50)}
                  className="rounded-full border border-white/15 px-3.5 py-2 text-xs text-white/80 hover:border-white/40"
                >
                  Centralizar no mapa
                </button>
                <button
                  onClick={() => apply([])}
                  className="flex items-center gap-1 rounded-full border border-white/15 px-3.5 py-2 text-xs text-white/60 hover:border-white/40"
                >
                  <X size={12} /> Remover
                </button>
              </div>
              {fit && (
                <p className="mt-4 text-xs text-white/50">
                  Tipologia de referência para {config.lot.ns.length} {config.lot.ns.length > 1 ? 'lotes' : 'lote'}:{' '}
                  <span className="text-white/80">{fit === 'padrao' ? 'Residência Padrão' : fit === 'dupla' ? 'Residência Dupla' : 'Residência Esquina'}</span>.
                  Escolha-a em “Ponto de partida” abaixo.
                </p>
              )}
            </>
          ) : (
            <p className="mt-3 text-sm text-white/55">
              Nenhum lote selecionado. O configurador usa um terreno genérico até você escolher um lote real na planta.
            </p>
          )}
          {hint && <p className="mt-3 text-xs text-[#e8a39d]">{hint}</p>}
        </div>
        <p className="text-[11px] leading-relaxed text-white/55">
          {map?.meta.note ?? 'Planta reconstruída da planta topográfica do loteamento.'} Disponibilidade comercial de cada lote
          deve ser confirmada com a equipe de vendas.
        </p>
      </div>
    </div>
  )
}

/* ---------------- mapa SVG ---------------- */

function fitView(x0: number, y0: number, x1: number, y1: number, pad = 0): View {
  return { x: x0 - pad, y: y0 - pad, w: Math.max(30, x1 - x0 + 2 * pad), h: Math.max(30, y1 - y0 + 2 * pad) }
}

function zoomView(v: View, k: number, cx: number, cy: number): View {
  const w = Math.max(25, v.w * k)
  const h = (v.h * w) / v.w
  return { x: cx - ((cx - v.x) * w) / v.w, y: cy - ((cy - v.y) * h) / v.h, w, h }
}

function clampView(map: LotMap, v: View): View {
  const maxW = map.meta.width * 1.6
  if (v.w <= maxW) return v
  return zoomView(v, maxW / v.w, v.x + v.w / 2, v.y + v.h / 2)
}

function MapCanvas({
  map, view, setView, selected, onPick,
}: {
  map: LotMap
  view: View
  setView: React.Dispatch<React.SetStateAction<View | null>>
  selected: Lot[]
  onPick: (l: Lot) => void
}) {
  const svg = useRef<SVGSVGElement>(null)
  const pointers = useRef(new Map<number, { x: number; y: number }>())
  const gesture = useRef<{ moved: number; pinch: number | null; lot: string | null }>({ moved: 0, pinch: null, lot: null })
  const [box, setBox] = useState({ w: 800, h: 500 })

  useEffect(() => {
    const el = svg.current
    if (!el) return
    const ro = new ResizeObserver(([e]) => setBox({ w: e.contentRect.width, h: e.contentRect.height }))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  // viewBox com a proporção do elemento (meet)
  const vb = useMemo(() => {
    const ar = box.w / Math.max(1, box.h)
    let { x, y, w, h } = view
    if (w / h > ar) {
      const nh = w / ar
      y -= (nh - h) / 2
      h = nh
    } else {
      const nw = h * ar
      x -= (nw - w) / 2
      w = nw
    }
    return { x, y, w, h }
  }, [view, box])
  const scale = box.w / vb.w // px por metro

  const toWorld = (cx: number, cy: number) => {
    const r = svg.current!.getBoundingClientRect()
    return { x: vb.x + ((cx - r.left) / r.width) * vb.w, y: vb.y + ((cy - r.top) / r.height) * vb.h }
  }

  // roda do mouse: zoom no cursor (sem rolar a página)
  useEffect(() => {
    const el = svg.current
    if (!el) return
    const wheel = (e: WheelEvent) => {
      e.preventDefault()
      const r = el.getBoundingClientRect()
      const p = { x: vb.x + ((e.clientX - r.left) / r.width) * vb.w, y: vb.y + ((e.clientY - r.top) / r.height) * vb.h }
      const k = Math.exp(e.deltaY * 0.0015)
      setView((v) => v && clampView(map, zoomView({ ...vb }, k, p.x, p.y)))
    }
    el.addEventListener('wheel', wheel, { passive: false })
    return () => el.removeEventListener('wheel', wheel)
  }, [vb, map, setView])

  const zoomed = vb.w < map.meta.width * 0.95

  const down = (e: React.PointerEvent) => {
    // o alvo é lido antes da captura do ponteiro (que redireciona eventos para o <svg>)
    gesture.current.lot = pointers.current.size === 0 ? (e.target as Element).getAttribute('data-lot') : null
    svg.current?.setPointerCapture(e.pointerId)
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    gesture.current.moved = 0
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()]
      gesture.current.pinch = Math.hypot(a.x - b.x, a.y - b.y)
    }
  }
  const move = (e: React.PointerEvent) => {
    const prev = pointers.current.get(e.pointerId)
    if (!prev) return
    const cur = { x: e.clientX, y: e.clientY }
    pointers.current.set(e.pointerId, cur)
    const r = svg.current!.getBoundingClientRect()
    if (pointers.current.size === 2 && gesture.current.pinch) {
      const [a, b] = [...pointers.current.values()]
      const dist = Math.hypot(a.x - b.x, a.y - b.y)
      const mid = toWorld((a.x + b.x) / 2, (a.y + b.y) / 2)
      const k = gesture.current.pinch / Math.max(1, dist)
      gesture.current.pinch = dist
      gesture.current.moved += 10
      setView(clampView(map, zoomView(vb, k, mid.x, mid.y)))
      return
    }
    const dx = ((cur.x - prev.x) / r.width) * vb.w
    const dy = ((cur.y - prev.y) / r.height) * vb.h
    gesture.current.moved += Math.abs(cur.x - prev.x) + Math.abs(cur.y - prev.y)
    setView({ ...vb, x: vb.x - dx, y: vb.y - dy })
  }
  const up = (e: React.PointerEvent) => {
    const wasTap = pointers.current.size === 1 && gesture.current.moved <= 6 && e.type === 'pointerup'
    pointers.current.delete(e.pointerId)
    if (pointers.current.size < 2) gesture.current.pinch = null
    if (wasTap && gesture.current.lot) {
      const lot = map.byId.get(gesture.current.lot)
      if (lot) onPick(lot)
    }
    gesture.current.lot = null
  }

  const inView = (x: number, y: number, m = 20) => x > vb.x - m && x < vb.x + vb.w + m && y > vb.y - m && y < vb.y + vb.h + m
  const fs = (px: number) => px / scale // tamanho constante em tela

  return (
    <svg
      ref={svg}
      viewBox={`${vb.x} ${vb.y} ${vb.w} ${vb.h}`}
      className="absolute inset-0 h-full w-full cursor-grab select-none active:cursor-grabbing"
      style={{ touchAction: zoomed ? 'none' : 'pan-y' }}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
      role="img"
      aria-label="Planta do loteamento Bougainville com lotes selecionáveis"
    >
      <BaseLayer lots={map.lots} />
      {selected.map((l) => (
        <path key={l.id} d={l.path} fill="#7FA892" stroke="#d9efe2" strokeWidth={fs(1.5)} pointerEvents="none" />
      ))}
      {scale > 0.9 &&
        map.quadras.filter((q) => inView(q.x, q.y)).map((q) => (
          <g key={q.q} pointerEvents="none">
            <circle cx={q.x} cy={q.y} r={fs(11)} fill="#1A1D1F" stroke="#ffffff55" strokeWidth={fs(1)} />
            <text x={q.x} y={q.y} fontSize={fs(10)} fill="#fff" textAnchor="middle" dominantBaseline="central" fontFamily="JetBrains Mono Variable, monospace">{q.q}</text>
          </g>
        ))}
      {scale > 2.2 &&
        map.lots.filter((l) => inView(l.cx, l.cy)).map((l) => (
          <text key={l.id} x={l.cx} y={l.cy} fontSize={fs(9)} fill="#ffffffa0" textAnchor="middle" dominantBaseline="central" pointerEvents="none" fontFamily="JetBrains Mono Variable, monospace">
            {String(l.n).padStart(2, '0')}
          </text>
        ))}
      {scale > 1.4 &&
        map.streets.filter((s) => inView(s.x, s.y)).map((s, i) => (
          <text key={i} x={s.x} y={s.y} fontSize={fs(9)} fill="#ffffff70" textAnchor="middle" dominantBaseline="central" transform={`rotate(${s.a} ${s.x} ${s.y})`} pointerEvents="none" letterSpacing={fs(1)}>
            {s.t.toUpperCase()}
          </text>
        ))}
    </svg>
  )
}

/** Camada estática com os ~3.600 lotes (não re-renderiza ao navegar). */
const BaseLayer = memo(function BaseLayer({ lots }: { lots: Lot[] }) {
  return (
    <g className="[&>path:hover]:fill-[#4d5d55]" stroke="#ffffff30" strokeWidth={0.7} vectorEffect="non-scaling-stroke">
      {lots.map((l) => (
        <path key={l.id} d={l.path} data-lot={l.id} fill={l.traced ? '#3a4247' : '#343b40'} vectorEffect="non-scaling-stroke" style={{ cursor: 'pointer' }} />
      ))}
    </g>
  )
})

function MapBtn({ children, onClick, label }: { children: React.ReactNode; onClick: () => void; label: string }) {
  return (
    <button type="button" aria-label={label} onClick={onClick} className="grid h-9 w-9 place-items-center text-white/75 hover:bg-white/10">
      {children}
    </button>
  )
}

function Legend({ color, children }: { color: string; children: React.ReactNode }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className="h-2.5 w-2.5 rounded-sm" style={{ background: color }} />
      {children}
    </span>
  )
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="eyebrow !text-[9px] text-white/55">{label}</dt>
      <dd className="mt-1 font-semibold">{value}</dd>
    </div>
  )
}
