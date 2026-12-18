import { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Download, FileText, Fingerprint, Search, ShieldCheck, X } from 'lucide-react'
import { CLIENT, DOCS, type Doc, type DocStatus } from '../data'
import { Panel } from '../ui'

const STATUS: Record<DocStatus, string> = {
  assinado: 'text-signal',
  vigente: 'text-white/60',
  pendente: 'text-amber',
  'em análise': 'text-sky',
}

const GROUPS = ['Todos', 'Contrato', 'Projetos', 'Licenças', 'Técnico', 'Financeiro', 'Garantia'] as const

export default function Docs() {
  const [docs, setDocs] = useState(DOCS)
  const [group, setGroup] = useState<(typeof GROUPS)[number]>('Todos')
  const [q, setQ] = useState('')
  const [open, setOpen] = useState<Doc | null>(null)

  const list = useMemo(
    () => docs.filter((d) => (group === 'Todos' || d.group === group) && d.name.toLowerCase().includes(q.toLowerCase())),
    [docs, group, q],
  )
  const pending = docs.filter((d) => d.status === 'pendente' && d.signers?.length)

  const sign = (id: string) => {
    setDocs((ds) => ds.map((d) => (d.id === id ? { ...d, status: 'assinado', signers: [...(d.signers ?? []), CLIENT.name] } : d)))
    setOpen((o) => (o && o.id === id ? { ...o, status: 'assinado', signers: [...(o.signers ?? []), CLIENT.name] } : o))
  }

  return (
    <div className="grid gap-4 xl:grid-cols-12">
      <div className="min-w-0 xl:col-span-12">
        {pending.length > 0 ? (
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-[14px] border border-amber/30 bg-amber/[0.06] px-5 py-4">
            <div>
              <p className="text-[15px] text-white">{pending.length === 1 ? '1 documento aguarda sua assinatura' : `${pending.length} documentos aguardam sua assinatura`}</p>
              <p className="text-[13px] text-white/55">{pending[0].name}</p>
            </div>
            <button onClick={() => setOpen(pending[0])} className="rounded-full bg-amber px-5 py-2.5 text-[14px] font-medium text-void transition hover:bg-white">Revisar e assinar</button>
          </div>
        ) : (
          <div className="flex items-center gap-3 rounded-[14px] border border-signal/30 bg-signal/[0.06] px-5 py-4 text-[15px] text-white">
            <ShieldCheck size={18} className="text-signal" /> Nenhuma assinatura pendente. Tudo em dia.
          </div>
        )}
      </div>

      <Panel pad={false} className="xl:col-span-12">
        <div className="flex flex-wrap items-center gap-3 border-b border-rule px-5 py-3">
          <div className="flex flex-wrap gap-1.5">
            {GROUPS.map((g) => (
              <button
                key={g} onClick={() => setGroup(g)} aria-pressed={group === g}
                className={`rounded-full px-3 py-1 text-[12px] transition ${group === g ? 'bg-white text-void' : 'text-white/60 hover:bg-white/10'}`}
              >
                {g}
              </button>
            ))}
          </div>
          <label className="ml-auto flex items-center gap-2 rounded-full border border-rule px-3 py-1.5 text-white/50 focus-within:border-white/40">
            <Search size={14} />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar documento" className="w-44 bg-transparent text-[13px] text-white outline-none placeholder:text-white/35" />
          </label>
        </div>
        {list.length === 0 ? (
          <p className="px-5 py-10 text-center text-[14px] text-white/50">Nenhum documento com esse nome. Tente outra palavra ou escolha “Todos”.</p>
        ) : (
          <ul>
            {list.map((d) => (
              <li key={d.id}>
                <button onClick={() => setOpen(d)} className="grid w-full grid-cols-[auto_1fr_auto] items-center gap-4 border-b border-rule/60 px-5 py-3.5 text-left transition last:border-0 hover:bg-white/[0.03] md:grid-cols-[auto_1fr_120px_110px_90px]">
                  <FileText size={18} className="text-white/35" strokeWidth={1.5} />
                  <span className="min-w-0">
                    <span className="block truncate text-[14px] text-white">{d.name}</span>
                    <span className="block text-[12px] text-white/40">{d.group} · {d.version} · {d.size}</span>
                  </span>
                  <span className={`text-[12px] first-letter:uppercase ${STATUS[d.status]}`}>{d.status}</span>
                  <span className="hidden text-[12px] text-white/45 md:block">{d.date}</span>
                  <span className="tabular hidden truncate text-[11px] text-white/30 md:block">{d.hash.slice(0, 9)}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <AnimatePresence>
        {open && <DocDrawer doc={open} onClose={() => setOpen(null)} onSign={sign} />}
      </AnimatePresence>
    </div>
  )
}

function DocDrawer({ doc, onClose, onSign }: { doc: Doc; onClose: () => void; onSign: (id: string) => void }) {
  const [step, setStep] = useState<'idle' | 'verifying' | 'done'>('idle')
  const canSign = doc.status === 'pendente' && !!doc.signers?.length

  const start = () => {
    setStep('verifying')
    setTimeout(() => {
      onSign(doc.id)
      setStep('done')
    }, 1600)
  }

  return (
    <motion.div className="fixed inset-0 z-[70] flex justify-end" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <button className="absolute inset-0 bg-void/70 backdrop-blur-sm" onClick={onClose} aria-label="Fechar documento" />
      <motion.aside
        role="dialog" aria-modal="true" aria-label={doc.name}
        initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }} transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="portal-scroll relative flex h-full w-full max-w-[520px] flex-col overflow-y-auto border-l border-rule bg-deck"
      >
        <header className="flex items-start justify-between gap-4 border-b border-rule p-5">
          <div>
            <p className="text-[12px] text-white/40">{doc.group} · {doc.version}</p>
            <h2 className="mt-1 text-[18px] font-medium leading-snug text-white">{doc.name}</h2>
          </div>
          <button onClick={onClose} className="text-white/50 hover:text-white" aria-label="Fechar"><X size={18} /></button>
        </header>

        {/* pré-visualização esquemática da primeira página */}
        <div className="m-5 rounded-[10px] bg-paper p-6 text-ink">
          <div className="flex items-center justify-between text-[10px] text-ink/50">
            <span>MODULAR SWISS</span><span>{doc.date}</span>
          </div>
          <p className="mt-6 text-[15px] font-semibold leading-snug">{doc.name}</p>
          <div className="mt-4 space-y-2">
            {[92, 100, 86, 97, 74, 100, 64].map((w, i) => <div key={i} className="h-1.5 rounded bg-ink/10" style={{ width: `${w}%` }} />)}
          </div>
          <div className="mt-6 grid grid-cols-2 gap-6">
            {(doc.signers?.length ? doc.signers : ['Responsável técnico']).map((s) => (
              <div key={s} className="border-t border-ink/30 pt-1.5 text-[10px] text-ink/60">{s}</div>
            ))}
          </div>
        </div>

        <dl className="mx-5 space-y-2.5 rounded-[10px] bg-deck-2 p-4 text-[13px]">
          <div className="flex items-start gap-3">
            <Fingerprint size={16} className="mt-0.5 shrink-0 text-signal" />
            <div>
              <dt className="text-white/50">Selo de integridade (SHA-256)</dt>
              <dd className="tabular mt-0.5 text-white">{doc.hash}…</dd>
              <dd className="mt-1 text-[12px] text-white/40">Qualquer alteração no arquivo muda este código. Você pode conferi-lo a qualquer momento.</dd>
            </div>
          </div>
          {doc.signers && (
            <div className="border-t border-rule pt-2.5">
              <dt className="text-white/50">Assinaturas</dt>
              <dd className="mt-1 text-white/80">{doc.signers.join(' · ')}</dd>
            </div>
          )}
        </dl>

        <div className="mt-auto flex flex-col gap-2 p-5">
          {canSign && step === 'idle' && (
            <button onClick={start} className="rounded-full bg-amber py-3 text-[14px] font-medium text-void transition hover:bg-white">Assinar com gov.br</button>
          )}
          {step === 'verifying' && (
            <div className="flex items-center justify-center gap-3 rounded-full border border-rule py-3 text-[14px] text-white/70" role="status">
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/20 border-t-signal" /> Validando identidade e carimbando data
            </div>
          )}
          {step === 'done' && (
            <motion.p initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="flex items-center justify-center gap-2 rounded-full bg-signal/15 py-3 text-[14px] text-signal" role="status">
              <ShieldCheck size={16} /> Documento assinado. Cópia enviada para seu e-mail.
            </motion.p>
          )}
          <button className="flex items-center justify-center gap-2 rounded-full border border-rule py-3 text-[14px] text-white/75 transition hover:border-white/40 hover:text-white">
            <Download size={15} /> Baixar PDF
          </button>
          <p className="text-center text-[11px] text-white/30">Demonstração: assinatura e download simulados.</p>
        </div>
      </motion.aside>
    </motion.div>
  )
}
