import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Maximize2, Minus, Plus, Search, X } from 'lucide-react'
import { configStore, useConfig } from '../lib/configurator'
import { adjacent, combine, connected, loadLotMap, lotId, lotsLabel, parseLotQuery, type Lot, type LotMap } from '../lib/lots'
import { LOT_STATUS, lotsStatus, useInventory, type Inventory, type InventoryState, type LotStatus } from '../lib/inventory'
import { capacity, type Capacity } from '../lib/planner'
import { PLANNED_DEVELOPMENTS } from '../data/developments'
import { activeDevelopmentStore, useActiveDevelopment } from '../lib/activeDevelopment'
import { RESERVATIONS_ENABLED, useReservations, withReservations } from '../lib/reservations'
import ReservePanel from './ReservePanel'
import { brl } from '../lib/site'

type Layer = 'situacao' | 'potencial'

/* situação comercial: cor + textura (cor nunca é o único indicador) */
const STATUS_FILL: Record<LotStatus, string> = {
  disponivel: '#2f6b55',
  reservado: 'url(#lot-reservado)',
  vendido: 'url(#lot-vendido)',
  bloqueado: 'url(#lot-bloqueado)',
}
/* potencial construtivo: escala sequencial por suítes que cabem */
const CAP_CLASSES = [
  { min: 5, fill: '#8fd0e0', label: '5–6 suítes' },
  { min: 4, fill: '#3f8ea6', label: '4 suítes' },
  { min: 3, fill: '#2a5b6c', label: '3 suítes' },
  { min: 0, fill: '#3a3f44', label: 'até 2 suítes' },
]
const capFill = (c: Capacity) => CAP_CLASSES.find((k) => c.suites >= k.min)!.fill

type View = { x: number; y: number; w: number; h: number }

const MAX_LOTS = 4

/**
 * Planta real do loteamento ativo (Bougainville, Alto Bellevue…): navegue (arrastar, pinça, roda),
 * escolha 1 a 4 lotes confrontantes da mesma quadra e o motor 3D passa a implantar o projeto nesse terreno.
 */
export default function LotPicker() {
  const config = useConfig()
  const dev = useActiveDevelopment()
  const planSrc = dev.plan!.src
  const host = useRef<HTMLDivElement>(null)
  const [loaded, setLoaded] = useState<{ src: string; map: LotMap } | null>(null)
  const map = loaded?.src === planSrc ? loaded.map : null
  const [failed, setFailed] = useState<{ src: string; msg: string } | null>(null)
  const error = failed?.src === planSrc ? failed.msg : null
  const [near, setNear] = useState(false)
  const [view, setView] = useState<View | null>(null)
  const [hint, setHint] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [layer, setLayer] = useState<Layer>('situacao')
  const inventory = useInventory(dev.inventory?.src, near)
  const reservations = useReservations(dev.slug, near)
  const inv = useMemo(
    () => withReservations(inventory.state === 'ready' ? inventory.data : null, reservations.data),
    [inventory, reservations.data],
  )
  const caps = useCapacities(map, layer === 'potencial')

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
    let alive = true
    loadLotMap(planSrc).then(
      (m) => {
        if (!alive) return
        setLoaded({ src: planSrc, map: m })
        setView(fitView(0, 0, m.meta.width, m.meta.height, 60))
      },
      (e: Error) => alive && setFailed({ src: planSrc, msg: e.message }),
    )
    return () => {
      alive = false
    }
  }, [near, map, planSrc])

  const selected = useMemo(
    () =>
      map && config.lot?.dev === dev.slug
        ? (config.lot.ns.map((n) => map.byId.get(lotId(config.lot!.q, n))).filter(Boolean) as Lot[])
        : [],
    [map, config.lot, dev.slug],
  )

  const apply = useCallback((lots: Lot[]) => {
    if (!lots.length) {
      configStore.set({ lot: null })
      return
    }
    const c = combine(lots)
    const ns = lots.map((l) => l.n)
    const st = lotsStatus(inv, lots[0].q, ns)
    configStore.set({
      lot: { dev: dev.slug, q: lots[0].q, ns, ...c, ...(st?.status ? { status: st.status } : {}), ...(st?.price ? { price: st.price } : {}) },
    })
  }, [inv, dev.slug])

  // planilha/pré-reservas chegaram depois da escolha: atualiza a situação comercial do lote já selecionado
  useEffect(() => {
    if (!inv || !selected.length) return
    const st = lotsStatus(inv, selected[0].q, selected.map((l) => l.n))
    if (st?.status && st.status !== configStore.get().lot?.status) apply(selected)
  }, [inv, selected, apply])

  const fills = useMemo(() => {
    if (layer === 'potencial') {
      if (!caps) return null
      return new Map([...caps].map(([id, c]) => [id, capFill(c)]))
    }
    if (!inv) return null
    return new Map([...inv.entries].map(([id, e]) => [id, STATUS_FILL[e.status]]))
  }, [layer, caps, inv])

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
    const parsed = parseLotQuery(query)
    if (!parsed) return setHint('Digite a quadra e o lote, por exemplo: ' + searchExample(map))
    const { q, n } = parsed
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

  const cap = config.lot ? capacity(config.lot) : null
  const status = config.lot?.status

  return (
    <div ref={host} className="grid gap-6 lg:grid-cols-12">
      {PLANNED_DEVELOPMENTS.length > 1 && (
        <div role="group" aria-label="Loteamento" className="flex flex-wrap items-center gap-2 lg:col-span-12">
          <span className="eyebrow mr-1 text-white/55">Loteamento</span>
          {PLANNED_DEVELOPMENTS.map((d) => (
            <button
              key={d.slug}
              type="button"
              aria-pressed={d.slug === dev.slug}
              onClick={() => {
                setHint(null)
                setQuery('')
                setView(null)
                activeDevelopmentStore.set(d.slug)
              }}
              className={`min-h-10 rounded-full border px-4 text-sm transition-colors ${
                d.slug === dev.slug ? 'border-paper bg-paper text-ink' : 'border-white/15 text-white/75 hover:border-white/40'
              }`}
            >
              {d.name} <span className={d.slug === dev.slug ? 'text-ink/75' : 'text-white/60'}>· {d.city}</span>
            </button>
          ))}
        </div>
      )}
      <div className="relative h-[440px] overflow-hidden rounded-[28px] border border-white/10 bg-ink-2 lg:col-span-8 lg:h-[520px]">
        {map && view ? (
          <MapCanvas key={dev.slug} name={dev.name} map={map} view={view} setView={setView} selected={selected} onPick={toggle} fills={fills} caps={layer === 'potencial' ? caps : null} inv={layer === 'situacao' ? inv : null} />
        ) : (
          <div className="absolute inset-0 grid place-items-center text-sm text-white/55">
            {error ? `Não foi possível carregar a planta: ${error}` : 'Carregando planta do loteamento…'}
          </div>
        )}

        <form onSubmit={search} className="absolute left-4 top-4 flex min-h-11 items-center gap-2 rounded-full border border-white/15 bg-ink/80 py-1 pl-3.5 pr-1 backdrop-blur">
          <Search size={14} className="text-white/50" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={map ? searchExample(map) : 'Quadra e lote'}
            aria-label="Buscar quadra e lote"
            className="min-h-9 w-32 bg-transparent text-base text-white sm:w-44 sm:text-sm placeholder:text-white/55 focus:outline-none"
          />
          <button className="min-h-9 min-w-11 rounded-full bg-white/10 px-3 text-sm text-white/85 hover:bg-white/20">Ir</button>
        </form>

        {map && (
          <div className="absolute right-4 top-4 flex flex-col overflow-hidden rounded-2xl border border-white/15 bg-ink/80 backdrop-blur">
            <MapBtn label="Aproximar" onClick={() => setView((v) => v && zoomView(v, 0.6, v.x + v.w / 2, v.y + v.h / 2))}><Plus size={15} /></MapBtn>
            <MapBtn label="Afastar" onClick={() => setView((v) => v && clampView(map, zoomView(v, 1.6, v.x + v.w / 2, v.y + v.h / 2)))}><Minus size={15} /></MapBtn>
            <MapBtn label="Ver loteamento inteiro" onClick={() => setView(fitView(0, 0, map.meta.width, map.meta.height, 60))}><Maximize2 size={14} /></MapBtn>
          </div>
        )}

        <div className="absolute inset-x-4 bottom-4 flex flex-col gap-2">
          <div role="group" aria-label="Camada do mapa" className="flex w-fit overflow-hidden rounded-full border border-white/15 bg-ink/85 p-0.5 text-xs backdrop-blur">
            {(['situacao', 'potencial'] as const).map((l) => (
              <button
                key={l}
                type="button"
                aria-pressed={layer === l}
                onClick={() => setLayer(l)}
                className={`min-h-10 rounded-full px-3.5 transition-colors ${layer === l ? 'bg-paper text-ink' : 'text-white/70 hover:text-white'}`}
              >
                {l === 'situacao' ? (dev.inventory || RESERVATIONS_ENABLED ? 'Situação comercial' : 'Planta') : 'Potencial construtivo'}
              </button>
            ))}
          </div>
          <div className="pointer-events-none flex w-fit max-w-full flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl bg-ink/85 px-3 py-1.5 text-[11px] text-white/75 backdrop-blur">
            {layer === 'potencial' ? (
              caps ? (
                CAP_CLASSES.map((c) => <Legend key={c.label} color={c.fill}>{c.label}</Legend>)
              ) : (
                <span>Calculando o que cabe em cada lote…</span>
              )
            ) : inv ? (
              // sem planilha, só as pré-reservas do site são conhecidas: não exibe contagens que não existem
              ((dev.inventory ? Object.keys(LOT_STATUS) : ['reservado']) as LotStatus[]).map((k) => (
                <Legend key={k} color={STATUS_FILL[k]}>{LOT_STATUS[k].label} · {inv.counts[k]}</Legend>
              ))
            ) : (
              <Legend color="#3a4247">Lote</Legend>
            )}
            <Legend color="#7FA892">Selecionado</Legend>
            <span className="hidden sm:inline">Toque no lote; some até {MAX_LOTS} vizinhos da mesma quadra.</span>
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-4 lg:col-span-4">
        <div className="rounded-[24px] border border-white/10 bg-white/[0.03] p-5">
          <span className="eyebrow text-white/60">Terreno escolhido</span>
          {config.lot ? (
            <>
              <p className="mt-3 text-xl font-semibold tracking-tight">{lotsLabel(config.lot.q, config.lot.ns)}</p>
              <StatusLine inventory={inventory} status={status} price={config.lot.price} />
              {RESERVATIONS_ENABLED && (
                <ReservePanel key={`${config.lot.dev}:${config.lot.q}:${config.lot.ns.join(',')}`} lot={config.lot} devName={dev.name} onReserved={reservations.refresh} />
              )}
              <dl className="mt-4 grid grid-cols-3 gap-3 border-t border-white/10 pt-4 text-sm">
                <Info label="Área" value={`${config.lot.area} m²`} />
                <Info label="Testada" value={`${config.lot.w.toLocaleString('pt-BR')} m`} />
                <Info label="Profund." value={`${config.lot.d.toLocaleString('pt-BR')} m`} />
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
              {cap && (
                <p className="mt-4 border-t border-white/10 pt-4 text-xs text-white/65">
                  Potencial Modular Swiss:{' '}
                  <span className="font-medium text-white">
                    {cap.suites ? `até ${cap.suites} ${cap.suites > 1 ? 'suítes' : 'suíte'}${cap.garage ? ` com ${cap.garage} ${cap.garage > 1 ? 'vagas cobertas' : 'vaga coberta'}` : ', sem garagem coberta'}` : 'lote pequeno para o programa mínimo'}
                  </span>
                  . O estudo de viabilidade abaixo compara os melhores projetos para este terreno.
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
          {map?.meta.note ?? 'Planta reconstruída da planta do loteamento.'} <InventoryNote inventory={inventory} />
        </p>
      </div>
    </div>
  )
}

/* ---------------- mapa SVG ---------------- */

/** exemplo de busca com a primeira quadra da planta ("Quadra A, lote 05" ou "Quadra 1, lote 05") */
const searchExample = (map: LotMap) => `Quadra ${map.quadras[0]?.q ?? '1'}, lote 05`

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
  name, map, view, setView, selected, onPick, fills, caps, inv,
}: {
  name: string
  map: LotMap
  view: View
  setView: React.Dispatch<React.SetStateAction<View | null>>
  selected: Lot[]
  onPick: (l: Lot) => void
  fills: Map<string, string> | null
  caps: Map<string, Capacity> | null
  inv: Inventory | null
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
      aria-label={`Planta do loteamento ${name} com lotes selecionáveis`}
    >
      <defs>
        <pattern id="lot-vendido" patternUnits="userSpaceOnUse" width="1.6" height="1.6" patternTransform="rotate(45)">
          <rect width="1.6" height="1.6" fill="#24282b" />
          <line x1="0" y1="0" x2="0" y2="1.6" stroke="#8a9095" strokeWidth="0.45" />
        </pattern>
        <pattern id="lot-reservado" patternUnits="userSpaceOnUse" width="2" height="2">
          <rect width="2" height="2" fill="#4a3f26" />
          <circle cx="1" cy="1" r="0.45" fill="#e0b35c" />
        </pattern>
        <pattern id="lot-bloqueado" patternUnits="userSpaceOnUse" width="2" height="2">
          <rect width="2" height="2" fill="#26292b" />
          <path d="M0 0L2 2M2 0L0 2" stroke="#5b6165" strokeWidth="0.3" />
        </pattern>
      </defs>
      <BaseLayer lots={map.lots} fills={fills} />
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
            {scale > 6 && caps?.get(l.id) ? ` · ${caps.get(l.id)!.suites}S` : ''}
            {scale > 6 && inv?.entries.get(l.id) ? ` · ${STATUS_ABBR[inv.entries.get(l.id)!.status]}` : ''}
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

const STATUS_ABBR: Record<LotStatus, string> = { disponivel: 'DISP', reservado: 'RES', vendido: 'VEND', bloqueado: 'INDISP' }

/** Camada estática com os ~3.600 lotes (só re-renderiza quando muda a camada de dados, não ao navegar). */
const BaseLayer = memo(function BaseLayer({ lots, fills }: { lots: Lot[]; fills: Map<string, string> | null }) {
  return (
    <g className="[&>path:hover]:opacity-75" stroke="#ffffff30" strokeWidth={0.7} vectorEffect="non-scaling-stroke">
      {lots.map((l) => (
        <path key={l.id} d={l.path} data-lot={l.id} fill={fills?.get(l.id) ?? (l.traced ? '#3a4247' : '#343b40')} vectorEffect="non-scaling-stroke" style={{ cursor: 'pointer' }} />
      ))}
    </g>
  )
})

/**
 * Potencial construtivo de todos os lotes, calculado em fatias para não travar a interface
 * (≈ 3.600 lotes; memoizado por dimensões em `capacity`).
 */
function useCapacities(map: LotMap | null, on: boolean) {
  const [done, setDone] = useState<{ map: LotMap; caps: Map<string, Capacity> } | null>(null)
  const caps = map && done?.map === map ? done.caps : null
  useEffect(() => {
    if (!map || !on || caps) return
    let alive = true
    let i = 0
    const out = new Map<string, Capacity>()
    const step = () => {
      if (!alive) return
      const end = Math.min(map.lots.length, i + 300)
      for (; i < end; i++) out.set(map.lots[i].id, capacity(map.lots[i]))
      if (i < map.lots.length) setTimeout(step, 0)
      else setDone({ map, caps: out })
    }
    step()
    return () => {
      alive = false
    }
  }, [map, on, caps])
  return caps
}

function StatusLine({ inventory, status, price }: { inventory: InventoryState; status?: LotStatus; price?: number }) {
  if (inventory.state === 'off' && !status) return null
  if (inventory.state === 'loading' && !status) return <p className="mt-2 text-xs text-white/55">Consultando a situação comercial…</p>
  if (!status) return <p className="mt-2 text-xs text-white/55">Situação comercial: não consta na planilha. Confirme com a equipe de vendas.</p>
  return (
    <div className="mt-2">
      <p className="flex flex-wrap items-center gap-2 text-sm">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-2.5 py-0.5 text-xs font-medium">
          <svg width="10" height="10" aria-hidden><rect width="10" height="10" rx="2" fill={STATUS_SWATCH[status]} /></svg>
          {LOT_STATUS[status].label}
        </span>
        {status === 'disponivel' && price ? <span className="text-white/80">Terreno {brl(price)} <span className="text-white/55">(tabela)</span></span> : null}
      </p>
      <p className="mt-1.5 text-xs text-white/60">{LOT_STATUS[status].hint}</p>
    </div>
  )
}

const STATUS_SWATCH: Record<LotStatus, string> = { disponivel: '#2f6b55', reservado: '#e0b35c', vendido: '#8a9095', bloqueado: '#5b6165' }

function InventoryNote({ inventory }: { inventory: InventoryState }) {
  if (inventory.state === 'ready')
    return <>Situação comercial lida da planilha do comercial{inventory.data.updatedAt ? `, atualizada em ${inventory.data.updatedAt}` : ''}; a reserva é sempre confirmada pela equipe de vendas.</>
  if (inventory.state === 'error') return <>Situação comercial indisponível no momento ({inventory.message}); confirme com a equipe de vendas.</>
  return <>Disponibilidade comercial de cada lote deve ser confirmada com a equipe de vendas.</>
}

function MapBtn({ children, onClick, label }: { children: React.ReactNode; onClick: () => void; label: string }) {
  return (
    <button type="button" aria-label={label} onClick={onClick} className="grid h-11 w-11 place-items-center text-white/75 hover:bg-white/10">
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
      <dt className="eyebrow !text-xs text-white/55">{label}</dt>
      <dd className="mt-1 font-semibold">{value}</dd>
    </div>
  )
}
