import { Home, MapPinned } from 'lucide-react'
import { PLANNED_DEVELOPMENTS } from '../data/developments'
import { chaletStore, useChalet } from '../lib/chalet'
import type { DevelopmentId } from '../data/chalets'
import LotPicker from './LotPicker'
import OwnLotForm from './OwnLotForm'

/**
 * Etapa 1 do configurador: onde a casa será construída. Os empreendimentos abrem a planta real de
 * lotes; "Meu terreno" abre o formulário das divisas. Daqui em diante o fluxo é o mesmo para os três.
 */
export default function TerrainPicker({ onChosen }: { onChosen: () => void }) {
  const { terrain } = useChalet()
  const options = [
    ...PLANNED_DEVELOPMENTS.map((d) => ({
      id: d.slug,
      title: d.name,
      sub: [d.kind, d.city].filter(Boolean).join(', '),
      on: terrain === d.slug,
      pick: () => chaletStore.setTerrain(d.slug as DevelopmentId),
      Icon: MapPinned,
    })),
    {
      id: 'proprio',
      title: 'Meu terreno',
      sub: 'Fora dos empreendimentos',
      on: terrain === 'proprio',
      pick: () => chaletStore.setTerrain('proprio'),
      Icon: Home,
    },
  ]
  return (
    <div className="flex flex-col gap-5">
      <div role="radiogroup" aria-label="Onde você vai construir" className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        {options.map((o) => (
          <button
            key={o.id}
            type="button"
            role="radio"
            aria-checked={o.on}
            onClick={o.pick}
            className={`group flex min-h-16 items-center gap-3 rounded-2xl border px-4 py-3 text-left transition-colors ${
              o.on ? 'border-paper bg-paper text-ink' : 'border-white/15 text-paper hover:border-white/40'
            }`}
          >
            <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-full ${o.on ? 'bg-ink text-paper' : 'bg-white/10'}`}>
              <o.Icon size={16} aria-hidden />
            </span>
            <span className="min-w-0">
              <span className="block font-semibold leading-tight tracking-tight">{o.title}</span>
              <span className={`block truncate text-xs ${o.on ? 'text-ink/65' : 'text-white/55'}`}>{o.sub}</span>
            </span>
          </button>
        ))}
      </div>
      {terrain === 'proprio' ? <OwnLotForm onApplied={onChosen} /> : <LotPicker key={terrain} onChosen={onChosen} />}
    </div>
  )
}
