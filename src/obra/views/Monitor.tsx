import { useState } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { CloudSun, Truck, Wind } from 'lucide-react'
import { MODULES, PROJECT, ROUTE, SENSORS, STATUS_META, TODAY_DAY, WEATHER, moduleStatus, type Sensor } from '../data'
import { LiveDot, Panel, Sparkline } from '../ui'
import { useClock, useLiveSeries } from '../hooks'

/** Detecções da visão computacional sobre o quadro da câmera (coordenadas em % da imagem) */
const DETECTIONS = [
  { x: 17.5, y: 70, w: 8.5, h: 15, label: 'Pessoa · EPI completo', conf: 0.97 },
  { x: 39, y: 51, w: 4.5, h: 13, label: 'Pessoa · EPI completo', conf: 0.94 },
  { x: 47.5, y: 44, w: 14, h: 13, label: 'Caminhão munck · ativo', conf: 0.99 },
  { x: 76.5, y: 38, w: 3.5, h: 9, label: 'Pessoa em altura · cinto ok', conf: 0.91 },
  { x: 61, y: 31, w: 32, h: 33, label: 'Módulo M07 · posicionado', conf: 0.96 },
]

const CAMERAS = ['Câmera 02 · guindaste', 'Câmera 01 · acesso', 'Câmera 03 · fundos', 'Drone · 40 m']

export default function Monitor() {
  const [cam, setCam] = useState(0)
  const clock = useClock()
  return (
    <div className="grid gap-4 xl:grid-cols-12">
      <Panel pad={false} className="overflow-hidden xl:col-span-8">
        <div className="relative h-full">
          <img src={PROJECT.site} alt="Transmissão da câmera do canteiro com detecções de segurança" className="aspect-[3/2] h-full w-full object-cover" />
          <div className="pointer-events-none absolute inset-0 overflow-hidden">
            <div className="absolute inset-x-0 h-1/4 bg-gradient-to-b from-transparent via-signal/[0.07] to-transparent cam-scan" />
          </div>
          {DETECTIONS.map((d, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, scale: 1.08 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.4 + i * 0.15, duration: 0.4 }}
              className="pointer-events-none absolute border border-signal/80"
              style={{ left: `${d.x}%`, top: `${d.y}%`, width: `${d.w}%`, height: `${d.h}%` }}
            >
              <span className="absolute -top-[18px] left-[-1px] whitespace-nowrap bg-signal px-1.5 text-[10px] font-medium leading-[17px] text-void">
                {d.label} <span className="tabular opacity-60">{Math.round(d.conf * 100)}%</span>
              </span>
            </motion.div>
          ))}
          <div className="absolute left-4 top-4 flex items-center gap-2">
            <span className="flex items-center gap-2 rounded-md bg-swiss px-2 py-0.5 text-[11px] font-medium text-white"><LiveDot className="text-white" /> Ao vivo</span>
            <span className="tabular rounded-md bg-void/70 px-2 py-0.5 text-[11px] text-white/80 backdrop-blur">{clock}</span>
          </div>
          <div className="absolute inset-x-0 bottom-0 flex flex-wrap items-end justify-between gap-3 bg-gradient-to-t from-void/95 to-transparent p-4 pt-16">
            <dl className="flex gap-6 text-[12px]">
              {[['7', 'pessoas no canteiro'], ['100%', 'uso de EPI'], ['0', 'ocorrências hoje']].map(([v, l]) => (
                <div key={l}>
                  <dd className="tabular text-[20px] text-white">{v}</dd>
                  <dt className="text-white/50">{l}</dt>
                </div>
              ))}
            </dl>
            <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Câmeras">
              {CAMERAS.map((c, i) => (
                <button
                  key={c} role="tab" aria-selected={cam === i} onClick={() => setCam(i)}
                  className={`rounded-full px-3 py-1 text-[12px] transition ${cam === i ? 'bg-white text-void' : 'bg-white/10 text-white/70 hover:bg-white/20'}`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>
        </div>
      </Panel>

      <div className="grid min-w-0 gap-4 xl:col-span-4">
        <Panel title="Clima no canteiro" aside="Garanhuns · 842 m">
          <div className="flex items-center gap-4">
            <CloudSun size={36} className="text-ochre" strokeWidth={1.4} />
            <div>
              <p className="tabular text-[34px] font-light leading-none text-white">{WEATHER.now.temp}°</p>
              <p className="text-[13px] text-white/55">{WEATHER.now.label}</p>
            </div>
            <p className="ml-auto flex items-center gap-1.5 text-[13px] text-white/55"><Wind size={14} /> {WEATHER.now.wind} km/h</p>
          </div>
          <ul className="mt-4 grid grid-cols-4 gap-2 text-center">
            {WEATHER.next.map((w) => (
              <li key={w.day} className={`rounded-[10px] px-1 py-2.5 ${w.ok ? 'bg-deck-2' : 'bg-ochre/10 ring-1 ring-ochre/30'}`}>
                <p className="text-[12px] text-white/50">{w.day}</p>
                <p className="tabular mt-1 text-[14px] text-white">{w.hi}°<span className="text-white/35"> {w.lo}°</span></p>
                <p className={`tabular mt-0.5 text-[11px] ${w.ok ? 'text-white/40' : 'text-ochre'}`}>{w.rain}% chuva</p>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-[12px] leading-snug text-white/45">
            Domingo tem 70% de chance de chuva. Nenhum içamento está programado para esse dia.
          </p>
        </Panel>

        <Logistics />
      </div>

      <div className="grid min-w-0 gap-4 sm:grid-cols-2 xl:col-span-12 xl:grid-cols-3">
        {SENSORS.map((s) => <SensorTile key={s.id} s={s} />)}
      </div>

      <Panel title="Rastreamento dos módulos" aside="Etiquetas RFID lidas na fábrica, no caminhão e no canteiro" pad={false} className="xl:col-span-12">
        <div className="overflow-x-auto portal-scroll">
          <table className="w-full min-w-[640px] text-left text-[13px]">
            <thead className="text-[12px] text-white/40">
              <tr className="border-b border-rule">
                {['Módulo', 'Etiqueta', 'Situação', 'Última leitura', 'Local'].map((h) => <th key={h} className="px-5 py-3 font-normal">{h}</th>)}
              </tr>
            </thead>
            <tbody>
              {MODULES.map((m) => {
                const s = moduleStatus(m, TODAY_DAY)
                const meta = STATUS_META[s]
                const where = s === 'installed' ? 'Lote 14 · fixado' : s === 'transit' ? `BR-232 · km 140` : s === 'factory' ? 'Fábrica · linha 2' : 'Fila de produção'
                return (
                  <tr key={m.id} className="border-b border-rule/60 last:border-0">
                    <td className="px-5 py-3 text-white"><span className="tabular text-white/40">{m.id}</span> {m.name}</td>
                    <td className="tabular px-5 py-3 text-white/50">{m.tag}</td>
                    <td className="px-5 py-3"><span className="inline-flex items-center gap-2" style={{ color: meta.color }}><span className="h-2 w-2 rounded-[2px]" style={{ background: meta.color }} />{meta.label}</span></td>
                    <td className="tabular px-5 py-3 text-white/50">{s === 'design' ? '—' : s === 'transit' ? 'há 2 min' : s === 'factory' ? 'há 14 min' : 'há 1 h'}</td>
                    <td className="px-5 py-3 text-white/70">{where}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  )
}

function SensorTile({ s }: { s: Sensor }) {
  const data = useLiveSeries(s.base, s.noise, s.min, s.max)
  const v = data[data.length - 1]
  const ok = v >= s.ok[0] && v <= s.ok[1]
  const lo = Math.min(...data), hi = Math.max(...data)
  const pad = (hi - lo) * 0.6 + s.noise
  return (
    <Panel>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[13px] text-white/80">{s.name}</p>
          <p className="text-[12px] text-white/35">{s.where}</p>
        </div>
        <span className={`flex items-center gap-1.5 text-[11px] ${ok ? 'text-signal' : 'text-swiss'}`}>
          <LiveDot className={ok ? 'text-signal' : 'text-swiss'} /> {ok ? 'Normal' : 'Atenção'}
        </span>
      </div>
      <p className="tabular mt-3 text-[28px] font-light leading-none text-white">
        {v.toLocaleString('pt-BR', { minimumFractionDigits: s.decimals, maximumFractionDigits: s.decimals })}
        <span className="ml-1 text-[14px] text-white/40">{s.unit}</span>
      </p>
      <div className="mt-3">
        <Sparkline data={data} min={lo - pad} max={hi + pad} band={s.ok} />
      </div>
      <p className="mt-2 text-[11px] text-white/35">Faixa normal: {s.ok[0]} a {s.ok[1]} {s.unit} · última hora</p>
    </Panel>
  )
}

function Logistics() {
  const reduce = useReducedMotion()
  const r = ROUTE.shipment
  return (
    <Panel title={<span className="flex items-center gap-2"><Truck size={14} className="text-sky" /> Módulo a caminho</span>} aside={`chega às ${r.eta}`}>
      <svg viewBox="0 0 660 250" className="w-full" aria-label={`Rota de ${ROUTE.km} km da fábrica ao canteiro, ${Math.round(r.progress * 100)}% percorrida`}>
        <path d={ROUTE.path} fill="none" stroke="#26302F" strokeWidth={6} strokeLinecap="round" />
        <motion.path
          d={ROUTE.path} fill="none" stroke="#7DB7E8" strokeWidth={2.5} strokeLinecap="round"
          initial={{ pathLength: 0 }} animate={{ pathLength: r.progress }} transition={{ duration: reduce ? 0 : 2, ease: 'easeOut' }}
        />
        <circle r={9} fill="#7DB7E8" opacity={0.25}>
          <animateMotion dur="2s" fill="freeze" keyPoints={`0;${r.progress}`} keyTimes="0;1" calcMode="spline" keySplines="0.2 0.8 0.3 1" path={ROUTE.path} />
        </circle>
        <circle r={5} fill="#7DB7E8">
          <animateMotion dur="2s" fill="freeze" keyPoints={`0;${r.progress}`} keyTimes="0;1" calcMode="spline" keySplines="0.2 0.8 0.3 1" path={ROUTE.path} />
        </circle>
        <circle cx={70} cy={210} r={6} fill="#E0B66A" />
        <circle cx={600} cy={52} r={6} fill="#9FD3B4" />
        <text x={70} y={240} fill="#ffffff" fillOpacity={0.55} fontSize={16} textAnchor="middle">Fábrica</text>
        <text x={600} y={30} fill="#ffffff" fillOpacity={0.55} fontSize={16} textAnchor="middle">Canteiro</text>
      </svg>
      <dl className="mt-2 grid grid-cols-3 gap-2 text-[12px]">
        {[[r.module, 'carga'], [`${r.speed} km/h`, 'velocidade'], [`${Math.round(ROUTE.km * (1 - r.progress))} km`, 'restantes']].map(([v, l]) => (
          <div key={l}>
            <dd className="tabular text-[13px] text-white">{v}</dd>
            <dt className="text-white/40">{l}</dt>
          </div>
        ))}
      </dl>
    </Panel>
  )
}
