import { FINISHES, LOT_RULES, LOT_SETBACKS, MODULE_TYPES } from '../data/content'
import { SLOPE_LABEL, budget, estimate, layoutMassing, lotLabel, type ConfigState } from './configurator'
import { LOT_STATUS } from './inventory'
import { SITE, brl, compactBrl } from './site'
import { encodeStudy, studyUrl } from './studyLink'
import { activeTech, buildCode, chaletEstimate, shareUrl, type ChaletState } from './chalet'
import { TECH } from '../data/chalets'

/**
 * Conteúdo do estudo para quem recebe (comercial) e para quem envia (cliente): a mensagem pronta
 * do WhatsApp e as seções do PDF saem da mesma função, para os dois dizerem exatamente o mesmo.
 */

export interface StudySection {
  title: string
  rows: [string, string][]
}

export interface StudyDoc {
  code: string
  url: string
  date: string
  headline: string
  range: string
  weeks: number
  sections: StudySection[]
  budget: { label: string; detail: string; value: string }[]
  warnings: string[]
}

const dec = (n: number) => n.toLocaleString('pt-BR', { maximumFractionDigits: 1 })
const m = (n: number) => `${dec(n)} m`

/** código curto e estável do estudo (mesma configuração → mesmo código) */
export function studyCode(s: ConfigState) {
  let h = 2166136261
  for (const ch of encodeStudy(s)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619)
  return `MS-${(h >>> 0).toString(36).toUpperCase().slice(0, 6)}`
}

export function studyDoc(s: ConfigState, now = new Date()): StudyDoc {
  const e = estimate(s)
  const massing = layoutMassing(s)
  const fit = massing.fit
  const range = `${compactBrl(e.low)} a ${compactBrl(e.high)}`
  const program = MODULE_TYPES.filter((t) => s.counts[t.kind] > 0).map((t) => `${s.counts[t.kind]}× ${t.name}`).join(', ')
  const lot = s.lot
  const terrain: StudySection = { title: 'Terreno', rows: [] }
  if (lot?.own) {
    const o = lot.own
    terrain.rows.push(
      ['Origem', 'Terreno próprio, fora dos empreendimentos'],
      ['Localização', [o.address, o.city].filter(Boolean).join(', ')],
      ['Divisas', `frente ${m(o.front)}, fundos ${m(o.back)}, laterais ${m(o.left)} (esq.) e ${m(o.right)} (dir.)`],
      ['Área', `${lot.area.toLocaleString('pt-BR')} m² ${o.deedArea ? '(matrícula)' : '(estimada pelas medidas)'}`],
      ['Características', `${o.corner ? 'Esquina' : 'Meio de quadra'}, ${SLOPE_LABEL[o.slope].toLowerCase()}`],
    )
    if (o.registry || o.office) terrain.rows.push(['Matrícula', [o.registry && `nº ${o.registry}`, o.office].filter(Boolean).join(', ')])
  } else if (lot) {
    terrain.rows.push(
      ['Empreendimento', lotLabel(lot)],
      ['Dimensões', `${m(lot.w)} × ${m(lot.d)}, ${lot.area.toLocaleString('pt-BR')} m²`],
    )
    if (lot.status) terrain.rows.push(['Situação', LOT_STATUS[lot.status].label])
    if (e.land) terrain.rows.push(['Terreno (tabela)', brl(e.land)])
  } else {
    terrain.rows.push(['Origem', 'Terreno genérico (ainda não informado)'])
  }

  const project: StudySection = {
    title: 'Projeto',
    rows: [
      ['Programa', program],
      ['Área construída', `${e.built} m²${e.deck ? ` + ${e.deck} m² de deck` : ''}`],
      ['Pavimentos', s.floors === 1 ? 'Térreo' : 'Sobrado com balanço'],
      ['Fachada', `${e.finish.name}, ${FINISHES.find((f) => f.id === s.finish)!.tier.toLowerCase()}`],
      ['Implantação', [`${s.garage} ${s.garage === 1 ? 'vaga coberta' : 'vagas cobertas'}`, s.pool && 'piscina', s.solar && 'energia solar'].filter(Boolean).join(', ')],
    ],
  }

  const sections = [terrain, project]
  const warnings: string[] = []
  if (fit.real) {
    sections.push({
      title: 'Viabilidade',
      rows: [
        ['Faixa edificável', `${dec(fit.buildW)} × ${m(fit.buildD)}`],
        ['Taxa de ocupação', `${Math.round((fit.occupancy ?? 0) * 100)}% (máx. ${Math.round(LOT_RULES.maxOccupancy * 100)}%)`],
        ['Área permeável', `${Math.round((fit.permeable ?? 0) * 100)}% (mín. ${Math.round(LOT_RULES.minPermeable * 100)}%)`],
        ['Recuos de estudo', `frente ${m(LOT_SETBACKS.front)}, laterais ${m(LOT_SETBACKS.side)}, fundos ${m(LOT_SETBACKS.back)}`],
      ],
    })
    if (!fit.fits) warnings.push('O programa excede a faixa edificável do terreno: ajustar módulos, vagas ou pavimentos.')
    if (s.pool && !fit.poolFits) warnings.push('Sem espaço livre para a piscina neste terreno.')
    if (lot?.own && lot.own.slope !== 'plano') warnings.push(`Terreno em ${SLOPE_LABEL[lot.own.slope].toLowerCase()}: fundação e contenção avaliadas na visita técnica.`)
  }

  return {
    code: studyCode(s),
    url: studyUrl(s),
    date: now.toLocaleDateString('pt-BR'),
    headline: `${e.built} m², ${s.floors === 1 ? 'térrea' : 'sobrado'}, ${e.modules} módulos`,
    range,
    weeks: e.weeks,
    sections,
    budget: budget(s).lines.map((l) => ({ label: l.label, detail: l.detail, value: brl(l.value) })),
    warnings,
  }
}

/** mensagem pronta para o WhatsApp comercial */
export function studyMessage(doc: StudyDoc) {
  const lines = [
    `Olá! Montei um estudo no site da Modular Swiss e quero conversar sobre ele.`,
    ``,
    `*Estudo ${doc.code}* (${doc.date})`,
    ...doc.sections.slice(0, 2).flatMap((sec) => [`*${sec.title}*`, ...sec.rows.map(([k, v]) => `• ${k}: ${v}`)]),
    `*Investimento estimado:* ${doc.range} (casa, sem terreno), prazo de ${doc.weeks} semanas`,
    ...doc.warnings.map((w) => `⚠ ${w}`),
    ``,
    `Estudo completo no 3D: ${doc.url}`,
    `Anexei o PDF do estudo nesta conversa.`,
  ]
  return lines.join('\n')
}

export const whatsappUrl = (text: string) => `https://wa.me/${SITE.whatsapp}?text=${encodeURIComponent(text)}`

/** o mesmo documento para o modo Chalés/Quadrados (Atelier): mesma mensagem, mesmo PDF */
export function chaletDoc(s: ChaletState, now = new Date()): StudyDoc {
  const e = chaletEstimate(s)
  const tech = TECH.filter((t) => activeTech(s).has(t.id)).map((t) => t.name)
  const lots = `${e.model.lots} lote${e.model.lots > 1 ? 's' : ''}`
  const terrain: StudySection = {
    title: 'Terreno',
    rows: [
      ['Empreendimento', `${e.development.name}, ${e.development.kind.toLowerCase()}`],
      ['Composição', `${lots}, ${e.lot.size} (${e.lot.area.toLocaleString('pt-BR')} m²)`],
    ],
  }
  if (e.occupancy !== null) terrain.rows.push(['Taxa de ocupação', `${e.occupancy}% (máx. ${Math.round(LOT_RULES.maxOccupancy * 100)}%)`])
  const project: StudySection = {
    title: 'Projeto',
    rows: [
      ['Modelo', `${e.model.name}, ${e.model.built} m² construídos + ${e.model.deck} m² de deck`],
      ['Silhueta', e.silhouette.name],
      ['Fachada e cobertura', `${e.cladding.name}, ${e.roof.name}, pedra ${e.stone.name}`],
      ['Esquadrias', `${e.frame.name}, vidro ${e.glass.name}`],
      ['Tecnologia', tech.length ? tech.join(', ') : 'sem opcionais'],
      ['Paisagismo', e.landscape.name],
    ],
  }
  if (s.brandName) project.rows.push(['Identidade', s.brandName])
  return {
    code: buildCode(s),
    url: shareUrl(s),
    date: now.toLocaleDateString('pt-BR'),
    headline: `${e.model.name}, ${e.model.built} m²`,
    range: `${compactBrl(e.low)} a ${compactBrl(e.high)}`,
    weeks: e.weeks,
    sections: [terrain, project],
    budget: [
      ...e.items.filter((i) => i.value > 0).map((i) => ({ label: i.group, detail: i.name, value: brl(i.value) })),
      { label: 'Obras complementares', detail: 'fundação, transporte e içamento', value: brl(e.site) },
    ],
    warnings: e.development.verified === false ? ['Metragem do lote a confirmar com a planta oficial do empreendimento.'] : [],
  }
}
