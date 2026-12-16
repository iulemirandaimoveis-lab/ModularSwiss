import { motion } from 'motion/react'
import { ArrowUpRight, Lock } from 'lucide-react'
import { HOST } from '../data/content'
import { EASE } from '../lib/motion'
import { Reveal, SectionLabel, SplitTitle } from './Primitives'
import { splitPayment } from '../portal/domain/finance'
import { SPLIT_COLOR, SPLIT_LABEL } from '../portal/ui/palette'

/**
 * Reserva de exemplo para a régua "para onde vai cada real": 3 noites no
 * Airbnb a R$ 900 + limpeza de R$ 220, comissão de 15,5% e plataforma a 20%.
 * Valores ilustrativos: taxas reais dependem de contrato e canal.
 */
const EXAMPLE = (() => {
  const accommodation = 270_000, cleaningFee = 22_000, gross = accommodation + cleaningFee
  return splitPayment({ gross, accommodation, cleaningFee, channelFee: Math.round(gross * 0.155), gatewayFee: 0, platformRate: 0.2 })
})()
const PARTS = (['owner', 'channel', 'platform', 'cleaning'] as const).map((k) => ({ k, v: EXAMPLE[k] }))
const brl = (c: number) => (c / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 })

export default function Hosting() {
  return (
    <section id="gestao" className="overflow-hidden bg-paper-2 py-28">
      <div className="container-x">
        <SectionLabel n="08">Host OS · Tecnologia de renda</SectionLabel>
        <div className="mt-8 grid items-center gap-14 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <h2 className="display text-[clamp(44px,5.4vw,88px)]">
              <SplitTitle lines={['O sistema operacional', 'da sua casa de renda.']} />
            </h2>
            <p className="mt-8 max-w-xl text-graphite">
              Host OS é a tecnologia própria da Modular Swiss para casas de temporada: um só sistema que vende em todos os canais,
              recebe os pagamentos, paga as contas, emite as notas fiscais e presta contas ao proprietário em tempo real, no app.
            </p>
            <div className="mt-10 flex flex-wrap gap-3">
              <a href="/portal/" className="btn-primary"><Lock size={15} />Abrir a demonstração</a>
              <a href="#contato" className="btn-ghost">Quero o estudo da minha unidade <ArrowUpRight size={16} /></a>
            </div>
            <p className="mt-4 text-xs text-stone">A demonstração pede um código de acesso, enviado pelo nosso time.</p>
          </div>

          <Reveal className="flex justify-center lg:col-span-5" delay={0.1}>
            <Phone />
          </Reveal>
        </div>

        {/* assinatura: para onde vai cada real */}
        <div className="mt-24 grid gap-10 border-t border-ink/15 pt-10 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <h3 className="text-3xl font-semibold tracking-tight">Para onde vai cada real.</h3>
            <p className="mt-4 text-sm leading-relaxed text-graphite">
              Exemplo de uma reserva de {brl(EXAMPLE.gross)} no Airbnb. O gateway divide o pagamento na liquidação e cada parte
              vai direto a quem é de direito. O proprietário vê a mesma régua em cada reserva do app.
            </p>
          </div>
          <figure className="lg:col-span-8">
            <div className="flex h-16 gap-[3px]" role="img" aria-label={PARTS.map((p) => `${SPLIT_LABEL[p.k]}: ${brl(p.v)}`).join('; ')}>
              {PARTS.map((p, i) => (
                <motion.span
                  key={p.k}
                  className="block h-full origin-left rounded-[2px]"
                  style={{ flexGrow: p.v, flexBasis: 0, background: SPLIT_COLOR[p.k] }}
                  initial={{ scaleX: 0 }}
                  whileInView={{ scaleX: 1 }}
                  viewport={{ once: true, margin: '-80px' }}
                  transition={{ duration: 0.9, ease: EASE, delay: i * 0.12 }}
                />
              ))}
            </div>
            <ol className="mt-5 grid grid-cols-2 gap-6 md:grid-cols-4">
              {PARTS.map((p) => (
                <li key={p.k} className="border-l-2 pl-3" style={{ borderColor: SPLIT_COLOR[p.k] }}>
                  <span className="text-xs text-stone">{SPLIT_LABEL[p.k]}</span>
                  <span className="mt-1 block text-2xl font-semibold tracking-tight tabular-nums">{Math.round((p.v / EXAMPLE.gross) * 100)}%</span>
                  <span className="text-sm tabular-nums text-graphite">{brl(p.v)}</span>
                </li>
              ))}
            </ol>
            <figcaption className="mt-5 text-xs text-stone">Comissão de 15,5% e taxa da plataforma de 20% sobre as diárias líquidas, só para ilustrar. Na reserva direta não há comissão de canal: entra só a taxa do meio de pagamento.</figcaption>
          </figure>
        </div>

        {/* índice de módulos */}
        <div className="mt-24 grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <h3 className="text-3xl font-semibold tracking-tight">Sete módulos, um cadastro.</h3>
            <p className="mt-4 text-sm leading-relaxed text-graphite">
              O que normalmente exige channel manager, planilha, banco, contador e grupo de mensagens vive no mesmo sistema,
              com o mesmo dado: a reserva que entra pelo Booking é a mesma que gera o split, a conta paga e a nota fiscal.
            </p>
            <p className="mt-6 text-sm leading-relaxed text-graphite">{HOST.modelNote}</p>
          </div>
          <dl className="grid border-t border-ink/15 sm:grid-cols-2 lg:col-span-8">
            {HOST.modules.map((m, i) => (
              <Reveal key={m.name} delay={i * 0.04} className={`border-b border-ink/15 py-6 sm:pr-8 ${i % 2 ? 'sm:border-l sm:pl-8' : ''}`}>
                <dt className="text-lg font-semibold tracking-tight">{m.name}</dt>
                <dd className="mt-2 text-sm leading-relaxed text-graphite">{m.text}</dd>
              </Reveal>
            ))}
          </dl>
        </div>
      </div>

      <div className="mt-24 border-y border-ink/10 py-6" aria-label="Canais de distribuição conectados">
        <div className="flex w-max marquee gap-12 whitespace-nowrap">
          {[...HOST.channels, ...HOST.channels].map((c, i) => (
            <span key={i} className="flex items-center gap-12 text-2xl font-semibold tracking-tight text-ink/70 md:text-3xl" aria-hidden={i >= HOST.channels.length}>
              {c}<i className="h-1.5 w-1.5 bg-accent" />
            </span>
          ))}
        </div>
      </div>

      <div className="container-x mt-20 grid gap-12 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <h3 className="text-3xl font-semibold tracking-tight">Da assinatura ao primeiro repasse.</h3>
        </div>
        <ol className="grid gap-8 sm:grid-cols-2 lg:col-span-8">
          {HOST.steps.map((s, i) => (
            <Reveal as="li" key={s.n} delay={i * 0.06}>
              <div className="border-t border-ink/15 pt-5">
                <span className="text-sm font-semibold tabular-nums text-accent">{s.n}</span>
                <h4 className="mt-2 text-lg font-semibold">{s.title}</h4>
                <p className="mt-2 text-sm leading-relaxed text-graphite">{s.text}</p>
              </div>
            </Reveal>
          ))}
        </ol>
      </div>

      <p className="container-x mt-16 text-[11px] leading-relaxed text-stone">
        Rentabilidade não garantida: depende de demanda, sazonalidade e condições de mercado. A hospedagem por temporada está
        sujeita à convenção condominial e à legislação aplicável. Marcas citadas pertencem aos respectivos titulares e
        indicam canais de distribuição utilizados, sem implicar parceria ou endosso.
      </p>
    </section>
  )
}

/** Tela ilustrativa do app do proprietário, desenhada em código (sem imagem) */
function Phone() {
  const feed = [
    { t: 'PIX recebido', d: 'Reserva direta, Dupla 01', v: '+ R$ 4.380', c: SPLIT_COLOR.owner },
    { t: 'Repasse Booking.com', d: 'Esquina 01, 3 noites', v: '+ R$ 9.214', c: SPLIT_COLOR.channel },
    { t: 'Condomínio pago', d: 'Comprovante anexado', v: '− R$ 1.150', c: '#8b9094' },
    { t: 'NFS-e 000033 autorizada', d: 'Taxa da plataforma, nov/26', v: 'PDF', c: SPLIT_COLOR.platform },
  ]
  return (
    <figure aria-label="Tela ilustrativa do app do proprietário" className="relative w-[300px] rounded-[44px] bg-ink p-3 shadow-[0_40px_80px_-30px_rgb(26_29_31/0.55)] ring-1 ring-ink/40">
      <div className="overflow-hidden rounded-[34px] bg-[#202427] px-5 pb-5 pt-4 text-paper">
        <div className="flex items-center justify-between text-[10px] text-white/70" aria-hidden>
          <span className="tabular-nums">9:41</span>
          <span className="h-5 w-20 rounded-full bg-ink" />
          <span>5G</span>
        </div>
        <p className="mt-5 text-[11px] text-white/70">Repasse previsto em 10/01</p>
        <p className="mt-1 text-[34px] font-semibold leading-none tracking-tight tabular-nums">R$ 46.811</p>
        <p className="mt-2 text-[11px] text-white/70">3 casas, 71% de ocupação em dezembro</p>
        <div className="mt-5 flex h-2 gap-[2px]" aria-hidden>
          {PARTS.map((p) => <span key={p.k} style={{ flexGrow: p.v, flexBasis: 0, background: SPLIT_COLOR[p.k] }} />)}
        </div>
        <ul className="mt-5 divide-y divide-white/10">
          {feed.map((f) => (
            <li key={f.t} className="flex items-center gap-3 py-2.5">
              <i aria-hidden className="h-7 w-1 rounded-full" style={{ background: f.c }} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[12px] font-medium">{f.t}</span>
                <span className="block truncate text-[10px] text-white/70">{f.d}</span>
              </span>
              <span className="text-[12px] tabular-nums">{f.v}</span>
            </li>
          ))}
        </ul>
        <div className="mt-4 grid grid-cols-4 gap-1 border-t border-white/10 pt-3 text-center text-[9px] text-white/70" aria-hidden>
          {['Início', 'Reservas', 'Dinheiro', 'Fiscal'].map((t, i) => (
            <span key={t} className={i === 2 ? 'text-white' : ''}>{t}</span>
          ))}
        </div>
      </div>
      <figcaption className="sr-only">Exemplo com dados fictícios: saldo do repasse, divisão do pagamento e últimas movimentações.</figcaption>
    </figure>
  )
}
