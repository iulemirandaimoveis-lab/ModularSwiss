import type { FitRule, Lot, LotStatus } from '../data/developments'

const SELLABLE: LotStatus[] = ['disponivel']

export const isSellable = (l: Lot) => SELLABLE.includes(l.status)

/** Agrupa os lotes por frente de quadra, ordenados pela posição. */
function byRow(lots: Lot[]) {
  const rows = new Map<string, Lot[]>()
  lots.forEach((l) => rows.set(l.row, [...(rows.get(l.row) ?? []), l]))
  rows.forEach((r) => r.sort((a, b) => a.col - b.col))
  return [...rows.values()]
}

/**
 * Todas as combinações de lotes contíguos e disponíveis em que a tipologia cabe.
 * Regra de esquina: o conjunto precisa incluir o lote de esquina da frente.
 */
export function fitGroups(lots: Lot[], fit: FitRule): Lot[][] {
  const groups: Lot[][] = []
  byRow(lots).forEach((row) => {
    for (let i = 0; i + fit.lots <= row.length; i++) {
      const win = row.slice(i, i + fit.lots)
      const contiguous = win.every((l, k) => k === 0 || l.col === win[k - 1].col + 1)
      if (!contiguous || !win.every(isSellable)) continue
      if (fit.corner && !win.some((l) => l.corner)) continue
      groups.push(win)
    }
  })
  return groups
}

/** Melhor combinação que contém o lote clicado (prioriza a que começa nele). */
export function groupForLot(lots: Lot[], fit: FitRule, lotId: string): Lot[] | undefined {
  const candidates = fitGroups(lots, fit).filter((g) => g.some((l) => l.id === lotId))
  return candidates.find((g) => g[0].id === lotId) ?? candidates.find((g) => g.at(-1)!.id === lotId) ?? candidates[0]
}

export const lotRange = (group: Lot[]) =>
  group.length === 1 ? `Lote ${group[0].id}` : `Lotes ${group[0].id} a ${group.at(-1)!.id}`
