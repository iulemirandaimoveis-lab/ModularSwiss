/**
 * Premissas de preço compartilhadas pelos dois modos do Configurador (Linhas e Sob medida).
 * Valores ILUSTRATIVOS: validar com orçamento de engenharia antes de qualquer proposta.
 */

/** deck em madeira termotratada (R$/m²) */
export const DECK_PER_M2 = 1900
/** fundação, transporte, içamento e ligações (percentual sobre o subtotal) */
export const SITE_WORKS = 0.09
/** faixa exibida ao cliente em torno da estimativa central */
export const RANGE = { low: 0.94, high: 1.09 } as const

/** opcionais cujo porte acompanha a quantidade de lotes: [1 lote, 2 lotes, 4 lotes] */
export const POOL_BY_LOTS = [78000, 112000, 168000] as const
export const SOLAR_BY_LOTS = [32000, 58000, 112000] as const

/** índice de porte a partir da quantidade de lotes (3 lotes usa a faixa de 4) */
export const sizeIndex = (lots: number) => (lots <= 1 ? 0 : lots === 2 ? 1 : 2)

/** Prazo do contrato às chaves nas Linhas (semanas), do menor ao maior projeto. */
export const LEAD_TIME = { min: 16, max: 26 } as const
