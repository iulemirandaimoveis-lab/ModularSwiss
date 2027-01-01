import type { OwnLotDraft } from './ownLot'

/** rascunho do terreno próprio mantido entre trocas de origem do terreno (loteamento ↔ terreno próprio) */
let kept: OwnLotDraft | null = null
export const ownLotDraft = () => kept
export const keepOwnLotDraft = (d: OwnLotDraft) => {
  kept = d
}
export const clearOwnLotDraft = () => {
  kept = null
}
