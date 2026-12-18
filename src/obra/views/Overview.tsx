import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { Box, Pause, Play, Rotate3d, X } from 'lucide-react'
import {
  FEED, MODULES, PHASES, PROJECT, SCHEDULE, STATUS_META, SUSTAINABILITY, TODAY_DAY, TOTAL_DAYS,
  dateOf, fabProgress, fmtDate, moduleStatus, type ModuleStatus,
} from '../data'
import { LiveDot, Panel, Ring } from '../ui'
import { useClock } from '../hooks'
import { hasWebGL } from '../../lib/motion'
import type { Tab } from '../Portal'

const TwinScene = lazy(() => import('../TwinScene'))

const ORDER: ModuleStatus[] = ['installed', 'transit', 'factory', 'design']

export default function Overview({ go }: { go: (t: Tab) => void }) {
  const reduce = useReducedMotion() ?? false
  const [day, setDay] = useState(TODAY_DAY)
  const [selected, setSelected] = useState<string | null>(null)
  const [playing, setPlaying] = useState(false)
  const [webgl] = useState(() => hasWebGL())
  const raf = useRef(0)

  // reprodução: reconstrói a obra do dia 0 até hoje em ~6 s
  useEffect(() => {
    if (!playing) return
    let last = performance.now()
    const tick = (now: number) => {
      const dt = (now - last) / 1000
      last = now
      setDay((d) => {
        const n = d + dt * (TODAY_DAY / 6)
        if (n >= TODAY_DAY) {
          setPlaying(false)
          return TODAY_DAY
        }
        return n
      })
      raf.current = requestAnimationFrame(tick)
    }
    raf.current = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf.current)
  }, [playing])

  const d = Math.round(day)
  const counts = useMemo(() => {
    const c: Record<ModuleStatus, number> = { design: 0, factory: 0, transit: 0, installed: 0 }
    MODULES.forEach((m) => c[moduleStatus(m, d)]++)
    return c
  }, [d])
  const sel = MODULES.find((m) => m.id === selected)
  const future = d > TODAY_DAY

  return (
    <div className="grid gap-4 xl:grid-cols-12">
      {/* ---------- gêmeo digital ---------- */}
      <Panel pad={false} className="overflow-hidden xl:col-span-8">
        <div className="relative h-full min-h-[460px] md:min-h-[560px]">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_60%,#1B2726_0%,#0D1112_70%)]" />
          {webgl ? (
            <Suspense fallback={<TwinLoading />}>
              <div className="absolute inset-0">
                <TwinScene day={d} selected={selected} onSelect={setSelected} still={reduce} />
              </div>
            </Suspense>
          ) : (
            <img src={PROJECT.cover} alt="Perspectiva da Residência Dupla" className="absolute inset-0 h-full w-full object-cover opacity-60" />
          )}

          <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-4 p-5">
            <div>
              <p className="flex items-center gap-2 text-[12px] text-signal">
                <Rotate3d size={14} /> Gêmeo digital
              </p>
              <h1 className="mt-1.5 text-[26px] font-semibold leading-tight tracking-[-0.02em] text-white md:text-[32px]">
                Sua casa, módulo a módulo
              </h1>
              <p className="mt-1 max-w-sm text-[13px] text-white/50">
                Gire, toque num módulo para ver onde ele está, ou arraste a linha do tempo para rever a obra.
              </p>
            </div>
            <div className="hidden text-right md:block">
              <p className="tabular text-[40px] font-light leading-none text-white">
                {counts.installed}<span className="text-white/30">/{MODULES.length}</span>
              </p>
              <p className="mt-1 text-[12px] text-white/50">módulos montados</p>
            </div>
          </div>

          <AnimatePresence>
            {sel && (
              <motion.aside
                key={sel.id}
                initial={{ opacity: 0, x: -12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -12 }}
                transition={{ duration: 0.3 }}
                className="absolute bottom-24 left-5 w-[272px] rounded-[12px] border border-white/10 bg-void/85 p-4 backdrop-blur-md"
              >
                <ModuleCard id={sel.id} day={d} onClose={() => setSelected(null)} />
              </motion.aside>
            )}
          </AnimatePresence>

          {/* linha do tempo */}
          <div className="absolute inset-x-0 bottom-0 border-t border-white/[0.06] bg-void/70 px-5 pb-3 pt-2 backdrop-blur-md">
            <div className="flex items-center gap-4">
              <button
                onClick={() => { if (!playing && d >= TODAY_DAY) setDay(0); setPlaying((p) => !p) }}
                className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white text-void transition hover:bg-signal"
                aria-label={playing ? 'Pausar reconstrução' : 'Reproduzir a obra desde o início'}
              >
                {playing ? <Pause size={15} /> : <Play size={15} className="translate-x-px" />}
              </button>
              <div className="relative flex-1">
                <PhaseTicks />
                <div className="absolute top-[13px] h-[2px] w-full rounded bg-white/10" />
                <div className="absolute top-[13px] h-[2px] rounded bg-signal" style={{ width: `${(Math.min(d, TODAY_DAY) / TOTAL_DAYS) * 100}%` }} />
                <div className="absolute top-[6px] h-4 w-px bg-white/60" style={{ left: `${(TODAY_DAY / TOTAL_DAYS) * 100}%` }} />
                <input
                  type="range" min={0} max={TOTAL_DAYS} step={1} value={d}
                  onChange={(e) => { setPlaying(false); setDay(+e.target.value) }}
                  className="scrub relative w-full"
                  aria-label="Data exibida no gêmeo digital"
                  aria-valuetext={fmtDate(dateOf(d), { day: '2-digit', month: 'long', year: 'numeric' })}
                />
              </div>
              <div className="w-[104px] shrink-0 text-right">
                <p className="tabular whitespace-nowrap text-[13px] text-white">{fmtDate(dateOf(d))} {dateOf(d).getFullYear()}</p>
                <button onClick={() => setDay(TODAY_DAY)} className={`text-[11px] ${d === TODAY_DAY ? 'text-white/40' : future ? 'text-ochre' : 'text-signal underline-offset-2 hover:underline'}`}>
                  {d === TODAY_DAY ? 'Hoje' : future ? 'Projeção · voltar a hoje' : 'Voltar a hoje'}
                </button>
              </div>
            </div>
            <ul className="mt-1 flex flex-wrap gap-x-5 gap-y-1 pl-[52px] text-[12px] text-white/60">
              {ORDER.map((s) => (
                <li key={s} className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-[2px]" style={{ background: STATUS_META[s].color }} />
                  {STATUS_META[s].label}
                  <span className="tabular text-white">{counts[s]}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Panel>

      {/* ---------- coluna de status ---------- */}
      <div className="grid min-w-0 gap-4 xl:col-span-4">
        <Panel>
          <div className="flex items-center gap-5">
            <div className="relative shrink-0">
              <Ring value={SCHEDULE.physical} planned={SCHEDULE.planned} size={128} />
              <div className="absolute inset-0 grid place-items-center text-center">
                <div>
                  <p className="tabular text-[30px] font-light leading-none text-white">{Math.round(SCHEDULE.physical * 100)}%</p>
                  <p className="mt-1 text-[11px] text-white/45">executado</p>
                </div>
              </div>
            </div>
            <div className="min-w-0">
              <p className="text-[13px] text-white/50">Previsto para hoje: {Math.round(SCHEDULE.planned * 100)}%</p>
              <p className="mt-2 text-[22px] font-medium leading-tight text-signal">{SCHEDULE.daysAhead} dias adiantada</p>
              <p className="mt-2 text-[13px] leading-snug text-white/60">
                Entrega das chaves em <span className="text-white">15 de março de 2027</span>
              </p>
            </div>
          </div>
          <div className="mt-5 rounded-[10px] bg-deck-2 p-4">
            <p className="text-[12px] text-white/45">Próximo marco</p>
            <p className="mt-1 text-[15px] text-white">{SCHEDULE.nextMilestone.name}</p>
            <p className="mt-0.5 text-[13px] text-white/50">
              {fmtDate(dateOf(SCHEDULE.nextMilestone.day), { weekday: 'long', day: '2-digit', month: 'long' })} · você pode acompanhar ao vivo
            </p>
          </div>
        </Panel>

        <Panel title={<span className="flex items-center gap-2"><LiveDot /> Acontecendo agora</span>} aside={<Clock />}>
          <ul className="space-y-3.5">
            {FEED.map((f, i) => (
              <li key={i} className="flex gap-3 text-[13px] leading-snug">
                <span className="tabular w-11 shrink-0 text-white/35">{f.t}</span>
                <span className={f.tone === 'action' ? 'text-ochre' : 'text-white/75'}>
                  {f.text}
                  {f.tone === 'action' && (
                    <button onClick={() => go('docs')} className="ml-2 text-white underline underline-offset-2">Assinar</button>
                  )}
                </span>
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      {/* ---------- cronograma ---------- */}
      <Panel title="Cronograma" aside="Barra clara: realizado · linha: hoje" className="xl:col-span-8">
        <Gantt />
      </Panel>

      {/* ---------- câmera + sustentabilidade ---------- */}
      <div className="grid min-w-0 gap-4 xl:col-span-4">
        <button onClick={() => go('monitor')} className="group relative block overflow-hidden rounded-[14px] border border-rule text-left">
          <img src={PROJECT.site} alt="Imagem da câmera do canteiro" className="aspect-[16/10] w-full object-cover transition duration-700 group-hover:scale-[1.03]" />
          <div className="absolute inset-0 bg-gradient-to-t from-void via-transparent to-void/30" />
          <div className="pointer-events-none absolute inset-x-0 h-1/3 bg-gradient-to-b from-transparent via-signal/10 to-transparent cam-scan" />
          <span className="absolute left-3 top-3 flex items-center gap-2 rounded-md bg-swiss px-2 py-0.5 text-[11px] font-medium text-white">
            <LiveDot className="text-white" /> Ao vivo
          </span>
          <span className="absolute right-3 top-3 tabular text-[11px] text-white/70"><Clock /></span>
          <div className="absolute inset-x-0 bottom-0 p-4">
            <p className="text-[15px] text-white">Câmera 02 · vista do guindaste</p>
            <p className="text-[12px] text-white/55">Abrir monitoramento completo</p>
          </div>
        </button>
        <Panel title="Impacto da sua obra" aside="vs. alvenaria convencional">
          <dl className="grid grid-cols-3 gap-3 text-center">
            {[
              [`${SUSTAINABILITY.co2.toLocaleString('pt-BR')} t`, 'CO₂ evitado'],
              [`${SUSTAINABILITY.water}%`, 'menos água'],
              [`${SUSTAINABILITY.waste}%`, 'menos entulho'],
            ].map(([v, l]) => (
              <div key={l} className="rounded-[10px] bg-deck-2 px-2 py-3">
                <dt className="sr-only">{l}</dt>
                <dd className="tabular text-[18px] text-white">{v}</dd>
                <dd className="mt-0.5 text-[11px] text-white/45">{l}</dd>
              </div>
            ))}
          </dl>
        </Panel>
      </div>
    </div>
  )
}

function Clock() {
  return <span className="tabular">{useClock()}</span>
}

function TwinLoading() {
  return (
    <div className="absolute inset-0 grid place-items-center text-[13px] text-white/40">
      <span className="flex items-center gap-2"><Box size={14} className="animate-pulse" /> Carregando o modelo da sua casa</span>
    </div>
  )
}

function PhaseTicks() {
  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 h-full" aria-hidden>
      {MODULES.map((m) => (
        <span key={m.id} className="absolute top-[18px] h-1.5 w-px bg-white/25" style={{ left: `${(m.install / TOTAL_DAYS) * 100}%` }} />
      ))}
    </div>
  )
}

function ModuleCard({ id, day, onClose }: { id: string; day: number; onClose: () => void }) {
  const m = MODULES.find((x) => x.id === id)!
  const s = moduleStatus(m, day)
  const meta = STATUS_META[s]
  const rows: [string, number][] = [['Início na fábrica', m.fab], ['Saída da fábrica', m.ship], ['Montagem no lote', m.install]]
  return (
    <>
      <div className="flex items-start justify-between">
        <div>
          <p className="tabular text-[12px] text-white/40">{m.id} · {m.tag}</p>
          <p className="mt-0.5 text-[16px] font-medium text-white">{m.name}</p>
        </div>
        <button onClick={onClose} aria-label="Fechar detalhes do módulo" className="text-white/50 hover:text-white"><X size={16} /></button>
      </div>
      <p className="mt-3 flex items-center gap-2 text-[13px]" style={{ color: meta.color }}>
        <span className="h-2 w-2 rounded-[2px]" style={{ background: meta.color }} /> {meta.label}
      </p>
      <p className="mt-1 text-[12px] leading-snug text-white/55">{meta.hint}</p>
      {s === 'factory' && (
        <div className="mt-3">
          <div className="h-1 overflow-hidden rounded bg-white/10">
            <div className="h-full bg-ochre" style={{ width: `${fabProgress(m, day) * 100}%` }} />
          </div>
          <p className="tabular mt-1 text-[11px] text-white/45">{Math.round(fabProgress(m, day) * 100)}% fabricado</p>
        </div>
      )}
      <dl className="mt-3 space-y-1.5 border-t border-white/10 pt-3 text-[12px]">
        {rows.map(([l, v]) => (
          <div key={l} className="flex justify-between">
            <dt className="text-white/45">{l}</dt>
            <dd className={`tabular ${day >= v ? 'text-white' : 'text-white/40'}`}>{fmtDate(dateOf(v))}</dd>
          </div>
        ))}
      </dl>
    </>
  )
}

function Gantt() {
  const months = ['set', 'out', 'nov', 'dez', 'jan', 'fev', 'mar']
  return (
    <div className="overflow-x-auto portal-scroll">
      <div className="min-w-[620px]">
        <div className="relative ml-[200px] flex h-6 text-[11px] text-white/35">
          {months.map((m, i) => (
            <span key={m} className="absolute" style={{ left: `${(i * 30.5 / TOTAL_DAYS) * 100}%` }}>{m}</span>
          ))}
        </div>
        <div className="relative">
          <div className="absolute bottom-0 top-0 z-10 w-px bg-signal" style={{ left: `calc(200px + (100% - 200px) * ${TODAY_DAY / TOTAL_DAYS})` }}>
            <span className="absolute -top-1 -translate-x-1/2 rounded bg-signal px-1.5 text-[10px] font-medium text-void">hoje</span>
          </div>
          {PHASES.map((p) => {
            const left = (p.start / TOTAL_DAYS) * 100
            const width = ((p.end - p.start) / TOTAL_DAYS) * 100
            return (
              <div key={p.id} className="flex items-center border-t border-rule py-2.5">
                <div className="w-[200px] shrink-0 pr-4">
                  <p className="truncate text-[13px] text-white/85">{p.name}</p>
                  <p className="text-[11px] text-white/35">{p.where} · {Math.round(p.done * 100)}%</p>
                </div>
                <div className="relative h-3 flex-1">
                  <div className="absolute h-full rounded-[3px] bg-white/[0.07]" style={{ left: `${left}%`, width: `${width}%` }}>
                    <motion.div
                      className={`h-full rounded-[3px] ${p.done === 1 ? 'bg-white/35' : 'bg-signal'}`}
                      initial={{ width: 0 }}
                      animate={{ width: `${p.done * 100}%` }}
                      transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }}
                    />
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
