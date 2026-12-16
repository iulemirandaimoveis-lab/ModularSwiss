import type { SplitPart } from './kit'

/**
 * Paleta da divisão do pagamento ("para onde vai cada real").
 * Validada (dataviz/validate_palette.js) em superfície clara #FCFCFB e escura
 * #1A1D1F, nesta ordem: faixa de luminosidade, croma e contraste ≥ 3:1 passam;
 * o par proprietário↔plataforma fica em 6,1 ΔE para protan, por isso a barra
 * sempre traz rótulo direto e separação de 2 px entre fatias.
 */
export const SPLIT_COLOR = {
  owner: '#2f8a5f',
  platform: '#c27a2c',
  channel: '#3d6fc4',
  cleaning: '#c94f6d',
  gateway: '#9a6ad6',
} as const

export const SPLIT_LABEL = {
  owner: 'Proprietário',
  platform: 'Plataforma',
  channel: 'Canal de reserva',
  cleaning: 'Limpeza e enxoval',
  gateway: 'Gateway (MDR)',
} as const

export const splitParts = (s: Record<keyof typeof SPLIT_COLOR, number>): SplitPart[] =>
  (['owner', 'platform', 'channel', 'cleaning', 'gateway'] as const).map((k) => ({ key: k, label: SPLIT_LABEL[k], value: s[k], color: SPLIT_COLOR[k] }))
