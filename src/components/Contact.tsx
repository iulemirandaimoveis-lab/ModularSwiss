import { AnimatePresence, motion } from 'motion/react'
import { useState, type FormEvent } from 'react'
import { Check, Loader2, MapPin, MessageCircle, X } from 'lucide-react'
import { SectionLabel, SplitTitle } from './Primitives'
import { DEFAULT_CONFIG, estimate, summary, useConfig } from '../lib/configurator'
import { chaletEstimate, chaletSummary, useChalet } from '../lib/chalet'
import { useConfigMode } from '../lib/configMode'
import { SITE, compactBrl } from '../lib/site'
import { DEVELOPMENTS } from '../data/developments'
import { interestStore, useInterest } from '../lib/interest'
import { getAttribution } from '../lib/attribution'

const PROFILES = ['Residência própria', 'Incorporação', 'Loteador', 'Hospitalidade', 'Investimento', 'Renda com Host OS', 'Corporativo']
const TIMING = ['Até 6 meses', '6 a 12 meses', 'Acima de 12 meses', 'Ainda avaliando']

type Status = 'idle' | 'sending' | 'sent' | 'handoff' | 'error'

/** (81) 99999-8888 enquanto digita; aceita colar com DDI ou símbolos */
function maskPhone(v: string) {
  const d = v.replace(/\D/g, '').replace(/^55(?=\d{10,11}$)/, '').slice(0, 11)
  if (d.length <= 2) return d.length ? `(${d}` : ''
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`
}

export default function Contact() {
  const config = useConfig()
  const chalet = useChalet()
  // anexa o projeto do modo em uso no Configurador (linhas Quadrados/Chalés ou sob medida no lote)
  const mode = useConfigMode()
  const ce = mode === 'linhas' ? chaletEstimate(chalet) : null
  const me = estimate(config)
  const e = ce ?? me
  const configText = ce ? chaletSummary(chalet) : summary(config)
  // só há o que anexar se a pessoa de fato montou ou escolheu um projeto no configurador
  const configured = ce ? chalet.touched : config !== DEFAULT_CONFIG
  const [profile, setProfile] = useState(PROFILES[0])
  const [attachPref, setAttachPref] = useState<boolean | null>(null)
  const attach = configured && (attachPref ?? true)
  const [status, setStatus] = useState<Status>('idle')
  const [handoff, setHandoff] = useState<{ url: string; channel: 'WhatsApp' | 'e-mail' } | null>(null)
  const [phone, setPhone] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const interest = useInterest()

  async function onSubmit(ev: FormEvent<HTMLFormElement>) {
    ev.preventDefault()
    const form = ev.currentTarget
    const data = Object.fromEntries(new FormData(form)) as Record<string, string>
    const errs: Record<string, string> = {}
    if (!data.name?.trim()) errs.name = 'Informe seu nome'
    if (!/^\S+@\S+\.\S+$/.test(data.email || '')) errs.email = 'E-mail inválido'
    if ((data.phone || '').replace(/\D/g, '').length < 10) errs.phone = 'Telefone com DDD'
    if (!data.consent) errs.consent = 'Necessário para retornarmos o contato'
    setErrors(errs)
    if (Object.keys(errs).length) {
      // leva a pessoa ao primeiro erro (no celular os campos ficam acima da dobra)
      requestAnimationFrame(() => form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus())
      return
    }

    const payload = {
      ...data,
      profile,
      development: data.development || (attach ? (ce ? chalet.development : config.lot?.own ? undefined : config.lot?.dev) : undefined),
      interest: interest?.label,
      lots: interest?.lots,
      configuration: attach ? configText : undefined,
      estimate: attach ? `${compactBrl(e.low)} – ${compactBrl(e.high)} · ${e.weeks} semanas` : undefined,
      // lote estruturado para o CRM: vendido = proprietário (só construção); disponível = terreno + casa
      lot: attach && !ce && config.lot?.own
        ? {
            origem: 'terreno-proprio',
            cidade: config.lot.own.city,
            endereco: config.lot.own.address || undefined,
            matricula: config.lot.own.registry || undefined,
            cartorio: config.lot.own.office || undefined,
            divisas: { frente: config.lot.own.front, fundos: config.lot.own.back, esquerda: config.lot.own.left, direita: config.lot.own.right },
            area: config.lot.area,
            esquina: config.lot.own.corner,
            topografia: config.lot.own.slope,
            funil: 'proprietario-construcao',
          }
        : attach && !ce && config.lot
        ? {
            empreendimento: config.lot.dev,
            quadra: config.lot.q,
            lotes: config.lot.ns,
            situacao: config.lot.status ?? 'nao-informada',
            terrenoTabela: me.land ?? undefined,
            funil: config.lot.status === 'vendido' ? 'proprietario-construcao' : config.lot.status === 'disponivel' ? 'terreno-e-casa' : 'a-qualificar',
          }
        : undefined,
      source: 'site-modularswiss',
      attribution: getAttribution() ?? undefined,
      submittedAt: new Date().toISOString(),
    }
    setStatus('sending')

    try {
      if (SITE.formEndpoint) {
        const r = await fetch(SITE.formEndpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify(payload),
        })
        if (!r.ok) throw new Error(String(r.status))
      } else {
        const text = [
          `Olá, sou ${data.name} (${profile}).`,
          data.city && `Cidade/terreno: ${data.city}.`,
          `Prazo: ${data.timing}.`,
          interest && `Interesse: ${interest.label}.`,
          !interest && data.development && `Empreendimento: ${DEVELOPMENTS.find((d) => d.slug === data.development)?.name ?? data.development}.`,
          payload.configuration && `Configuração: ${payload.configuration}.`,
          payload.estimate && `Estimativa do site: ${payload.estimate}.`,
          data.message,
          `Contato: ${data.email} · ${data.phone}`,
        ].filter(Boolean).join('\n')
        const url = SITE.whatsapp
          ? `https://wa.me/${SITE.whatsapp}?text=${encodeURIComponent(text)}`
          : `mailto:${SITE.email}?subject=${encodeURIComponent('Estudo técnico — ' + data.name)}&body=${encodeURIComponent(text)}`
        // sem endpoint, o envio só acontece quando a pessoa confirma no WhatsApp/e-mail: não dizemos que foi registrado
        setHandoff({ url, channel: SITE.whatsapp ? 'WhatsApp' : 'e-mail' })
        window.open(url, '_blank', 'noopener')
        setStatus('handoff')
        return
      }
      setStatus('sent')
      form.reset()
      setPhone('')
      interestStore.set(null)
    } catch {
      setStatus('error')
    }
  }

  return (
    <section id="contato" data-nav-tone="dark" className="relative overflow-hidden bg-accent py-28 text-white">
      <div className="pointer-events-none absolute -right-40 -top-40 h-[620px] w-[620px] rotate-12 border-[70px] border-white/10" />
      <div className="container-x relative grid grid-cols-1 gap-16 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <SectionLabel dark>Estudo técnico</SectionLabel>
          <h2 className="display mt-8 text-[clamp(48px,6vw,104px)]">
            <SplitTitle lines={['Vamos', 'construir', <span key="c" className="text-silver">a sua casa.</span>]} />
          </h2>
          <p className="mt-8 max-w-md text-white/80">
            Envie seus dados e, se quiser, a configuração montada no site. Retornamos com uma análise preliminar de
            viabilidade do terreno, implantação e faixa de investimento.
          </p>
          <ul className="mt-10 space-y-3 text-sm text-white/85">
            {['Análise de acesso logístico ao terreno', 'Estudo de implantação e volumetria', 'Cronograma e faixa de investimento'].map((i) => (
              <li key={i} className="flex items-center gap-3"><Check size={16} /> {i}</li>
            ))}
          </ul>
        </div>

        <div className="lg:col-span-7">
          <AnimatePresence mode="wait">
            {status === 'sent' ? (
              <motion.div key="ok" role="status" initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} className="flex min-h-[520px] flex-col items-start justify-center rounded-[28px] bg-ink p-10 text-paper">
                <span className="grid h-14 w-14 place-items-center rounded-full bg-accent"><Check /></span>
                <h3 className="mt-8 text-4xl font-semibold tracking-tight">Solicitação recebida.</h3>
                <p className="mt-3 max-w-md text-white/60">Nossa equipe técnica entra em contato em até 2 dias úteis.</p>
                <button onClick={() => setStatus('idle')} className="btn-ghost mt-10">Enviar outra solicitação</button>
              </motion.div>
            ) : status === 'handoff' && handoff ? (
              <motion.div key="handoff" role="status" initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} className="flex min-h-[520px] flex-col items-start justify-center rounded-[28px] bg-ink p-10 text-paper">
                <span className="grid h-14 w-14 place-items-center rounded-full bg-accent"><MessageCircle /></span>
                <h3 className="mt-8 text-4xl font-semibold tracking-tight">Falta um passo.</h3>
                <p className="mt-3 max-w-md text-white/70">
                  Abrimos o {handoff.channel} com a sua mensagem pronta. A solicitação só chega à equipe depois que você tocar em enviar por lá.
                </p>
                <div className="mt-10 flex flex-wrap gap-3">
                  <a href={handoff.url} target="_blank" rel="noopener" className="btn !bg-paper !text-ink hover:!bg-white">Abrir o {handoff.channel} de novo</a>
                  <button onClick={() => setStatus('idle')} className="btn-ghost">Voltar ao formulário</button>
                </div>
              </motion.div>
            ) : (
              <motion.form key="form" onSubmit={onSubmit} noValidate initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="rounded-[28px] bg-paper p-6 text-ink md:p-10">
                <fieldset>
                  <legend className="eyebrow text-stone">Perfil</legend>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {PROFILES.map((p) => (
                      <button type="button" key={p} onClick={() => setProfile(p)} aria-pressed={profile === p}
                        className={`min-h-11 rounded-full border px-4 py-2 text-sm transition-colors ${profile === p ? 'border-ink bg-ink text-paper' : 'border-ink/15 hover:border-ink/40'}`}>
                        {p}
                      </button>
                    ))}
                  </div>
                </fieldset>

                {interest && (
                  <div className="mt-6 flex items-center justify-between gap-3 rounded-2xl border border-accent/30 bg-accent/5 p-4">
                    <span className="flex items-center gap-3 text-sm">
                      <MapPin size={16} className="shrink-0 text-accent" />
                      <span>
                        <span className="eyebrow block text-stone">Interesse selecionado</span>
                        <span className="font-medium">{interest.label}</span>
                      </span>
                    </span>
                    <button type="button" onClick={() => interestStore.set(null)} aria-label="Remover interesse" className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-ink/15 hover:border-ink/40">
                      <X size={14} />
                    </button>
                  </div>
                )}

                <div className="mt-8 grid grid-cols-1 gap-x-6 gap-y-2 md:grid-cols-2">
                  <Field name="name" label="Nome completo" error={errors.name} autoComplete="name" />
                  <Field name="email" label="E-mail" type="email" error={errors.email} autoComplete="email" />
                  <Field name="phone" label="WhatsApp" type="tel" inputMode="tel" error={errors.phone} autoComplete="tel" placeholder="(81) 99999-8888" value={phone} onChange={(ev) => setPhone(maskPhone(ev.target.value))} />
                  <Field name="city" label="Cidade do terreno" autoComplete="address-level2" />
                  <label className="block py-2 md:col-span-2">
                    <span className="eyebrow text-stone">Empreendimento de interesse</span>
                    <select
                      name="development"
                      key={interest?.development ?? 'none'}
                      defaultValue={interest?.development && interest.development !== 'parceria' ? interest.development : ''}
                      className="mt-2 w-full border-b border-ink/20 bg-transparent py-3 outline-none focus:border-accent"
                    >
                      <option value="">Terreno próprio / outro local</option>
                      {DEVELOPMENTS.map((d) => <option key={d.slug} value={d.slug}>{d.name}, {d.city}-{d.state}</option>)}
                    </select>
                  </label>
                  <label className="block md:col-span-2">
                    <span className="eyebrow text-stone">Horizonte do projeto</span>
                    <select name="timing" className="mt-2 w-full border-b border-ink/20 bg-transparent py-3 outline-none focus:border-accent">
                      {TIMING.map((t) => <option key={t}>{t}</option>)}
                    </select>
                  </label>
                  <label className="mt-4 block md:col-span-2">
                    <span className="eyebrow text-stone">Mensagem (opcional)</span>
                    <textarea name="message" rows={3} className="mt-2 w-full resize-none border-b border-ink/20 bg-transparent py-3 outline-none focus:border-accent" />
                  </label>
                </div>

                {configured ? (
                  <label className="mt-8 flex cursor-pointer items-start gap-4 rounded-2xl border border-ink/10 bg-white p-4">
                    <input type="checkbox" checked={attach} onChange={(ev) => setAttachPref(ev.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-[#2E4B3F]" />
                    <span className="text-sm">
                      <span className="font-medium">Anexar o projeto que montei</span>
                      <span className="mt-1 block text-xs text-ink/70">{configText}. Estimativa ilustrativa de {compactBrl(e.low)} a {compactBrl(e.high)}.</span>
                    </span>
                  </label>
                ) : (
                  <p className="mt-8 rounded-2xl border border-dashed border-ink/15 p-4 text-sm text-ink/70">
                    Quer receber o estudo com um projeto definido?{' '}
                    <a href="#configurador" className="font-medium text-accent underline underline-offset-4">Monte no configurador</a> e ele vem anexado aqui.
                  </p>
                )}

                <label className="mt-4 flex min-h-11 cursor-pointer items-start gap-3 py-2 text-sm text-ink/75">
                  <input type="checkbox" name="consent" value="sim" aria-invalid={!!errors.consent} aria-describedby={errors.consent ? 'erro-consent' : undefined} className="mt-0.5 h-5 w-5 shrink-0 accent-[#2E4B3F]" />
                  <span>
                    Autorizo o uso dos meus dados para contato sobre esta solicitação, conforme a LGPD.
                    {errors.consent && <span id="erro-consent" role="alert" className="block text-swiss">{errors.consent}</span>}
                  </span>
                </label>

                <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
                  <button disabled={status === 'sending'} className="btn !bg-ink !text-paper hover:!bg-accent">
                    {status === 'sending' ? <Loader2 size={16} className="animate-spin" /> : null}
                    Solicitar estudo técnico
                  </button>
                  {status === 'error' && <span className="text-sm text-swiss">Não foi possível enviar. Tente novamente ou escreva para {SITE.email}.</span>}
                </div>
              </motion.form>
            )}
          </AnimatePresence>
        </div>
      </div>
    </section>
  )
}

function Field({ name, label, error, ...rest }: { name: string; label: string; error?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="block py-2">
      <span className="eyebrow text-stone">{label}</span>
      <input
        name={name}
        aria-invalid={!!error}
        aria-describedby={error ? `erro-${name}` : undefined}
        className={`mt-2 w-full border-b bg-transparent py-3 text-lg outline-none transition-colors placeholder:text-ink/25 focus:border-accent ${error ? 'border-swiss' : 'border-ink/20'}`}
        {...rest}
      />
      {error && <span id={`erro-${name}`} role="alert" className="mt-1 block text-xs text-swiss">{error}</span>}
    </label>
  )
}
