import { useEffect, useRef, useState } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { ArrowUp, Sparkles } from 'lucide-react'
import { CLIENT, CONTRACT_VALUE, MODULES, PAYMENTS, PROJECT, ROUTE, SCHEDULE, TODAY_DAY, dateOf, fmtDate, moduleStatus } from '../data'
import { Panel } from '../ui'
import { brl } from '../../lib/site'

interface Msg { role: 'user' | 'ai'; text: string; sources?: string[] }

const SUGGESTIONS = [
  'A obra está no prazo?',
  'Onde está a minha suíte master?',
  'Quanto ainda falta pagar?',
  'Posso trocar o piso do living?',
]

/**
 * Respostas da demonstração, montadas a partir dos mesmos dados do portal.
 * Em produção: LLM com acesso somente-leitura ao cronograma, ao GED e ao diário (RAG), com citação das fontes.
 */
function answer(q: string): Msg {
  const t = q.toLowerCase()
  const installed = MODULES.filter((m) => moduleStatus(m, TODAY_DAY) === 'installed').length
  if (/prazo|atras|adiant|entrega|quando/.test(t)) {
    return {
      role: 'ai',
      text: `Sim. A obra está ${SCHEDULE.daysAhead} dias adiantada: ${Math.round(SCHEDULE.physical * 100)}% executado contra ${Math.round(SCHEDULE.planned * 100)}% previstos para hoje. ${installed} de ${MODULES.length} módulos já estão montados. A entrega das chaves segue para 15 de março de 2027. O único risco no radar é chuva no domingo, e não há içamento marcado para esse dia.`,
      sources: ['Cronograma R07', 'Diário de obra · 17 dez', 'Previsão do tempo'],
    }
  }
  if (/suíte|suite|master|m08|quarto/.test(t)) {
    const m = MODULES.find((x) => x.id === 'M08')!
    return {
      role: 'ai',
      text: `A suíte master (módulo M08) já saiu da fábrica e foi içada no dia ${fmtDate(dateOf(m.install), { day: '2-digit', month: 'long' })}. O sensor de inclinação marca 0,03°, bem abaixo do limite de 0,25°. A Suíte 2 está a caminho agora: ${ROUTE.shipment.module}, com chegada prevista às ${ROUTE.shipment.eta}.`,
      sources: ['Rastreamento RFID', 'Sensor de inclinação M08'],
    }
  }
  if (/pag|falta|valor|parcela|financ|dinheiro/.test(t)) {
    const paid = PAYMENTS.filter((p) => p.status === 'pago').reduce((s, p) => s + p.share, 0)
    const rel = PAYMENTS.find((p) => p.status === 'liberado')
    return {
      role: 'ai',
      text: `Do contrato de ${brl(CONTRACT_VALUE)}, você pagou ${Math.round(paid * 100)}% (${brl(CONTRACT_VALUE * paid)}). Falta ${brl(CONTRACT_VALUE * (1 - paid))}.${rel ? ` A próxima parcela, “${rel.name}”, de ${brl(CONTRACT_VALUE * rel.share)}, foi liberada porque a vistoria de estanqueidade foi aprovada, e vence em ${rel.date}.` : ''}`,
      sources: ['Contrato de empreitada', 'Medição 04'],
    }
  }
  if (/troc|mudar|alter|piso|acabamento|revest/.test(t)) {
    return {
      role: 'ai',
      text: `Ainda dá tempo. O piso do living entra na fase de acabamentos, que começa por volta de 8 de janeiro. Alterações pedidas até 28 de dezembro não mexem no prazo. Posso abrir uma solicitação para a ${PROJECT.architect} com três opções de porcelanato do mesmo padrão de custo?`,
      sources: ['Cronograma R07', 'Memorial de acabamentos'],
    }
  }
  return {
    role: 'ai',
    text: `Consigo responder sobre prazo, módulos, pagamentos, documentos e mudanças de projeto da sua ${PROJECT.name}. Se for algo que eu não saiba, encaminho para o ${PROJECT.engineer} e aviso você quando ele responder.`,
  }
}

export default function Copilot() {
  const reduce = useReducedMotion()
  const [msgs, setMsgs] = useState<Msg[]>([
    { role: 'ai', text: `Bom dia, ${CLIENT.first}. Hoje a equipe prepara o içamento das suítes 3 e 4, e um módulo está na estrada vindo para o seu lote. O que você quer saber?` },
  ])
  const [typing, setTyping] = useState<string | null>(null)
  const [input, setInput] = useState('')
  const end = useRef<HTMLDivElement>(null)

  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }) }, [msgs, typing])

  const ask = (q: string) => {
    if (!q.trim() || typing !== null) return
    setInput('')
    setMsgs((m) => [...m, { role: 'user', text: q }])
    const a = answer(q)
    if (reduce) {
      setMsgs((m) => [...m, a])
      return
    }
    // escreve a resposta progressivamente, como um modelo em streaming
    let i = 0
    setTyping('')
    const id = setInterval(() => {
      i += 3
      if (i >= a.text.length) {
        clearInterval(id)
        setTyping(null)
        setMsgs((m) => [...m, a])
      } else setTyping(a.text.slice(0, i))
    }, 16)
  }

  return (
    <div className="grid gap-4 xl:grid-cols-12">
      <Panel pad={false} className="min-h-[560px] xl:col-span-8">
        <div className="flex h-full flex-col">
        <div className="portal-scroll max-h-[60vh] flex-1 space-y-5 overflow-y-auto p-5" aria-live="polite">
          {msgs.map((m, i) => <Bubble key={i} m={m} />)}
          {typing !== null && <Bubble m={{ role: 'ai', text: typing || '…' }} />}
          <div ref={end} />
        </div>
        <div className="border-t border-rule p-4">
          <div className="mb-3 flex flex-wrap gap-2">
            {SUGGESTIONS.map((s) => (
              <button key={s} onClick={() => ask(s)} className="rounded-full border border-rule px-3 py-1.5 text-[12px] text-white/65 transition hover:border-signal/60 hover:text-white">{s}</button>
            ))}
          </div>
          <form onSubmit={(e) => { e.preventDefault(); ask(input) }} className="flex items-center gap-2 rounded-full border border-rule bg-void py-1.5 pl-5 pr-1.5 focus-within:border-white/40">
            <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Pergunte sobre sua obra" aria-label="Pergunta para o copiloto" className="flex-1 bg-transparent text-[14px] text-white outline-none placeholder:text-white/35" />
            <button type="submit" disabled={!input.trim() || typing !== null} aria-label="Enviar pergunta" className="grid h-9 w-9 place-items-center rounded-full bg-white text-void transition hover:bg-signal disabled:opacity-30"><ArrowUp size={16} /></button>
          </form>
        </div>
        </div>
      </Panel>

      <Panel title="O que o copiloto acessa" className="self-start xl:col-span-4">
        <ul className="space-y-3 text-[13px] leading-snug text-white/60">
          <li>Cronograma, diário de obra e vistorias da sua casa</li>
          <li>Rastreamento dos módulos e sensores do canteiro</li>
          <li>Seus documentos e pagamentos</li>
        </ul>
        <p className="mt-4 border-t border-rule pt-4 text-[12px] leading-relaxed text-white/40">
          Ele só lê. Não assina, não paga e não aprova mudanças por você: para isso, sempre pede sua confirmação. Toda resposta mostra de onde veio a informação.
        </p>
      </Panel>
    </div>
  )
}

function Bubble({ m }: { m: Msg }) {
  const ai = m.role === 'ai'
  return (
    <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className={`flex gap-3 ${ai ? '' : 'justify-end'}`}>
      {ai && <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-signal/15 text-signal"><Sparkles size={14} /></span>}
      <div className={`max-w-[78%] ${ai ? '' : 'rounded-[16px] rounded-br-[4px] bg-white px-4 py-2.5 text-void'}`}>
        <p className={`text-[14px] leading-relaxed ${ai ? 'text-white/85' : ''}`}>{m.text}</p>
        {m.sources && (
          <p className="mt-2 flex flex-wrap gap-1.5">
            {m.sources.map((s) => <span key={s} className="rounded-md bg-white/[0.06] px-2 py-0.5 text-[11px] text-white/45">{s}</span>)}
          </p>
        )}
      </div>
    </motion.div>
  )
}
