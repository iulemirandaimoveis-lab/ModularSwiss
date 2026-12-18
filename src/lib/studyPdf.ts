import { jsPDF } from 'jspdf'
import type { StudyDoc } from './studyShare'

/**
 * PDF do estudo (A4), gerado no navegador. Carregado sob demanda (import dinâmico) só quando a
 * pessoa chega à etapa de envio. As fontes padrão do PDF cobrem o português (Latin-1); sinais fora
 * dele são trocados por equivalentes.
 */

const INK: [number, number, number] = [26, 29, 31]
const MUTED: [number, number, number] = [92, 96, 99]
const ACCENT: [number, number, number] = [46, 75, 63]
const LINE: [number, number, number] = [218, 219, 216]

const latin1 = (s: string) =>
  s.replace(/[–—]/g, '-').replace(/≈/g, '~').replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/•/g, '-').replace(/⚠/g, '!').replace(/[^\u0020-\u00FF\n]/g, '')

export function buildStudyPdf(doc: StudyDoc, shot: { data: string; w: number; h: number } | null): Blob {
  const pdf = new jsPDF({ unit: 'mm', format: 'a4' })
  const W = 210
  const M = 16
  const CW = W - 2 * M
  let y = 0
  const text = (t: string, x: number, yy: number, o?: Parameters<jsPDF['text']>[3]) => pdf.text(latin1(t), x, yy, o)

  // cabeçalho
  pdf.setFillColor(...INK)
  pdf.rect(0, 0, W, 30, 'F')
  pdf.setTextColor(255, 255, 255)
  pdf.setFont('helvetica', 'bold')
  pdf.setFontSize(13)
  text('MODULAR SWISS', M, 13)
  pdf.setFont('helvetica', 'normal')
  pdf.setFontSize(9)
  pdf.setTextColor(190, 196, 193)
  text('Estudo de viabilidade e investimento', M, 20)
  text(`${doc.code}  ·  ${doc.date}`, W - M, 13, { align: 'right' })
  text('modularswiss.com.br', W - M, 20, { align: 'right' })
  y = 40

  // destaque
  pdf.setTextColor(...INK)
  pdf.setFont('helvetica', 'bold')
  pdf.setFontSize(18)
  text(doc.headline, M, y)
  y += 8
  pdf.setFont('helvetica', 'normal')
  pdf.setFontSize(11)
  pdf.setTextColor(...ACCENT)
  text(`Investimento estimado ${doc.range} · prazo de ${doc.weeks} semanas`, M, y)
  y += 6

  // imagem do 3D
  if (shot) {
    const h = Math.min(112, (CW * shot.h) / shot.w)
    const w = (h * shot.w) / shot.h
    try {
      pdf.addImage(shot.data, 'JPEG', M + (CW - w) / 2, y, w, h, undefined, 'NONE')
      y += h + 7
    } catch {
      y += 2
    }
  } else {
    y += 2
  }

  // seções em duas colunas (terreno | projeto), viabilidade abaixo
  const col = (CW - 8) / 2
  const section = (title: string, rows: [string, string][], x: number, top: number, width: number) => {
    let yy = top
    pdf.setFont('helvetica', 'bold')
    pdf.setFontSize(10)
    pdf.setTextColor(...INK)
    text(title.toUpperCase(), x, yy)
    yy += 2
    pdf.setDrawColor(...LINE)
    pdf.line(x, yy, x + width, yy)
    yy += 5
    for (const [k, v] of rows) {
      pdf.setFont('helvetica', 'normal')
      pdf.setFontSize(8)
      pdf.setTextColor(...MUTED)
      text(k, x, yy)
      pdf.setFontSize(9.5)
      pdf.setTextColor(...INK)
      const lines = pdf.splitTextToSize(latin1(v), width) as string[]
      pdf.text(lines, x, yy + 4.2)
      yy += 4.2 + lines.length * 4.3 + 2.2
    }
    return yy
  }
  const [terrain, project, ...rest] = doc.sections
  const yA = section(terrain.title, terrain.rows, M, y, col)
  const yB = section(project.title, project.rows, M + col + 8, y, col)
  y = Math.max(yA, yB) + 3
  for (const s of rest) y = section(s.title, s.rows, M, y, CW) + 3

  // orçamento
  if (y > 230) {
    pdf.addPage()
    y = 20
  }
  pdf.setFont('helvetica', 'bold')
  pdf.setFontSize(10)
  pdf.setTextColor(...INK)
  text('COMPOSIÇÃO DA ESTIMATIVA', M, y)
  y += 2
  pdf.line(M, y, M + CW, y)
  y += 5
  pdf.setFontSize(9)
  for (const b of doc.budget) {
    if (y > 275) {
      pdf.addPage()
      y = 20
    }
    pdf.setFont('helvetica', 'normal')
    pdf.setTextColor(...INK)
    text(b.label, M, y)
    pdf.setTextColor(...MUTED)
    pdf.setFontSize(8)
    text(b.detail, M + 58, y)
    pdf.setFontSize(9)
    pdf.setTextColor(...INK)
    text(b.value, M + CW, y, { align: 'right' })
    y += 5.6
  }

  if (doc.warnings.length) {
    y += 2
    pdf.setTextColor(150, 60, 50)
    pdf.setFontSize(8.5)
    for (const w of doc.warnings) {
      const lines = pdf.splitTextToSize(latin1(`! ${w}`), CW) as string[]
      pdf.text(lines, M, y)
      y += lines.length * 4.2 + 1
    }
  }

  // link e rodapé
  if (y > 262) {
    pdf.addPage()
    y = 20
  }
  y += 4
  pdf.setFont('helvetica', 'bold')
  pdf.setFontSize(9.5)
  pdf.setTextColor(...ACCENT)
  pdf.textWithLink(latin1('Abrir este estudo no 3D (link)'), M, y, { url: doc.url })
  pdf.setFont('helvetica', 'normal')
  pdf.setFontSize(7.5)
  pdf.setTextColor(...MUTED)
  const footer = pdf.splitTextToSize(
    latin1(
      'Valores ilustrativos para orientar a conversa inicial; não constituem proposta comercial. O terreno não entra na faixa de investimento. Recuos e índices de estudo devem ser validados com a legislação do município e o regulamento do loteamento. Visualização volumétrica, não substitui o projeto executivo.',
    ),
    CW,
  ) as string[]
  pdf.text(footer, M, 287 - footer.length * 3.4)
  return pdf.output('blob')
}
