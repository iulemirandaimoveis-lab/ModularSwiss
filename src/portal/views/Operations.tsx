import { BrushCleaning, KeyRound, Search, Shirt, Wrench } from 'lucide-react'
import type { Scope } from '../PortalApp'
import { TASKS, TODAY } from '../data/demo'
import { addDays, toDate } from '../domain/dates'
import type { OpsTask } from '../domain/types'
import { Card, Pill } from '../ui/kit'
import { money } from '../ui/format'

const KIND = {
  cleaning: { label: 'Limpeza', icon: BrushCleaning },
  checkin: { label: 'Check-in', icon: KeyRound },
  inspection: { label: 'Vistoria', icon: Search },
  maintenance: { label: 'Manutenção', icon: Wrench },
  laundry: { label: 'Enxoval', icon: Shirt },
} as const

const STATUS: Record<OpsTask['status'], { label: string; tone: 'good' | 'warn' | 'bad' | 'neutral' }> = {
  pending: { label: 'Agendada', tone: 'neutral' },
  'in-progress': { label: 'Em execução', tone: 'warn' },
  done: { label: 'Concluída', tone: 'good' },
  blocked: { label: 'Aguardando aprovação', tone: 'bad' },
}

export default function Operations({ scope }: { scope: Scope }) {
  const ids = new Set(scope.units.map((u) => u.id))
  const horizon = addDays(TODAY, 7)
  const tasks = TASKS.filter((t) => ids.has(t.unitId) && ((t.date >= TODAY && t.date < horizon) || t.status === 'blocked'))
  const byDay = new Map<string, OpsTask[]>()
  for (const t of tasks) byDay.set(t.date, [...(byDay.get(t.date) ?? []), t])
  const unit = (id: string) => scope.units.find((u) => u.id === id)
  const blocked = tasks.filter((t) => t.status === 'blocked')

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {(['cleaning', 'checkin', 'maintenance', 'inspection'] as const).map((k) => {
          const Icon = KIND[k].icon
          return (
            <div key={k} className="rounded-md border border-ink/10 bg-surface p-5">
              <p className="flex items-center gap-2 text-xs text-stone"><Icon size={14} aria-hidden />{KIND[k].label}</p>
              <p className="mt-3 text-3xl font-semibold tabular-nums">{tasks.filter((t) => t.kind === k).length}</p>
              <p className="mt-1 text-xs text-stone">próximos 7 dias</p>
            </div>
          )
        })}
      </div>

      {scope.role === 'owner' && blocked.length > 0 && (
        <Card title="Aguardando sua aprovação">
          <ul className="divide-y divide-ink/5">
            {blocked.map((t) => (
              <li key={t.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                <span><strong className="font-medium">{unit(t.unitId)?.name}</strong> · {t.title}</span>
                <span className="flex items-center gap-3">
                  <span className="tabular-nums">{money(t.cost)}</span>
                  <button className="btn-primary !px-4 !py-2 !text-xs" onClick={() => alert('Demonstração: em produção a aprovação fica registrada com data, IP e usuário.')}>Aprovar orçamento</button>
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-stone">Despesas acima do limite contratual exigem aprovação do proprietário, com orçamento e fotos anexados.</p>
        </Card>
      )}

      <Card title="Agenda operacional">
        <div className="space-y-6">
          {[...byDay.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([day, list]) => (
            <div key={day}>
              <h3 className="mb-2 text-sm font-medium">
                {day === TODAY ? 'Hoje' : toDate(day).toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'short', timeZone: 'UTC' })}
              </h3>
              <ul className="divide-y divide-ink/5 rounded-md border border-ink/5">
                {list.map((t) => {
                  const Icon = KIND[t.kind].icon
                  return (
                    <li key={t.id} className="flex flex-wrap items-center gap-3 px-4 py-3 text-sm">
                      <Icon size={16} className="text-stone" aria-label={KIND[t.kind].label} />
                      <span className="min-w-32 font-medium">{unit(t.unitId)?.name}</span>
                      <span className="flex-1 text-graphite">{t.title}</span>
                      <span className="text-xs text-stone">{t.assignee}</span>
                      <Pill tone={STATUS[t.status].tone}>{STATUS[t.status].label}</Pill>
                    </li>
                  )
                })}
              </ul>
            </div>
          ))}
          {!byDay.size && <p className="text-sm text-stone">Sem tarefas no horizonte.</p>}
        </div>
      </Card>
      <p className="text-xs leading-relaxed text-stone">
        Cada saída gera automaticamente limpeza, conferência de enxoval e vistoria com fotos; cada chegada gera envio do
        código da fechadura digital e o registro do hóspede (FNRH) exigido pela legislação de hospedagem.
      </p>
    </div>
  )
}
