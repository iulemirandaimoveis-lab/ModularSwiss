import { useRef, useState, type ReactNode } from 'react'
import { motion } from 'motion/react'
import { clamp } from './hooks'


/** Superfície base do portal. Hierarquia por luminância, não por sombra. */
export function Panel({
  children, className = '', title, aside, pad = true,
}: { children: ReactNode; className?: string; title?: ReactNode; aside?: ReactNode; pad?: boolean }) {
  return (
    <section className={`relative flex min-w-0 flex-col rounded-[14px] border border-rule bg-deck ${className}`}>
      {title && (
        <header className="flex items-center justify-between gap-4 border-b border-rule px-5 py-3.5">
          <h2 className="text-[13px] font-medium text-white/85">{title}</h2>
          {aside && <div className="text-[12px] text-white/45">{aside}</div>}
        </header>
      )}
      <div className={`flex-1 ${pad ? 'p-5' : ''}`}>{children}</div>
    </section>
  )
}

export function LiveDot({ className = 'text-signal' }: { className?: string }) {
  return <span className={`live-dot inline-block h-1.5 w-1.5 rounded-full bg-current ${className}`} aria-hidden />
}

/** Anel de progresso com o número no centro */
export function Ring({ value, size = 148, stroke = 8, planned }: { value: number; size?: number; stroke?: number; planned?: number }) {
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" aria-hidden>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#26302F" strokeWidth={stroke} />
      {planned !== undefined && (
        <circle
          cx={size / 2} cy={size / 2} r={r + stroke} fill="none" stroke="#4B5356" strokeWidth={1.5}
          strokeDasharray={`${planned * 2 * Math.PI * (r + stroke)} 999`}
        />
      )}
      <motion.circle
        cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#9FD3B4" strokeWidth={stroke} strokeLinecap="round"
        strokeDasharray={c}
        initial={{ strokeDashoffset: c }}
        animate={{ strokeDashoffset: c * (1 - value) }}
        transition={{ duration: 1.6, ease: [0.22, 1, 0.36, 1], delay: 0.3 }}
      />
    </svg>
  )
}

export function Sparkline({
  data, min, max, color = '#9FD3B4', height = 44, band,
}: { data: number[]; min: number; max: number; color?: string; height?: number; band?: [number, number] }) {
  const w = 240
  const y = (v: number) => height - ((v - min) / (max - min)) * height
  const pts = data.map((v, i) => `${(i / (data.length - 1)) * w},${y(v).toFixed(1)}`).join(' ')
  const last = data[data.length - 1]
  return (
    <svg viewBox={`0 0 ${w} ${height}`} preserveAspectRatio="none" className="block w-full" style={{ height }} aria-hidden>
      {band && (
        <rect x={0} width={w} y={y(Math.min(band[1], max))} height={Math.max(0, y(Math.max(band[0], min)) - y(Math.min(band[1], max)))} fill={color} opacity={0.06} />
      )}
      <polyline points={`0,${height} ${pts} ${w},${height}`} fill={color} opacity={0.08} />
      <polyline points={pts} fill="none" stroke={color} strokeWidth={1.5} vectorEffect="non-scaling-stroke" />
      <circle cx={w} cy={y(last)} r={3} fill={color} />
    </svg>
  )
}

/** Imagem com comparação antes/depois controlada por arraste ou teclado */
export function Compare({ before, after, labels }: { before: string; after: string; labels: [string, string] }) {
  const [pos, setPos] = useState(52)
  const ref = useRef<HTMLDivElement>(null)
  const set = (clientX: number) => {
    const r = ref.current?.getBoundingClientRect()
    if (r) setPos(clamp(((clientX - r.left) / r.width) * 100, 0, 100))
  }
  return (
    <div
      ref={ref}
      className="relative aspect-[16/9] select-none overflow-hidden rounded-[10px] bg-void"
      onPointerDown={(e) => { (e.target as HTMLElement).setPointerCapture?.(e.pointerId); set(e.clientX) }}
      onPointerMove={(e) => e.buttons === 1 && set(e.clientX)}
    >
      <img src={after} alt="" className="absolute inset-0 h-full w-full object-cover" draggable={false} />
      <div className="absolute inset-0 overflow-hidden" style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}>
        <img src={before} alt="" className="absolute inset-0 h-full w-full object-cover" draggable={false} />
      </div>
      <div className="absolute inset-y-0 w-px bg-white" style={{ left: `${pos}%` }}>
        <span className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/70 bg-void/80 px-2 py-1 text-[11px] text-white backdrop-blur">⟷</span>
      </div>
      <span className="absolute left-3 top-3 rounded-md bg-void/70 px-2 py-1 text-[11px] text-white/85 backdrop-blur">{labels[0]}</span>
      <span className="absolute right-3 top-3 rounded-md bg-void/70 px-2 py-1 text-[11px] text-white/85 backdrop-blur">{labels[1]}</span>
      <input
        type="range" min={0} max={100} value={pos} onChange={(e) => setPos(+e.target.value)}
        aria-label="Comparar projeto e obra" className="absolute inset-x-0 bottom-0 h-6 opacity-0"
      />
    </div>
  )
}
