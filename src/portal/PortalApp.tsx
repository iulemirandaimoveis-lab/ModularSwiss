import { useEffect, useMemo, useState } from 'react'
import {
  ArrowLeft, BarChart3, BookOpenCheck, CalendarRange, ClipboardCheck, FileText, LayoutGrid, Link2, ListChecks, Receipt, Tags, Wallet, X,
} from 'lucide-react'
import { LogoMark } from '../components/Primitives'
import { OWNERS, UNITS } from './data/demo'
import { Segmented, Select } from './ui/kit'
import Overview from './views/Overview'
import CalendarView from './views/CalendarView'
import Reservations from './views/Reservations'
import Channels from './views/Channels'
import Pricing from './views/Pricing'
import Operations from './views/Operations'
import Finance from './views/Finance'
import Payments from './views/Payments'
import Erp from './views/Erp'
import Fiscal from './views/Fiscal'
import type { Owner, Unit } from './domain/types'

export type Role = 'owner' | 'manager'
export interface Scope { role: Role; owner: Owner; units: Unit[] }

const VIEWS = [
  { id: 'visao-geral', label: 'Visão geral', short: 'Início', icon: BarChart3, group: 'Operar', roles: ['owner', 'manager'] },
  { id: 'calendario', label: 'Calendário', short: 'Agenda', icon: CalendarRange, group: 'Operar', roles: ['owner', 'manager'] },
  { id: 'reservas', label: 'Reservas', short: 'Reservas', icon: ListChecks, group: 'Operar', roles: ['owner', 'manager'] },
  { id: 'operacao', label: 'Operação', short: 'Operação', icon: ClipboardCheck, group: 'Operar', roles: ['owner', 'manager'] },
  { id: 'canais', label: 'Canais e integrações', short: 'Canais', icon: Link2, group: 'Vender', roles: ['manager'] },
  { id: 'precos', label: 'Precificação dinâmica', short: 'Preços', icon: Tags, group: 'Vender', roles: ['manager'] },
  { id: 'pagamentos', label: 'Pagamentos', short: 'Pagamentos', icon: Wallet, group: 'Dinheiro', roles: ['owner', 'manager'] },
  { id: 'financeiro', label: 'Extrato e repasse', short: 'Extrato', icon: Receipt, group: 'Dinheiro', roles: ['owner', 'manager'] },
  { id: 'erp', label: 'Contas e resultado', short: 'ERP', icon: BookOpenCheck, group: 'Dinheiro', roles: ['owner', 'manager'] },
  { id: 'fiscal', label: 'Fiscal', short: 'Fiscal', icon: FileText, group: 'Dinheiro', roles: ['owner', 'manager'] },
] as const
type ViewId = (typeof VIEWS)[number]['id']
const GROUPS = ['Operar', 'Vender', 'Dinheiro'] as const
/** atalhos da barra inferior no celular; o resto fica em "Mais" */
const TABS: ViewId[] = ['visao-geral', 'reservas', 'pagamentos', 'financeiro']

const readHash = (): ViewId => {
  const h = location.hash.replace('#', '')
  return (VIEWS.find((v) => v.id === h)?.id ?? 'visao-geral') as ViewId
}

export default function PortalApp() {
  const [view, setView] = useState<ViewId>(readHash)
  const [role, setRole] = useState<Role>('owner')
  const [ownerId, setOwnerId] = useState(OWNERS[2].id)
  const [more, setMore] = useState(false)

  useEffect(() => {
    const on = () => setView(readHash())
    addEventListener('hashchange', on)
    return () => removeEventListener('hashchange', on)
  }, [])

  useEffect(() => {
    if (!more) return
    const on = (e: KeyboardEvent) => e.key === 'Escape' && setMore(false)
    addEventListener('keydown', on)
    return () => removeEventListener('keydown', on)
  }, [more])

  const scope: Scope = useMemo(() => {
    const owner = OWNERS.find((o) => o.id === ownerId)!
    return { role, owner, units: role === 'manager' ? UNITS : UNITS.filter((u) => u.ownerId === owner.id) }
  }, [role, ownerId])

  const allowed = VIEWS.filter((v) => (v.roles as readonly Role[]).includes(role))
  const current = allowed.find((v) => v.id === view) ?? allowed[0]

  const go = (id: ViewId) => { location.hash = id; setView(id); setMore(false); scrollTo({ top: 0 }) }

  const context = role === 'owner'
    ? `${scope.owner.name}, ${scope.units.length} ${scope.units.length === 1 ? 'casa' : 'casas'} no Bougainvillea`
    : `Operação, ${UNITS.length} casas de ${OWNERS.length} proprietários`

  const nav = (onDark: boolean) => GROUPS.map((g) => {
    const items = allowed.filter((v) => v.group === g)
    if (!items.length) return null
    return (
      <div key={g} className="mt-6 first:mt-0">
        <p className={`px-3 pb-1.5 text-[11px] ${onDark ? 'text-white/70' : 'text-stone'}`}>{g}</p>
        <ul>
          {items.map((v) => {
            const Icon = v.icon
            const active = current.id === v.id
            return (
              <li key={v.id}>
                <button
                  onClick={() => go(v.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`relative flex w-full items-center gap-3 rounded-[5px] px-3 py-2 text-left text-[13px] transition-colors ${
                    onDark
                      ? active ? 'bg-white/[0.08] text-white' : 'text-white/70 hover:bg-white/[0.04] hover:text-white'
                      : active ? 'bg-ink text-paper' : 'text-graphite hover:bg-ink/5'
                  }`}
                >
                  {active && onDark && <i aria-hidden className="absolute -left-3 top-1.5 bottom-1.5 w-[3px] rounded-r bg-accent-light" />}
                  <Icon size={16} aria-hidden strokeWidth={1.75} />{v.label}
                </button>
              </li>
            )
          })}
        </ul>
      </div>
    )
  })

  return (
    <div className="min-h-screen bg-paper text-ink lg:grid lg:grid-cols-[248px_1fr]">
      {/* trilho lateral (desktop) */}
      <div className="hidden bg-ink lg:block">
      <aside className="text-paper lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col">
        <a href="/" className="flex items-center gap-3 px-6 pb-8 pt-6" aria-label="Modular Swiss Host OS, voltar ao site">
          <LogoMark className="h-8 w-8 text-paper" dark />
          <span className="text-[13px] font-semibold leading-tight tracking-tight">Modular Swiss<span className="block font-normal text-white/70">Host OS</span></span>
        </a>
        <nav aria-label="Módulos" className="flex-1 overflow-y-auto px-3">{nav(true)}</nav>
        <div className="space-y-3 border-t border-white/10 px-6 py-5">
          <p className="text-[11px] text-white/70">Ver como</p>
          <Segmented
            label="Perfil de acesso (demonstração)"
            value={role}
            onChange={setRole}
            options={[{ value: 'owner', label: 'Proprietário' }, { value: 'manager', label: 'Operação' }]}
          />
          <a href="/" className="flex items-center gap-2 pt-2 text-xs text-white/60 hover:text-white"><ArrowLeft size={13} aria-hidden />Voltar ao site</a>
        </div>
      </aside>
      </div>

      <div className="min-w-0 pb-24 lg:pb-0">
        <header className="sticky top-0 z-30 border-b border-ink/10 bg-paper/90 backdrop-blur-xl">
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 px-5 py-3.5 md:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <LogoMark className="h-7 w-7 shrink-0 text-ink lg:hidden" />
              <div className="min-w-0">
                <h1 className="truncate text-lg font-semibold tracking-tight">{current.label}</h1>
                <p className="truncate text-xs text-stone">{context}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <div className="lg:hidden">
                <Segmented label="Perfil de acesso (demonstração)" value={role} onChange={setRole} options={[{ value: 'owner', label: 'Dono' }, { value: 'manager', label: 'Operação' }]} />
              </div>
              {role === 'owner' && (
                <Select label="Proprietário" value={ownerId} onChange={setOwnerId} className="w-44 sm:w-56" options={OWNERS.map((o) => ({ value: o.id, label: o.name }))} />
              )}
            </div>
          </div>
        </header>

        <main className="px-4 py-6 md:px-8 md:py-8">
          {current.id === 'visao-geral' && <Overview scope={scope} />}
          {current.id === 'calendario' && <CalendarView scope={scope} />}
          {current.id === 'reservas' && <Reservations scope={scope} />}
          {current.id === 'operacao' && <Operations scope={scope} />}
          {current.id === 'canais' && <Channels scope={scope} />}
          {current.id === 'precos' && <Pricing scope={scope} />}
          {current.id === 'pagamentos' && <Payments scope={scope} />}
          {current.id === 'financeiro' && <Finance scope={scope} />}
          {current.id === 'erp' && <Erp scope={scope} />}
          {current.id === 'fiscal' && <Fiscal scope={scope} />}
        </main>
      </div>

      {/* barra inferior (celular): o portal se comporta como app */}
      <nav aria-label="Atalhos" className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-ink pb-[env(safe-area-inset-bottom)] text-paper lg:hidden">
        <ul className="grid grid-cols-5">
          {TABS.map((id) => {
            const v = VIEWS.find((x) => x.id === id)!
            const Icon = v.icon
            const active = current.id === id && !more
            return (
              <li key={id}>
                <button onClick={() => go(id)} aria-current={active ? 'page' : undefined} className={`flex w-full flex-col items-center gap-1 py-2.5 text-[10px] ${active ? 'text-white' : 'text-white/60'}`}>
                  <Icon size={20} aria-hidden strokeWidth={active ? 2.2 : 1.6} />{v.short}
                  <i aria-hidden className={`h-[3px] w-5 rounded-full ${active ? 'bg-accent-light' : 'bg-transparent'}`} />
                </button>
              </li>
            )
          })}
          <li>
            <button onClick={() => setMore(true)} aria-expanded={more} aria-controls="mais-modulos" className={`flex w-full flex-col items-center gap-1 py-2.5 text-[10px] ${more || !TABS.includes(current.id) ? 'text-white' : 'text-white/60'}`}>
              <LayoutGrid size={20} aria-hidden strokeWidth={1.6} />Mais
              <i aria-hidden className={`h-[3px] w-5 rounded-full ${!TABS.includes(current.id) && !more ? 'bg-accent-light' : 'bg-transparent'}`} />
            </button>
          </li>
        </ul>
      </nav>

      {more && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Todos os módulos" id="mais-modulos">
          <button aria-label="Fechar" className="absolute inset-0 bg-ink/50" onClick={() => setMore(false)} />
          <div className="absolute inset-x-0 bottom-0 max-h-[80vh] overflow-y-auto rounded-t-[14px] bg-surface px-4 pb-[calc(env(safe-area-inset-bottom)+1.5rem)] pt-3">
            <div className="mb-4 flex items-center justify-between">
              <i aria-hidden className="mx-auto h-1 w-10 rounded-full bg-ink/15" />
            </div>
            <div className="mb-3 flex items-center justify-between">
              <p className="text-base font-semibold">Módulos</p>
              <button onClick={() => setMore(false)} aria-label="Fechar" className="grid h-9 w-9 place-items-center rounded-full hover:bg-ink/5"><X size={18} /></button>
            </div>
            {nav(false)}
            <a href="/" className="mt-6 flex items-center gap-2 px-3 text-xs text-stone"><ArrowLeft size={13} aria-hidden />Voltar ao site</a>
          </div>
        </div>
      )}
    </div>
  )
}
