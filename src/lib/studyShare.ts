import { LOT_RULES } from '../data/content'
import { LOT_STATUS } from './inventory'
import { OWN_LOT } from './ownLot'
import { SLOPE_LABEL } from './plot'
import { SITE, brl, compactBrl } from './site'
import { activeTech, buildCode, chaletEstimate, named, shareUrl, type ChaletState } from './chalet'
import { TECH } from '../data/chalets'
import { chaletLayout, clearanceText, clearances } from './chaletLayout'
import { IMPLANT_TEXT } from './siteGeo'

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

/** Estudo do configurador: o terreno (lote real, terreno próprio ou lote-padrão) e o projeto escolhido */
export function chaletDoc(s: ChaletState, now = new Date()): StudyDoc {
  const e = chaletEstimate(s)
  const tech = TECH.filter((t) => activeTech(s).has(t.id)).map((t) => t.name)
  const lot = s.site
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
      ['Empreendimento', `${e.terrain.name}, ${e.terrain.kind.toLowerCase()}`],
      ['Lote', e.lot.label],
      ['Dimensões', `${m(lot.w)} × ${m(lot.d)}, ${lot.area.toLocaleString('pt-BR')} m²`],
    )
    if (lot.status) terrain.rows.push(['Situação', LOT_STATUS[lot.status].label])
    if (lot.price) terrain.rows.push(['Terreno (tabela)', brl(lot.price)])
  } else if (s.terrain === OWN_LOT) {
    terrain.rows.push(['Origem', 'Terreno próprio, medidas ainda não informadas'])
  } else {
    terrain.rows.push(
      ['Empreendimento', `${e.terrain.name}, ${e.terrain.kind.toLowerCase()}`],
      ['Composição', `${e.lot.label} (${e.lot.size}, ${e.lot.area.toLocaleString('pt-BR')} m²), lote ainda não escolhido no mapa`],
    )
  }
  terrain.rows.push(['Encaixe do projeto', `${e.lot.fit.label}. ${e.lot.fit.detail}`])
  // implantação no contorno real (planta ou divisas informadas), com os recuos de estudo
  const lay = chaletLayout(e, activeTech(s))
  const level = lay.implant.level
  terrain.rows.push(['Implantação', level === 'excede' ? IMPLANT_TEXT.excede : `${IMPLANT_TEXT[level]}. Afastamentos da casa: ${clearanceText(clearances(lay))}`])
  if (lay.yardNotes.length) terrain.rows.push(['Lazer no terreno', `${lay.yardNotes.join('; ')}.`.replace(/^./, (c) => c.toUpperCase())])
  if (e.occupancy !== null) terrain.rows.push(['Taxa de ocupação', `${e.occupancy}% (máx. ${Math.round(LOT_RULES.maxOccupancy * 100)}%)`])
  const project: StudySection = {
    title: 'Projeto',
    rows: [
      ['Modelo', `${e.model.name} (${e.model.line === 'chale' ? 'Linha Chalés' : 'Linha Quadrados'}), ${e.model.built} m² construídos + ${e.model.deck} m² de deck`],
      ['Formato', e.silhouette.name],
      ['Fachada e cobertura', `${e.cladding.name}, ${e.roof.name}, ${named('pedra', e.stone.name)}`],
      ['Esquadrias', `${e.frame.name}, ${named('vidro', e.glass.name)}`],
      ['Tecnologia', tech.length ? tech.join(', ') : 'sem opcionais'],
      ['Paisagismo', e.landscape.name],
    ],
  }
  if (s.brandName) project.rows.push(['Identidade', s.brandName])
  const warnings: string[] = []
  if (!e.lot.real && !e.lot.verified && s.terrain !== OWN_LOT) warnings.push('Lote ainda não escolhido: o estudo usa o lote mediano do empreendimento.')
  if (s.terrain === OWN_LOT && !lot) warnings.push('Medidas do terreno não informadas: o estudo usa o terreno de referência do projeto.')
  if (e.lot.fit.kind !== 'cabe') warnings.push(`${e.lot.fit.label}: ${e.lot.fit.detail}`)
  else if (level === 'lote' || level === 'excede') warnings.push(IMPLANT_TEXT[level])
  if (lot?.own && lot.own.slope !== 'plano') warnings.push(`Terreno em ${SLOPE_LABEL[lot.own.slope].toLowerCase()}: fundação e contenção avaliadas na visita técnica.`)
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
    warnings,
  }
}
