import type { Lot, LotStatus, Point } from './types'

export const rect = (x: number, y: number, w: number, h: number): Point[] => [
  [x, y], [x + w, y], [x + w, y + h], [x, y + h],
]

interface GridRow {
  /** identificador da frente, ex.: "A-norte" */
  row: string
  street: string
  y: number
  /** número do primeiro lote da frente */
  firstNumber: number
}

/**
 * Gera lotes retangulares de uma quadra em grade (caso mais comum em loteamentos
 * urbanos). Para quadras irregulares, informe os polígonos diretamente no arquivo
 * do empreendimento, a partir da planta de parcelamento.
 */
export function gridBlock({
  block, x, width, depth, count, rows, status = {},
}: {
  block: string
  x: number
  width: number
  depth: number
  count: number
  rows: GridRow[]
  /** exceções de status por id de lote; o padrão é "disponivel" */
  status?: Record<string, LotStatus>
}): Lot[] {
  return rows.flatMap((r) =>
    Array.from({ length: count }, (_, i) => {
      const number = r.firstNumber + i
      const id = `${block}-${String(number).padStart(2, '0')}`
      return {
        id,
        block,
        number,
        shape: rect(x + i * width, r.y, width, depth),
        area: width * depth,
        front: width,
        street: r.street,
        corner: i === 0 || i === count - 1,
        status: status[id] ?? 'disponivel',
        row: `${block}:${r.row}`,
        col: i,
      }
    }),
  )
}

export const centroid = (pts: Point[]): Point => {
  const [sx, sy] = pts.reduce(([ax, ay], [x, y]) => [ax + x, ay + y], [0, 0])
  return [sx / pts.length, sy / pts.length]
}

export const toPath = (pts: Point[]) => `M${pts.map(([x, y]) => `${x},${y}`).join('L')}Z`
