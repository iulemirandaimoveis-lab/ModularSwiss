/**
 * Registro dos loteamentos da operação Modular Swiss.
 *
 * Para adicionar um novo loteamento:
 *  1. Crie `src/data/developments/<slug>.ts` exportando um `Development`
 *     (use `bougainville.ts` como modelo).
 *  2. Coloque as imagens em `public/images/empreendimentos/<slug>/`.
 *  3. Importe e inclua o objeto na lista `DEVELOPMENTS` abaixo.
 *
 * O site passa a exibir automaticamente o seletor de empreendimentos, o card no
 * portfólio, o mapa de lotes (se houver `map`) e a opção no formulário de contato.
 */

import { bougainville } from './bougainville'
import type { Development } from './types'

export * from './types'

export const DEVELOPMENTS: Development[] = [bougainville].sort((a, b) => a.order - b.order)

/** Empreendimento prioritário da operação (abre selecionado). */
export const FOCUS_DEVELOPMENT: Development = DEVELOPMENTS.find((d) => d.focus) ?? DEVELOPMENTS[0]

export const getDevelopment = (slug: string | null | undefined) =>
  DEVELOPMENTS.find((d) => d.slug === slug)
