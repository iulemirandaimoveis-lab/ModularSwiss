import { useEffect, useMemo, useState } from 'react'
import { ArrowLeft, BarChart3, CalendarRange, ClipboardCheck, Link2, ListChecks, Receipt, Tags } from 'lucide-react'
import { Logo } from '../components/Primitives'
import { OWNERS, UNITS } from './data/demo'
import { Segmented } from './ui/kit'
import Overview from './views/Overview'
import CalendarView from './views/CalendarView'
import Reservations from './views/Reservations'
import Channels from './views/Channels'
import Pricing from './views/Pricing'
import Operations from './views/Operations'
import Finance from './views/Finance'
import type { Owner, Unit } from './domain/types'

export type Role = 'owner' | 'manager'
export interface Scope { role: Role; owner: Owner; units: Unit[] }

const VIEWS = [
  { id: 'visao-geral', label: 'Visão geral', icon: BarChart3, roles: ['owner', 'manager'] },
  { id: 'calendario', label: 'Calendário', icon: CalendarRange, roles: ['owner', 'manager'] },
  { id: 'reservas', label: 'Reservas', icon: ListChecks, roles: ['owner', 'manager'] },
  { id: 'financeiro', label: 'Extrato e repasse', icon: Receipt, roles: ['owner', 'manager'] },
  { id: 'canais', label: 'Canais e integrações', icon: Link2, roles: ['manager'] },
  { id: 'precos', label: 'Precificação dinâmica', icon: Tags, roles: ['manager'] },
  { id: 'operacao', label: 'Operação', icon: ClipboardCheck, roles: ['owner', 'manager'] },
] as const
type ViewId = (typeof VIEWS)[number]['id']

const readHash = (): ViewId => {
  const h = location.hash.replace('#', '')
  return (VIEWS.find((v) => v.id === h)?.id ?? 'visao-geral') as ViewId
}

export default function PortalApp() {
  const [view, setView] = useState<ViewId>(readHash)
  const [role, setRole] = useState<Role>('owner')
  const [ownerId, setOwnerId] = useState(OWNERS[2].id)

  useEffect(() => {
    const on = () => setView(readHash())
    addEventListener('hashchange', on)
    return () => removeEventListener('hashchange', on)
  }, [])

  const scope: Scope = useMemo(() => {
    const owner = OWNERS.find((o) => o.id === ownerId)!
    return { role, owner, units: role === 'manager' ? UNITS : UNITS.filter((u) => u.ownerId === owner.id) }
  }, [role, ownerId])

  const allowed = VIEWS.filter((v) => (v.roles as readonly Role[]).includes(role))
  const current = allowed.find((v) => v.id === view) ?? allowed[0]

  const go = (id: ViewId) => { location.hash = id; setView(id) }

  return (
    <div className="min-h-screen bg-paper text-ink lg:grid lg:grid-cols-[260px_1fr]">
      <aside className="border-b border-ink/10 bg-ink text-paper lg:sticky lg:top-0 lg:h-screen lg:border-b-0">
        <div className="flex items-center justify-between px-5 py-5 lg:block">
          <a href="/" aria-label="Voltar ao site Modular Swiss"><Logo dark /></a>
          <p className="eyebrow mt-0 text-accent-light lg:mt-4">Host · Gestão de renda</p>
        </div>
        <nav aria-label="Seções do portal" className="flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-col lg:overflow-visible lg:pb-0">
          {allowed.map((v) => {
            const Icon = v.icon
            const active = current.id === v.id
            return (
              <button
                key={v.id}
                onClick={() => go(v.id)}
                aria-current={active ? 'page' : undefined}
                className={`flex shrink-0 items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition-colors ${active ? 'bg-white/10 text-white' : 'text-white/60 hover:bg-white/5 hover:text-white'}`}
              >
                <Icon size={16} aria-hidden />{v.label}
              </button>
            )
          })}
        </nav>
        <div className="hidden px-5 pt-8 text-xs text-white/40 lg:block">
          <a href="/" className="inline-flex items-center gap-2 hover:text-white"><ArrowLeft size={14} />modularswiss.com.br</a>
        </div>
      </aside>

      <div className="min-w-0">
        <header className="sticky top-0 z-20 border-b border-ink/10 bg-paper/85 backdrop-blur-xl">
          <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 md:px-8">
            <div>
              <h1 className="text-xl font-semibold tracking-tight">{current.label}</h1>
              <p className="text-xs text-stone">
                {role === 'owner' ? `${scope.owner.name} · ${scope.units.length} ${scope.units.length === 1 ? 'unidade' : 'unidades'}` : `Gestora · portfólio completo · ${UNITS.length} unidades`} · Bougainville, Garanhuns-PE
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Segmented
                label="Perfil de acesso (demonstração)"
                value={role}
                onChange={setRole}
                options={[{ value: 'owner', label: 'Proprietário' }, { value: 'manager', label: 'Gestora' }]}
              />
              {role === 'owner' && (
                <label className="flex items-center gap-2 text-xs text-stone">
                  <span className="sr-only">Proprietário</span>
                  <select value={ownerId} onChange={(e) => setOwnerId(e.target.value)} className="rounded-full border border-ink/10 bg-white px-3 py-2 text-xs text-ink">
                    {OWNERS.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
                  </select>
                </label>
              )}
            </div>
          </div>
        </header>

        <main className="px-5 py-6 md:px-8 md:py-8">
          {current.id === 'visao-geral' && <Overview scope={scope} />}
          {current.id === 'calendario' && <CalendarView scope={scope} />}
          {current.id === 'reservas' && <Reservations scope={scope} />}
          {current.id === 'financeiro' && <Finance scope={scope} />}
          {current.id === 'canais' && <Channels scope={scope} />}
          {current.id === 'precos' && <Pricing scope={scope} />}
          {current.id === 'operacao' && <Operations scope={scope} />}
        </main>
      </div>
    </div>
  )
}
