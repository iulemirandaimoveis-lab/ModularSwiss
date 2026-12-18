import { useId, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Check } from 'lucide-react'
import { LOT_SETBACKS } from '../data/content'
import { chaletStore, useChalet } from '../lib/chalet'
import { SLOPE_LABEL, type Slope } from '../lib/plot'
import { EMPTY_DRAFT, SIDE_LIMITS, draftOf, num, parseDraft, shapeOf, toSelectedLot, usableRect, type DraftErrors, type OwnLotDraft } from '../lib/ownLot'

/** rascunho mantido entre trocas de origem do terreno (loteamento ↔ terreno próprio) */
let kept: OwnLotDraft | null = null

type Side = 'front' | 'back' | 'left' | 'right'
const SIDES: { k: Side; label: string; hint: string }[] = [
  { k: 'front', label: 'Frente', hint: 'divisa com a rua' },
  { k: 'back', label: 'Fundos', hint: 'divisa oposta à rua' },
  { k: 'left', label: 'Lateral esquerda', hint: 'olhando da rua' },
  { k: 'right', label: 'Lateral direita', hint: 'olhando da rua' },
]

/**
 * Terreno próprio, fora dos empreendimentos: as quatro divisas da matrícula (ou do levantamento),
 * localização e registro opcional. O desenho acompanha cada medida digitada; o motor de
 * implantação passa a usar o terreno quando a pessoa confirma.
 */
export default function OwnLotForm({ onApplied }: { onApplied?: () => void }) {
  const s = useChalet()
  const applied = s.site?.own ?? null
  const [draft, setDraft] = useState<OwnLotDraft>(() => kept ?? (applied ? draftOf(applied) : EMPTY_DRAFT))
  const [errors, setErrors] = useState<DraftErrors>({})
  const form = useRef<HTMLFormElement>(null)
  const set = (p: Partial<OwnLotDraft>) =>
    setDraft((d) => {
      const next = { ...d, ...p }
      kept = next
      return next
    })

  // pré-visualização ao vivo: só as medidas válidas entram no desenho
  const sides = useMemo(() => {
    const v = { front: num(draft.front), back: num(draft.back), left: num(draft.left), right: num(draft.right) }
    const ok = (x: number) => Number.isFinite(x) && x >= SIDE_LIMITS.min && x <= SIDE_LIMITS.max
    return ok(v.front) && ok(v.back) && ok(v.left) && ok(v.right) ? v : null
  }, [draft.front, draft.back, draft.left, draft.right])
  const shape = sides ? shapeOf(sides) : null
  const rect = sides ? usableRect({ ...sides, corner: draft.corner, slope: draft.slope, city: '' }) : null
  const dirty = !applied || JSON.stringify(draftOf(applied)) !== JSON.stringify(draft)

  function submit(e: FormEvent) {
    e.preventDefault()
    const r = parseDraft(draft)
    if ('errors' in r) {
      setErrors(r.errors)
      requestAnimationFrame(() => form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus())
      return
    }
    setErrors({})
    chaletStore.setSite(toSelectedLot(r.lot))
    onApplied?.()
  }

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <figure className="relative flex min-h-[300px] flex-col overflow-hidden rounded-[28px] border border-white/10 bg-ink-2 lg:col-span-5 lg:min-h-[520px]">
        <Plot shape={shape} sides={sides} rect={rect} corner={draft.corner} />
        <figcaption className="border-t border-white/10 px-5 py-4 text-xs leading-relaxed text-white/60">
          {shape ? (
            <>
              <span className="text-sm font-medium text-white">
                {draft.deedArea && Number.isFinite(num(draft.deedArea)) ? `${num(draft.deedArea).toLocaleString('pt-BR')} m² na matrícula` : `≈ ${shape.area.toLocaleString('pt-BR')} m² pelas medidas`}
              </span>
              <br />
              Retângulo útil para a casa: {rect!.w.toLocaleString('pt-BR')} × {rect!.d.toLocaleString('pt-BR')} m
              {draft.corner ? `, já sem o recuo da segunda frente (${LOT_SETBACKS.front} m)` : ''}.
              {!shape.closes && ' As medidas não fecham com a lateral esquerda em esquadro: confira na matrícula.'}
            </>
          ) : (
            'Digite as quatro medidas: o desenho do terreno aparece aqui, com a área e o espaço útil para a casa.'
          )}
        </figcaption>
      </figure>

      <form ref={form} onSubmit={submit} noValidate aria-label="Dados do terreno próprio" className="flex min-w-0 flex-col gap-5 lg:col-span-7">
        <Group title="Medidas das divisas" note="Como estão na matrícula ou no levantamento topográfico, em metros.">
          <div className="grid grid-cols-2 gap-3">
            {SIDES.map((s) => (
              <Field key={s.k} label={s.label} hint={s.hint} error={errors[s.k]} suffix="m">
                {(p) => <input {...p} inputMode="decimal" autoComplete="off" value={draft[s.k]} onChange={(e) => set({ [s.k]: e.target.value })} placeholder="0,0" />}
              </Field>
            ))}
          </div>
          <Field label="Área da matrícula" hint="opcional" error={errors.deedArea} suffix="m²">
            {(p) => (
              <input
                {...p}
                inputMode="decimal"
                autoComplete="off"
                value={draft.deedArea}
                onChange={(e) => set({ deedArea: e.target.value })}
                placeholder={shape ? `≈ ${shape.area.toLocaleString('pt-BR')} pelas medidas` : 'Ex.: 360'}
              />
            )}
          </Field>
        </Group>

        <Group title="Características">
          <div className="grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              role="switch"
              aria-checked={draft.corner}
              onClick={() => set({ corner: !draft.corner })}
              className="flex min-h-12 items-center justify-between gap-3 rounded-2xl border border-white/15 px-4 text-left text-sm transition-colors hover:border-white/35"
            >
              <span>
                Lote de esquina
                <span className="block text-xs text-white/55">duas frentes para a rua</span>
              </span>
              <span className={`relative h-6 w-10 shrink-0 rounded-full transition-colors ${draft.corner ? 'bg-accent-light' : 'bg-white/15'}`} aria-hidden>
                <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-paper transition-transform ${draft.corner ? 'translate-x-[18px]' : 'translate-x-0.5'}`} />
              </span>
            </button>
            <div role="radiogroup" aria-label="Topografia" className="grid grid-cols-3 gap-1 rounded-2xl border border-white/15 p-1">
              {(Object.keys(SLOPE_LABEL) as Slope[]).map((k) => (
                <button
                  key={k}
                  type="button"
                  role="radio"
                  aria-checked={draft.slope === k}
                  onClick={() => set({ slope: k })}
                  className={`min-h-10 rounded-xl text-sm transition-colors ${draft.slope === k ? 'bg-paper text-ink' : 'text-white/70 hover:text-white'}`}
                >
                  {SLOPE_LABEL[k]}
                </button>
              ))}
            </div>
          </div>
        </Group>

        <Group title="Localização">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Cidade e estado" error={errors.city}>
              {(p) => <input {...p} autoComplete="address-level2" value={draft.city} onChange={(e) => set({ city: e.target.value })} placeholder="Garanhuns, PE" />}
            </Field>
            <Field label="Bairro e endereço" hint="opcional">
              {(p) => <input {...p} autoComplete="street-address" value={draft.address} onChange={(e) => set({ address: e.target.value })} placeholder="Rua, número, bairro" />}
            </Field>
          </div>
        </Group>

        <Group title="Registro do imóvel" note="Opcional. Agiliza a análise de recuos e da legislação do município.">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Nº da matrícula" hint="opcional" error={errors.registry}>
              {(p) => <input {...p} inputMode="numeric" autoComplete="off" value={draft.registry} onChange={(e) => set({ registry: e.target.value })} placeholder="Ex.: 12.345" />}
            </Field>
            <Field label="Cartório de registro" hint="opcional">
              {(p) => <input {...p} autoComplete="off" value={draft.office} onChange={(e) => set({ office: e.target.value })} placeholder="Ex.: 1º Registro de Imóveis" />}
            </Field>
          </div>
        </Group>

        <div className="flex flex-wrap items-center gap-3">
          <button type="submit" disabled={!dirty && !!applied} className="btn-primary min-h-12 flex-1 justify-center disabled:cursor-default disabled:bg-accent/60 sm:flex-none">
            {applied && !dirty ? (
              <>
                <Check size={16} aria-hidden /> Terreno em uso no estudo
              </>
            ) : applied ? (
              'Atualizar terreno'
            ) : (
              'Usar este terreno'
            )}
          </button>
          {applied && (
            <button
              type="button"
              onClick={() => {
                kept = EMPTY_DRAFT
                setDraft(EMPTY_DRAFT)
                chaletStore.setSite(null)
              }}
              className="min-h-11 rounded-full px-3 text-sm text-white/60 underline decoration-white/25 underline-offset-4 hover:text-white"
            >
              Limpar
            </button>
          )}
        </div>
      </form>
    </div>
  )
}

function Group({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <fieldset className="min-w-0">
      <legend className="text-sm font-medium text-white/85">{title}</legend>
      {note && <p className="mt-0.5 text-xs text-white/55">{note}</p>}
      <div className="mt-3 flex flex-col gap-3">{children}</div>
    </fieldset>
  )
}

type InputProps = { id: string; 'aria-invalid'?: true; 'aria-describedby'?: string; className: string }

function Field({ label, hint, error, suffix, children }: { label: string; hint?: string; error?: string; suffix?: string; children: (p: InputProps) => ReactNode }) {
  const id = useId()
  const err = `${id}-erro`
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="block text-xs leading-snug text-white/70">
        <span className="block truncate">{label}</span>
        {hint && <span className="block truncate text-white/45">{hint}</span>}
      </label>
      <div
        className={`mt-1.5 flex min-h-12 items-center rounded-2xl border bg-white/[0.03] px-3.5 transition-colors focus-within:border-accent-light ${
          error ? 'border-[#e0524a]/70' : 'border-white/15'
        }`}
      >
        {children({
          id,
          ...(error ? { 'aria-invalid': true as const, 'aria-describedby': err } : {}),
          className: 'min-w-0 flex-1 bg-transparent py-2 text-base text-white tabular-nums placeholder:text-white/35 focus:outline-none sm:text-sm',
        })}
        {suffix && <span className="ml-2 shrink-0 text-xs text-white/45">{suffix}</span>}
      </div>
      {error && (
        <p id={err} role="alert" className="mt-1 text-xs text-[#f0a49e]">
          {error}
        </p>
      )}
    </div>
  )
}

/* ---------------- desenho do terreno ---------------- */

function Plot({
  shape, sides, rect, corner,
}: {
  shape: ReturnType<typeof shapeOf> | null
  sides: Record<Side, number> | null
  rect: { w: number; d: number } | null
  corner: boolean
}) {
  const VB = 100
  if (!shape || !sides || !rect) {
    return (
      <div className="grid flex-1 place-items-center p-8" aria-hidden>
        <svg viewBox={`0 0 ${VB} ${VB}`} className="w-3/5 max-w-[240px] text-white/25">
          <rect x="20" y="14" width="60" height="62" fill="none" stroke="currentColor" strokeDasharray="2 2" strokeWidth="0.6" />
          <line x1="8" x2="92" y1="86" y2="86" stroke="currentColor" strokeWidth="0.6" />
          <text x="50" y="94" textAnchor="middle" fontSize="4" fill="currentColor">RUA</text>
        </svg>
      </div>
    )
  }
  // y do terreno cresce para os fundos; no desenho a rua fica embaixo
  const xs = shape.pts.map((p) => p[0])
  const ys = shape.pts.map((p) => p[1])
  const minX = Math.min(...xs)
  const w = Math.max(...xs) - minX
  const h = Math.max(...ys)
  // frente sempre embaixo, com a rua logo abaixo da cota de frente
  const padX = 16
  const top = 10
  const bottom = 17
  const k = Math.min((VB - 2 * padX) / w, (VB - top - bottom) / h)
  const ox = padX + ((VB - 2 * padX) - w * k) / 2 - minX * k
  const oy = VB - bottom
  const P = (p: [number, number]) => [ox + p[0] * k, oy - p[1] * k] as const
  const pts = shape.pts.map(P)
  const mid = (a: readonly [number, number], b: readonly [number, number]) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] as const
  const m = (n: number) => `${n.toLocaleString('pt-BR', { maximumFractionDigits: 2 })} m`
  // retângulo útil a partir do canto frente-esquerda (na esquina, a 2ª frente fica à direita)
  const r0 = P([0, 0])
  const r = { x: r0[0], y: r0[1] - rect.d * k, w: rect.w * k, h: rect.d * k }
  const [fA, fB, bC, bD] = pts
  const label = 'fill-white/80 text-[3.4px] font-medium'
  return (
    <svg viewBox={`0 0 ${VB} ${VB}`} className="flex-1" role="img" aria-label={`Terreno com frente ${m(sides.front)}, fundos ${m(sides.back)}, laterais ${m(sides.left)} e ${m(sides.right)}`}>
      <defs>
        <pattern id="own-hatch" width="2.4" height="2.4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="2.4" stroke="#7FA892" strokeOpacity="0.35" strokeWidth="0.5" />
        </pattern>
      </defs>
      {/* rua(s) */}
      <rect x="0" y={oy + 6} width={VB} height="8" fill="white" fillOpacity="0.05" />
      <text x={VB / 2} y={oy + 11.2} textAnchor="middle" className="fill-white/45 text-[3px] tracking-[0.2em]">RUA</text>
      {corner && <rect x={Math.max(fB[0], bC[0]) + 3} y="0" width="7" height={VB} fill="white" fillOpacity="0.05" />}
      <polygon points={pts.map((p) => p.join(',')).join(' ')} fill="white" fillOpacity="0.04" stroke="white" strokeOpacity="0.7" strokeWidth="0.5" strokeLinejoin="round" />
      <rect x={r.x} y={r.y} width={r.w} height={r.h} fill="url(#own-hatch)" stroke="#7FA892" strokeWidth="0.4" strokeDasharray="1.4 1" />
      {/* cotas */}
      <text x={mid(fA, fB)[0]} y={oy + 4.2} textAnchor="middle" className={label}>{m(sides.front)}</text>
      <text x={mid(bD, bC)[0]} y={mid(bD, bC)[1] - 1.8} textAnchor="middle" className={label}>{m(sides.back)}</text>
      <text x={mid(fA, bD)[0] - 1.8} y={mid(fA, bD)[1]} textAnchor="end" dominantBaseline="middle" className={label}>{m(sides.left)}</text>
      <text x={mid(fB, bC)[0] + 1.8} y={mid(fB, bC)[1]} dominantBaseline="middle" className={label}>{m(sides.right)}</text>
    </svg>
  )
}
