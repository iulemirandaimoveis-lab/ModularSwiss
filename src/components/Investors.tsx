import { motion } from 'motion/react'
import { SEGMENTS } from '../data/content'
import { Reveal, SectionLabel, SplitTitle } from './Primitives'

const MONTHS = 24
// curva ilustrativa de caixa acumulado (índice) — modular gera receita antes
const modular = Array.from({ length: MONTHS + 1 }, (_, m) => (m < 6 ? -m * 14 : -84 + (m - 6) * 9.5))
const conventional = Array.from({ length: MONTHS + 1 }, (_, m) => (m < 18 ? -m * 6.2 : -111.6 + (m - 18) * 9.5))

export default function Investors() {
  const W = 560, H = 260, min = -120, max = 100
  const px = (m: number) => (m / MONTHS) * W
  const py = (v: number) => H - ((v - min) / (max - min)) * H
  const path = (arr: number[]) => arr.map((v, m) => `${m ? 'L' : 'M'}${px(m).toFixed(1)},${py(v).toFixed(1)}`).join(' ')

  return (
    <section id="investidores" data-nav-tone="dark" className="bg-ink pb-28 text-paper">
      <figure className="relative h-[52vh] min-h-[340px] overflow-hidden">
        <motion.img
          src="/images/empreendimentos/bougainville/obra.webp"
          alt="Canteiro Modular Swiss em Garanhuns: içamento de painéis por caminhão-guindaste, estrutura em steel frame e residências concluídas ao fundo"
          width={1536}
          height={1024}
          loading="lazy"
          decoding="async"
          initial={{ scale: 1.08 }}
          whileInView={{ scale: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 1.6, ease: [0.22, 1, 0.36, 1] }}
          className="absolute inset-0 h-full w-full object-cover object-[50%_60%]"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-ink/10 via-ink/20 to-ink" />
        <figcaption className="container-x absolute inset-x-0 bottom-6 flex flex-wrap items-end justify-between gap-4">
          <span className="eyebrow rounded-full bg-ink/60 px-3 py-1.5 text-white/75 backdrop-blur">Canteiro · escala de loteamento</span>
          <span className="eyebrow !text-[9px] text-white/55">Imagem ilustrativa</span>
        </figcaption>
      </figure>
      <div className="container-x pt-20">
        <SectionLabel n="06" dark>Incorporadores e investidores</SectionLabel>
        <div className="mt-8 grid grid-cols-1 gap-16 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <h2 className="display text-[clamp(44px,5.5vw,88px)]">
              <SplitTitle lines={['Tempo de obra', <span key="b" className="text-accent-light">é custo de capital.</span>]} />
            </h2>
            <p className="mt-8 max-w-lg text-white/60">
              Ao comprimir o ciclo de produção, o sistema modular antecipa a geração de receita, reduz a exposição
              de caixa e permite lançar empreendimentos em fases — com produto padronizado e preço fechado por escopo.
            </p>
            <div className="mt-12 grid grid-cols-1 gap-px overflow-hidden rounded-[24px] border border-white/10 sm:grid-cols-2">
              {SEGMENTS.map((s, i) => (
                <Reveal key={s.title} delay={i * 0.06} className="bg-white/[0.02] p-6">
                  <h3 className="flex items-center gap-3 text-xl font-semibold"><span className="h-1.5 w-1.5 bg-accent-light" />{s.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-white/65">{s.text}</p>
                </Reveal>
              ))}
            </div>
          </div>

          <Reveal className="lg:col-span-6" delay={0.1}>
            <figure className="rounded-[28px] border border-white/10 bg-white/[0.03] p-6 md:p-8">
              <figcaption className="flex flex-wrap items-center justify-between gap-4">
                <span className="eyebrow text-white/60">Caixa acumulado do empreendimento (índice)</span>
                <span className="flex gap-5 text-xs">
                  <span className="flex items-center gap-2"><i className="h-0.5 w-5 bg-accent-light" /> Modular</span>
                  <span className="flex items-center gap-2"><i className="h-0.5 w-5 bg-white/40" /> Convencional</span>
                </span>
              </figcaption>
              <svg viewBox={`-10 -10 ${W + 20} ${H + 40}`} className="mt-8 w-full" role="img" aria-label="Curva ilustrativa: o modular atinge o ponto de equilíbrio cerca de um ano antes">
                {[-100, -50, 0, 50, 100].map((v) => (
                  <g key={v}>
                    <line x1={0} x2={W} y1={py(v)} y2={py(v)} stroke="white" strokeOpacity={v === 0 ? 0.35 : 0.08} strokeDasharray={v === 0 ? '0' : '3 5'} />
                  </g>
                ))}
                {[0, 6, 12, 18, 24].map((m) => (
                  <text key={m} x={px(m)} y={H + 26} fill="white" fillOpacity={0.4} fontSize="11" textAnchor="middle" fontFamily="JetBrains Mono Variable">
                    {m}m
                  </text>
                ))}
                <motion.path d={path(conventional)} fill="none" stroke="white" strokeOpacity={0.45} strokeWidth={2}
                  initial={{ pathLength: 0 }} whileInView={{ pathLength: 1 }} viewport={{ once: true }} transition={{ duration: 2, ease: 'easeInOut' }} />
                <motion.path d={path(modular)} fill="none" stroke="#7FA892" strokeWidth={3}
                  initial={{ pathLength: 0 }} whileInView={{ pathLength: 1 }} viewport={{ once: true }} transition={{ duration: 2, ease: 'easeInOut', delay: 0.3 }} />
                <motion.g initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }} transition={{ delay: 2.2 }}>
                  <circle cx={px(14.8)} cy={py(0)} r={5} fill="#7FA892" />
                  <text x={px(14.8)} y={py(0) - 14} fill="white" fontSize="12" textAnchor="middle">equilíbrio antecipado</text>
                </motion.g>
              </svg>
              <p className="mt-6 text-[11px] leading-relaxed text-white/55">
                Ilustração conceitual de fluxo de caixa para um empreendimento hipotético. Não representa projeção
                financeira; a modelagem real depende de VGV, cronograma de vendas, custo de capital e financiamento.
              </p>
            </figure>
          </Reveal>
        </div>
      </div>
    </section>
  )
}
