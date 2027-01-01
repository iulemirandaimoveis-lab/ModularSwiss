import { useState } from 'react'
import { Check, MapPin } from 'lucide-react'
import TerrainPicker from '../components/TerrainPicker'
import { ALL_MODELS, roomsText, type ChaletModel, type DevelopmentId } from '../data/chalets'
import { LEAD_TIME } from '../data/pricing'
import { STATS } from '../data/content'
import { DEVELOPMENTS, FOCUS_DEVELOPMENT } from '../data/developments'
import { MODEL_PHOTO } from '../data/photos'
import { chaletEstimate, chaletStore, useChalet } from '../lib/chalet'
import { presentation } from '../lib/presentation'
import { compactBrl } from '../lib/site'
import { FIT_TONE, H2 } from './ui'

export function Opening() {
  return (
    <div className="relative flex min-h-full items-end">
      <img
        src="/images/chales/hero-chale-2-lotes.webp"
        srcSet="/images/chales/hero-chale-2-lotes-1000.webp 1009w, /images/chales/hero-chale-2-lotes.webp 2018w"
        sizes="100vw"
        alt="Chalé Modular Swiss de 2 lotes ao entardecer: volume em A com fachada de vidro, chaminé em pedra e piscina com deck"
        className="absolute inset-0 h-full w-full object-cover object-[50%_60%]"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/45 to-transparent" />
      <div className="relative w-full p-6 md:p-12">
        <h1 className="display max-w-4xl text-[clamp(40px,7vw,96px)]">Sua casa pronta em até {LEAD_TIME.max} semanas, com preço fechado em contrato.</h1>
        <dl className="mt-8 grid max-w-4xl grid-cols-2 gap-5 md:grid-cols-4">
          {STATS.map((s) => (
            <div key={s.label} className="flex flex-col-reverse justify-end border-l border-white/30 pl-4">
              <dt className="text-sm leading-snug text-white/80">{s.label}</dt>
              <dd className="text-3xl font-semibold tracking-tight">{s.value}{s.suffix}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-6 text-xs text-white/75">Imagem ilustrativa. Indicadores de referência: variam conforme projeto, terreno e logística.</p>
      </div>
    </div>
  )
}

export function Places() {
  const { terrain } = useChalet()
  const [slug, setSlug] = useState(terrain === 'proprio' ? FOCUS_DEVELOPMENT.slug : terrain)
  const dev = DEVELOPMENTS.find((d) => d.slug === slug) ?? FOCUS_DEVELOPMENT
  const shots = dev.amenities?.gallery ?? dev.typologies.flatMap((t) => [t.cover])
  const pick = (s: string) => {
    setSlug(s)
    chaletStore.setTerrain(s as DevelopmentId)
  }
  return (
    <div className="mx-auto max-w-[1440px] p-5 md:p-10">
      <div className="flex flex-wrap items-end justify-between gap-5">
        <H2>Onde a sua casa vai ficar</H2>
        <div className="flex flex-wrap gap-2">
          <div role="tablist" aria-label="Empreendimentos" className="flex flex-wrap gap-2">
          {DEVELOPMENTS.map((d) => (
            <button key={d.slug} role="tab" type="button" aria-selected={d.slug === dev.slug} onClick={() => pick(d.slug)} className={`min-h-12 rounded-full border px-5 ${d.slug === dev.slug ? 'border-paper bg-paper text-ink' : 'border-white/20 text-white/85'}`}>
              {d.name}
            </button>
          ))}
          </div>
          <button type="button" onClick={() => { chaletStore.setTerrain('proprio'); presentation.go('terreno') }} className="min-h-12 rounded-full border border-white/20 px-5 text-white/85">
            Meu terreno
          </button>
        </div>
      </div>
      <div className="mt-7 grid gap-6 lg:grid-cols-12">
        <figure className="relative overflow-hidden rounded-[24px] lg:col-span-8">
          <img src={dev.media.hero.src} alt={dev.media.hero.alt} width={dev.media.hero.w} height={dev.media.hero.h} className="aspect-[16/9] w-full object-cover" />
          <figcaption className="absolute bottom-3 left-3 rounded-full bg-ink/75 px-3 py-1.5 text-xs text-white/85">Perspectiva ilustrativa</figcaption>
        </figure>
        <div className="lg:col-span-4">
          <p className="flex items-center gap-2 text-accent-light"><MapPin size={16} aria-hidden /> {dev.city}, {dev.state}</p>
          <p className="mt-3 text-2xl font-medium leading-snug tracking-tight">{dev.claim}</p>
          <p className="mt-3 text-white/75">{dev.summary}</p>
          <ul className="mt-5 grid gap-2 text-[15px] text-white/85">
            {(dev.amenities?.items ?? [...dev.typologies.map((t) => `${t.name}: ${t.builtArea} m², ${t.bedrooms}`), ...dev.optionals]).slice(0, 7).map((a) => (
              <li key={a} className="flex items-start gap-3"><Check size={16} className="mt-1 shrink-0 text-accent-light" aria-hidden /> {a}</li>
            ))}
          </ul>
        </div>
      </div>
      <ul className="mt-5 flex gap-3 overflow-x-auto pb-2" tabIndex={0} aria-label={`Fotos do ${dev.name} (deslize para ver mais)`}>
        {shots.map((g) => (
          <li key={g.src} className="shrink-0">
            <figure>
              <img src={g.src} alt={g.alt} width={g.w} height={g.h} loading="lazy" className="h-40 w-auto rounded-2xl object-cover md:h-52" />
              <figcaption className="mt-1.5 max-w-xs text-xs text-white/70">{g.alt}</figcaption>
            </figure>
          </li>
        ))}
      </ul>
    </div>
  )
}

export function Terrain() {
  return (
    <div className="mx-auto max-w-[1440px] p-5 md:p-10">
      <H2>O terreno</H2>
      <p className="mb-6 mt-2 max-w-2xl text-white/75">Escolha o lote na planta ou informe as medidas do terreno. As casas passam a ser calculadas nele.</p>
      <TerrainPicker onChosen={() => presentation.go('projetos')} />
    </div>
  )
}

export function Projects() {
  const s = useChalet()
  const e = chaletEstimate(s)
  return (
    <div className="mx-auto max-w-[1440px] p-5 md:p-10">
      <H2>Seis casas para comparar</H2>
      <p className="mt-2 text-white/75">
        Encaixe calculado para {e.terrain.name}{s.site && !s.site.own ? `, ${e.lot.label}` : ''} ({e.lot.real ? e.lot.size : 'lote-padrão'}). Toque em uma casa para escolher e em Avançar para vê-la em 3D.
      </p>
      <ul className="mt-6 grid gap-4 lg:mt-4 sm:grid-cols-2 lg:grid-cols-3">
        {ALL_MODELS.map((m) => <ProjectCard key={m.id} m={m} />)}
      </ul>
      <p className="mt-5 text-xs text-white/65">Imagens ilustrativas. Estimativa da casa, sem o terreno e sem projetos complementares.</p>
    </div>
  )
}

function ProjectCard({ m }: { m: ChaletModel }) {
  const s = useChalet()
  const on = s.model === m.id
  const est = chaletEstimate({ ...s, model: m.id, line: m.line })
  const photo = MODEL_PHOTO[m.id]
  const fit = est.lot.real || s.terrain === 'proprio' ? est.lot.fit.label : `Ocupa ${est.lot.label.replace(/ de .*/, '')}`
  return (
    <li className={`flex flex-col overflow-hidden rounded-[24px] border-2 transition-colors ${on ? 'border-accent-light bg-white/[0.07]' : 'border-white/10 bg-white/[0.03]'}`}>
      <button type="button" aria-pressed={on} onClick={() => chaletStore.pickModel(m.id)} className="flex-1 text-left">
        <img src={photo.small} alt={photo.alt} width={640} height={400} loading="lazy" className="aspect-[16/9] w-full object-cover lg:aspect-[5/2]" />
        <span className="block p-5 lg:px-4 lg:py-3">
          <span className="flex items-baseline justify-between gap-3">
            <span className="text-2xl font-semibold tracking-tight">{m.name}</span>
            <span className="shrink-0 text-xl font-semibold">{m.built} m²</span>
          </span>
          <span className="mt-1 block text-white/75">{roomsText(m)}, {est.weeks} semanas</span>
          <span className="mt-3 flex flex-wrap items-center lg:mt-1.5 justify-between gap-2">
            <span className="flex items-center gap-2 text-sm" style={{ color: FIT_TONE[est.lot.fit.kind] }}>
              <span className="h-2 w-2 rounded-full" style={{ background: FIT_TONE[est.lot.fit.kind] }} aria-hidden /> {fit}
            </span>
            <span className="font-medium">a partir de {compactBrl(est.low)}</span>
          </span>
        </span>
      </button>
    </li>
  )
}
