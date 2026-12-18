import { useEffect, useState, type ComponentType } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowLeft, Bell, Bot, Check, FileText, HardHat, LayoutDashboard, Radar, Wallet } from 'lucide-react'
import { CLIENT, DOCS, MODULES, PROJECT, SENSORS } from './data'
import { LiveDot } from './ui'
import { LogoMark, SwissCross } from '../components/Primitives'
import Overview from './views/Overview'
import Obra from './views/Obra'
import Monitor from './views/Monitor'
import Docs from './views/Docs'
import Finance from './views/Finance'
import Copilot from './views/Copilot'

export type Tab = 'geral' | 'obra' | 'monitor' | 'docs' | 'financeiro' | 'copiloto'

const TABS: { id: Tab; label: string; short: string; icon: ComponentType<{ size?: number; strokeWidth?: number }>; title: string; lead: string }[] = [
  { id: 'geral', label: 'Visão geral', short: 'Geral', icon: LayoutDashboard, title: 'Visão geral', lead: 'Como está sua casa hoje, em um olhar.' },
  { id: 'obra', label: 'Evolução da obra', short: 'Obra', icon: HardHat, title: 'Evolução da obra', lead: 'Diário, vistorias e o que mudou desde sua última visita.' },
  { id: 'monitor', label: 'Monitoramento', short: 'Ao vivo', icon: Radar, title: 'Monitoramento ao vivo', lead: 'Câmeras, sensores e módulos rastreados da fábrica ao lote.' },
  { id: 'docs', label: 'Documentos', short: 'Docs', icon: FileText, title: 'Documentos', lead: 'Contratos, projetos, licenças e laudos com selo de integridade.' },
  { id: 'financeiro', label: 'Financeiro', short: 'R$', icon: Wallet, title: 'Financeiro', lead: 'Cada pagamento é liberado por uma etapa construída e vistoriada.' },
  { id: 'copiloto', label: 'Copiloto', short: 'IA', icon: Bot, title: 'Copiloto da obra', lead: 'Pergunte qualquer coisa sobre sua casa.' },
]

const SESSION_KEY = 'ms-portal-demo'

function tabFromHash(): Tab {
  const t = window.location.hash.replace(/^#\/cliente\/?/, '') as Tab
  return TABS.some((x) => x.id === t) ? t : 'geral'
}

export default function Portal() {
  const [authed, setAuthed] = useState(() => sessionStorage.getItem(SESSION_KEY) === '1')
  const [tab, setTab] = useState<Tab>(tabFromHash)

  useEffect(() => {
    const on = () => setTab(tabFromHash())
    window.addEventListener('hashchange', on)
    document.title = 'Minha obra · Modular Swiss'
    return () => window.removeEventListener('hashchange', on)
  }, [])

  const go = (t: Tab) => {
    window.location.hash = `/cliente/${t}`
    window.scrollTo({ top: 0 })
  }

  if (!authed) {
    return <Login onEnter={() => { sessionStorage.setItem(SESSION_KEY, '1'); setAuthed(true) }} />
  }

  const current = TABS.find((t) => t.id === tab)!
  const pending = DOCS.filter((d) => d.status === 'pendente' && d.signers?.length).length

  return (
    <div className="min-h-[100svh] bg-void text-white">
      {/* trilho lateral (desktop) */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[232px] flex-col border-r border-rule bg-void lg:flex">
        <a href="#top" className="flex items-center gap-3 px-5 py-5" aria-label="Voltar ao site Modular Swiss">
          <LogoMark className="h-8 w-8 text-white" />
          <span className="leading-none">
            <span className="block text-[13px] font-semibold tracking-[0.16em]">MODULAR</span>
            <span className="mt-1 flex items-center gap-1.5 text-[9px] tracking-[0.4em] text-signal">SWISS<SwissCross className="h-2 w-2" /></span>
          </span>
        </a>
        <div className="mx-3 rounded-[12px] border border-rule bg-deck p-3">
          <img src={PROJECT.cover} alt="" className="aspect-[16/9] w-full rounded-[8px] object-cover" />
          <p className="mt-2.5 text-[13px] font-medium text-white">{PROJECT.name}</p>
          <p className="text-[12px] text-white/45">{PROJECT.lot}</p>
        </div>
        <nav className="mt-5 flex flex-col gap-0.5 px-3" aria-label="Portal do cliente">
          {TABS.map((t) => {
            const Icon = t.icon
            const active = t.id === tab
            return (
              <a
                key={t.id} href={`#/cliente/${t.id}`} aria-current={active ? 'page' : undefined}
                className={`relative flex items-center gap-3 rounded-[10px] px-3 py-2.5 text-[14px] transition ${active ? 'text-white' : 'text-white/55 hover:bg-white/[0.04] hover:text-white'}`}
              >
                {active && <motion.span layoutId="rail" className="absolute inset-0 rounded-[10px] bg-deck-2 ring-1 ring-rule" transition={{ type: 'spring', stiffness: 400, damping: 34 }} />}
                <Icon size={17} strokeWidth={1.6} />
                <span className="relative">{t.label}</span>
                {t.id === 'docs' && pending > 0 && <span className="relative ml-auto grid h-5 min-w-5 place-items-center rounded-full bg-amber px-1 text-[11px] font-medium text-void">{pending}</span>}
              </a>
            )
          })}
        </nav>
        <div className="mt-auto space-y-3 p-5 text-[12px] text-white/45">
          <p className="flex items-center gap-2"><LiveDot /> Canteiro conectado</p>
          <p>{PROJECT.engineer}<br />Responsável técnico</p>
          <a href="#top" className="flex items-center gap-1.5 text-white/60 hover:text-white"><ArrowLeft size={13} /> Voltar ao site</a>
        </div>
      </aside>

      <div className="lg:pl-[232px]">
        <header className="sticky top-0 z-30 border-b border-rule bg-void/85 backdrop-blur-xl">
          <div className="flex h-16 items-center gap-4 px-5 md:px-8">
            <a href="#top" className="lg:hidden" aria-label="Voltar ao site"><LogoMark className="h-7 w-7 text-white" /></a>
            <div className="min-w-0">
              <p className="truncate text-[12px] text-white/45">Contrato {CLIENT.contract} · {PROJECT.city}</p>
              <p className="truncate text-[15px] text-white">Olá, {CLIENT.first}</p>
            </div>
            <span className="ml-auto hidden items-center gap-2 rounded-full border border-amber/30 bg-amber/[0.07] px-3 py-1 text-[12px] text-amber md:flex">
              Demonstração com dados fictícios
            </span>
            <button onClick={() => go('docs')} className="relative grid h-9 w-9 place-items-center rounded-full border border-rule text-white/70 hover:text-white" aria-label={`Notificações: ${pending} pendência`}>
              <Bell size={16} />
              {pending > 0 && <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-amber" />}
            </button>
            <span className="grid h-9 w-9 place-items-center rounded-full bg-signal text-[13px] font-semibold text-void" aria-label={CLIENT.name}>{CLIENT.initials}</span>
          </div>
        </header>

        <main className="px-4 pb-28 pt-6 md:px-8 lg:pb-12">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-2">
            <div>
              <h1 className="text-[28px] font-semibold tracking-[-0.025em] text-white md:text-[34px]">{current.title}</h1>
              <p className="mt-1 text-[14px] text-white/50">{current.lead}</p>
            </div>
          </div>
          <AnimatePresence mode="wait">
            <motion.div key={tab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
              {tab === 'geral' && <Overview go={go} />}
              {tab === 'obra' && <Obra />}
              {tab === 'monitor' && <Monitor />}
              {tab === 'docs' && <Docs />}
              {tab === 'financeiro' && <Finance />}
              {tab === 'copiloto' && <Copilot />}
            </motion.div>
          </AnimatePresence>
          <p className="mt-10 text-center text-[11px] text-white/25">
            Ambiente de demonstração. Cliente, valores, leituras de sensores, documentos e códigos de integridade são fictícios.
          </p>
        </main>
      </div>

      {/* barra inferior (mobile) */}
      <nav className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-6 border-t border-rule bg-void/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden" aria-label="Portal do cliente">
        {TABS.map((t) => {
          const Icon = t.icon
          const active = t.id === tab
          return (
            <a key={t.id} href={`#/cliente/${t.id}`} aria-current={active ? 'page' : undefined} aria-label={t.label}
              className={`flex flex-col items-center gap-1 py-2.5 text-[10px] ${active ? 'text-signal' : 'text-white/50'}`}>
              <Icon size={19} strokeWidth={1.6} />
              {t.short}
            </a>
          )
        })}
      </nav>
    </div>
  )
}

/* ------------------------------------------------------------------ */

const BOOT = [
  `Gêmeo digital sincronizado · ${MODULES.length} módulos`,
  `${SENSORS.length} sensores do canteiro on-line`,
  `${DOCS.length} documentos com integridade verificada`,
]

function Login({ onEnter }: { onEnter: () => void }) {
  const [step, setStep] = useState(-1)

  useEffect(() => {
    if (step < 0) return
    if (step >= BOOT.length) {
      const id = setTimeout(onEnter, 350)
      return () => clearTimeout(id)
    }
    const id = setTimeout(() => setStep((s) => s + 1), 420)
    return () => clearTimeout(id)
  }, [step, onEnter])

  return (
    <div className="grid min-h-[100svh] bg-void text-white lg:grid-cols-[1.15fr_1fr]">
      <div className="relative hidden overflow-hidden lg:block">
        <img src={PROJECT.site} alt="Canteiro da Modular Swiss no Bougainville, em Garanhuns" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-r from-void/10 via-void/30 to-void" />
        <div className="absolute inset-0 bg-gradient-to-t from-void/80 via-transparent to-transparent" />
        <div className="absolute bottom-10 left-10 max-w-md">
          <p className="text-[42px] font-semibold leading-[1.02] tracking-[-0.03em]">Sua casa está sendo construída agora.</p>
          <p className="mt-3 text-[15px] text-white/65">Acompanhe cada módulo da fábrica ao seu lote, com câmeras, sensores e documentos num só lugar.</p>
        </div>
      </div>

      <div className="flex flex-col justify-between p-6 md:p-12">
        <a href="#top" className="flex items-center gap-2 text-[13px] text-white/55 hover:text-white"><ArrowLeft size={14} /> Voltar ao site</a>

        <div className="mx-auto w-full max-w-sm py-12">
          <LogoMark className="h-11 w-11 text-white" />
          <h1 className="mt-6 text-[30px] font-semibold tracking-[-0.025em]">Minha obra</h1>
          <p className="mt-1.5 text-[15px] text-white/55">Área exclusiva para clientes Modular Swiss.</p>

          <AnimatePresence mode="wait">
            {step < 0 ? (
              <motion.form
                key="form" exit={{ opacity: 0, y: -6 }}
                onSubmit={(e) => { e.preventDefault(); setStep(0) }}
                className="mt-8 space-y-4"
              >
                <label className="block">
                  <span className="text-[13px] text-white/60">Número do contrato</span>
                  <input defaultValue={CLIENT.contract} className="tabular mt-1.5 w-full rounded-[10px] border border-rule bg-deck px-4 py-3 text-[15px] text-white outline-none focus:border-signal" />
                </label>
                <label className="block">
                  <span className="text-[13px] text-white/60">CPF</span>
                  <input defaultValue="•••.482.137-••" className="tabular mt-1.5 w-full rounded-[10px] border border-rule bg-deck px-4 py-3 text-[15px] text-white outline-none focus:border-signal" />
                </label>
                <button type="submit" className="w-full rounded-full bg-white py-3.5 text-[15px] font-medium text-void transition hover:bg-signal">
                  Entrar na demonstração
                </button>
                <p className="text-center text-[12px] text-white/35">Os dados já preenchidos são de uma cliente fictícia.</p>
              </motion.form>
            ) : (
              <motion.ul key="boot" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-8 space-y-3" role="status" aria-live="polite">
                {BOOT.map((b, i) => (
                  <li key={b} className={`flex items-center gap-3 text-[14px] transition-colors duration-300 ${i < step ? 'text-white' : i === step ? 'text-white/60' : 'text-white/20'}`}>
                    <span className={`grid h-5 w-5 place-items-center rounded-full ${i < step ? 'bg-signal text-void' : 'border border-white/20'}`}>
                      {i < step ? <Check size={12} /> : i === step ? <span className="h-2.5 w-2.5 animate-spin rounded-full border border-white/30 border-t-signal" /> : null}
                    </span>
                    {b}
                  </li>
                ))}
              </motion.ul>
            )}
          </AnimatePresence>
        </div>

        <p className="text-[12px] text-white/30">Acesso protegido. Em produção: login com gov.br e verificação em duas etapas.</p>
      </div>
    </div>
  )
}
