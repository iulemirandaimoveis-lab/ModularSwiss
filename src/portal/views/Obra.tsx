import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { CalendarCheck, Check, CircleDashed, CloudRain, Flag, ShieldCheck, NotebookPen } from 'lucide-react'
import { DIARY, INSPECTION, PROJECT, dateOf, fmtDate, type DiaryEntry } from '../data'
import { Compare, Panel } from '../ui'

const KIND: Record<DiaryEntry['kind'], { icon: typeof Flag; label: string; color: string }> = {
  marco: { icon: Flag, label: 'Marco', color: 'text-signal' },
  vistoria: { icon: ShieldCheck, label: 'Vistoria', color: 'text-sky' },
  registro: { icon: NotebookPen, label: 'Registro', color: 'text-white/60' },
  clima: { icon: CloudRain, label: 'Clima', color: 'text-amber' },
}

const SLOTS = ['Sáb 20 · 09h', 'Sáb 20 · 14h', 'Ter 23 · 10h', 'Qui 08/01 · 09h']

export default function Obra() {
  const [slot, setSlot] = useState<string | null>(null)
  const [booked, setBooked] = useState(false)

  return (
    <div className="grid gap-4 xl:grid-cols-12">
      <Panel title="Projeto × obra" aside="Arraste para comparar" className="xl:col-span-8">
        <Compare before={PROJECT.cover} after={PROJECT.site} labels={['Projeto aprovado', 'Canteiro · hoje 07h']} />
        <p className="mt-3 text-[13px] text-white/50">
          A perspectiva do projeto é ilustrativa. A imagem do canteiro é atualizada pela câmera 02 a cada hora.
        </p>
      </Panel>

      <Panel title="Vistoria técnica · módulos do térreo" aside="14 dez" className="xl:col-span-4">
        <ul className="divide-y divide-rule">
          {INSPECTION.map((i) => (
            <li key={i.item} className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
              <span className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full ${i.ok ? 'bg-signal/15 text-signal' : 'bg-white/5 text-white/40'}`}>
                {i.ok ? <Check size={12} /> : <CircleDashed size={12} />}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[13px] text-white/85">{i.item}</p>
                <p className="text-[12px] text-white/40">{i.limit}</p>
              </div>
              <span className={`tabular text-[13px] ${i.ok ? 'text-white' : 'text-white/45'}`}>{i.result}</span>
            </li>
          ))}
        </ul>
        <a href="#/cliente/docs" className="mt-4 inline-block text-[13px] text-signal underline-offset-2 hover:underline">Abrir laudo completo</a>
      </Panel>

      <Panel title="Diário de obra" aside="Assinado digitalmente pelo engenheiro responsável" className="xl:col-span-8">
        <ol className="relative">
          <span className="absolute bottom-2 left-[7px] top-2 w-px bg-rule" aria-hidden />
          {DIARY.map((e) => {
            const k = KIND[e.kind]
            const Icon = k.icon
            return (
              <li key={e.day} className="relative grid gap-4 pb-7 pl-8 last:pb-0 md:grid-cols-[1fr_200px]">
                <span className={`absolute left-0 top-0.5 grid h-[15px] w-[15px] place-items-center rounded-full bg-deck ring-1 ring-rule ${k.color}`}>
                  <span className="h-1.5 w-1.5 rounded-full bg-current" />
                </span>
                <div>
                  <p className="flex items-center gap-2 text-[12px] text-white/40">
                    <span className="tabular">{fmtDate(dateOf(e.day), { day: '2-digit', month: 'short', year: 'numeric' })}</span>
                    <span className={`flex items-center gap-1 ${k.color}`}><Icon size={12} /> {k.label}</span>
                  </p>
                  <h3 className="mt-1 text-[16px] font-medium text-white">{e.title}</h3>
                  <p className="mt-1 max-w-prose text-[14px] leading-relaxed text-white/60">{e.body}</p>
                  <p className="mt-2 text-[12px] text-white/35">{e.author}</p>
                </div>
                {e.img && (
                  <img src={e.img} alt="" loading="lazy" className="aspect-[4/3] w-full rounded-[10px] object-cover opacity-90 md:w-[200px]" />
                )}
              </li>
            )
          })}
        </ol>
      </Panel>

      <Panel title="Visitar a obra" className="self-start xl:col-span-4">
        <AnimatePresence mode="wait">
          {booked ? (
            <motion.div key="ok" initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} className="text-center">
              <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-signal/15 text-signal"><CalendarCheck size={22} /></span>
              <p className="mt-3 text-[16px] text-white">Visita agendada</p>
              <p className="mt-1 text-[13px] text-white/55">{slot} com {PROJECT.engineer}. Leve calçado fechado; o capacete fica com a gente.</p>
              <button onClick={() => { setBooked(false); setSlot(null) }} className="mt-4 text-[13px] text-white/50 underline underline-offset-2 hover:text-white">Remarcar</button>
            </motion.div>
          ) : (
            <motion.div key="form" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <p className="text-[14px] leading-relaxed text-white/60">
                Caminhe pela sua casa com o engenheiro responsável. Os horários abaixo evitam içamentos em andamento.
              </p>
              <div className="mt-4 grid grid-cols-2 gap-2" role="radiogroup" aria-label="Horários disponíveis">
                {SLOTS.map((s) => (
                  <button
                    key={s} role="radio" aria-checked={slot === s} onClick={() => setSlot(s)}
                    className={`rounded-[10px] border px-3 py-2.5 text-[13px] transition ${slot === s ? 'border-signal bg-signal/10 text-white' : 'border-rule text-white/65 hover:border-white/30'}`}
                  >
                    {s}
                  </button>
                ))}
              </div>
              <button
                disabled={!slot} onClick={() => setBooked(true)}
                className="mt-4 w-full rounded-full bg-white py-3 text-[14px] font-medium text-void transition hover:bg-signal disabled:cursor-not-allowed disabled:opacity-30"
              >
                Agendar visita
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </Panel>
    </div>
  )
}
