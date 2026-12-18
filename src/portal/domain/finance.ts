/**
 * Núcleo financeiro do Host OS: gateway de pagamento, split, liquidação, ERP e fiscal.
 *
 * Regras puras (sem I/O) para que o mesmo código rode no servidor que movimenta
 * dinheiro de verdade. Tudo em centavos inteiros; arredondamento só no fim de
 * cada parcela do split, com a diferença absorvida pelo proprietário para que
 * a soma das partes feche exatamente com o valor cobrado.
 */
import { addDays } from './dates'
import type { Cents, ChannelId, DirectMethod, ISODate, PayMethod } from './types'

export type { PayMethod }

/**
 * Tabela de custos do gateway (MDR). Valores de referência de mercado para
 * subadquirência no Brasil; substituir pelo contrato do adquirente escolhido.
 */
export const GATEWAY = {
  pix: { pct: 0.0099, fixed: 0, settleDays: 0 },
  /** crédito: MDR à vista + acréscimo por parcela; liquidação D+30 por parcela */
  credit: { pct: 0.0349, perInstallment: 0.0129, fixed: 0, settleDays: 30 },
  boleto: { pct: 0, fixed: 349, settleDays: 2 },
} as const

export function gatewayFee(method: DirectMethod, amount: Cents, installments = 1): Cents {
  if (method === 'pix') return Math.round(amount * GATEWAY.pix.pct)
  if (method === 'boleto') return GATEWAY.boleto.fixed
  const pct = GATEWAY.credit.pct + Math.max(0, installments - 1) * GATEWAY.credit.perInstallment
  return Math.round(amount * pct)
}

/** Data em que o dinheiro fica disponível (sem antecipação) */
export function settlementDate(method: PayMethod, paidAt: ISODate, channel: ChannelId, checkIn: ISODate, checkOut: ISODate): ISODate {
  if (method === 'pix') return paidAt
  if (method === 'boleto') return addDays(paidAt, GATEWAY.boleto.settleDays)
  if (method === 'credit') return addDays(paidAt, GATEWAY.credit.settleDays)
  // OTAs: Airbnb/Vrbo/Expedia repassam logo após o check-in; Booking após a saída
  return channel === 'booking' || channel === 'decolar' ? addDays(checkOut, 7) : addDays(checkIn, 1)
}

export interface SplitInput {
  /** total pago pelo hóspede (diárias + limpeza) */
  gross: Cents
  accommodation: Cents
  cleaningFee: Cents
  channelFee: Cents
  gatewayFee: Cents
  /** taxa da plataforma sobre diárias líquidas de comissão (mesma base do extrato) */
  platformRate: number
}

export interface Split {
  gross: Cents
  channel: Cents
  gateway: Cents
  platform: Cents
  cleaning: Cents
  owner: Cents
}

/**
 * Divide um pagamento entre canal, gateway, plataforma, operação (limpeza) e proprietário.
 * Invariante: channel + gateway + platform + cleaning + owner === gross.
 */
export function splitPayment(i: SplitInput): Split {
  const netAccommodation = i.accommodation - i.channelFee
  const platform = Math.max(0, Math.round(netAccommodation * i.platformRate))
  const owner = i.gross - i.channelFee - i.gatewayFee - platform - i.cleaningFee
  return { gross: i.gross, channel: i.channelFee, gateway: i.gatewayFee, platform, cleaning: i.cleaningFee, owner }
}

/* ------------------------------------------------------------------ */
/* Fiscal                                                              */
/* ------------------------------------------------------------------ */

/**
 * Parâmetros fiscais. A alíquota de ISS depende do município do prestador
 * (2% a 5%, LC 116/2003): confirmar com a contabilidade. A receita de
 * locação do proprietário NÃO é serviço e não gera NFS-e; só a taxa da
 * plataforma é faturada.
 */
export const FISCAL = {
  issRate: 0.05,
  serviceCode: '17.12',
  serviceLabel: 'Administração em geral, inclusive de bens e negócios de terceiros',
  municipality: 'Garanhuns-PE',
}

export const iss = (serviceValue: Cents, rate = FISCAL.issRate): Cents => Math.round(serviceValue * rate)

/**
 * IBS/CBS — reforma tributária (LC 214/2025). Em 2026, ano-teste: destaque
 * informativo de CBS 0,9% e IBS 0,1% no documento fiscal, compensável. As
 * alíquotas cheias entram em vigor de forma escalonada a partir de 2027.
 * Parametrizar com a contabilidade; aqui só o destaque.
 */
export const IVA_DUAL_2026 = { cbs: 0.009, ibs: 0.001 }

/* ------------------------------------------------------------------ */
/* IRPF mensal (carnê-leão) — proprietário pessoa física               */
/* ------------------------------------------------------------------ */

/**
 * Tabela progressiva mensal (valores em centavos) e redutor de 2026 (Lei 15.270/2025).
 * Parametrizável: atualizar quando a Receita Federal publicar nova tabela.
 * [limite superior da faixa, alíquota, parcela a deduzir]
 */
export const IRPF_TABLE: [number, number, number][] = [
  [242_880, 0, 0],
  [282_665, 0.075, 18_216],
  [375_105, 0.15, 39_416],
  [466_468, 0.225, 67_549],
  [Infinity, 0.275, 90_873],
]
/** até R$ 5.000 o redutor zera o imposto; até R$ 7.350 reduz de forma decrescente */
export const IRPF_REDUCER = { fullUpTo: 500_000, partialUpTo: 735_000, a: 97_862, b: 0.133145 }

/**
 * Imposto mensal sobre aluguel recebido de pessoa física/plataforma.
 * `gross` = rendimento tributável do mês; `deductions` = despesas dedutíveis do
 * aluguel (administração e cobrança, condomínio e IPTU pagos pelo locador).
 */
export function carneLeao(gross: Cents, deductions: Cents) {
  const base = Math.max(0, gross - deductions)
  const [, rate, minus] = IRPF_TABLE.find(([limit]) => base <= limit)!
  const tax = Math.max(0, Math.round(base * rate - minus))
  const r = IRPF_REDUCER
  const reducer = gross <= r.fullUpTo ? tax
    : gross <= r.partialUpTo ? Math.min(tax, Math.max(0, Math.round(r.a - r.b * gross)))
    : 0
  return { base, rate, tax: tax - reducer, reducer }
}

/** Antecipação de recebíveis de cartão: taxa mensal pro rata pelos dias antecipados */
export const ANTICIPATION_MONTHLY = 0.0199
export const anticipationCost = (amount: Cents, days: number): Cents =>
  Math.round(amount * ANTICIPATION_MONTHLY * (Math.max(0, days) / 30))
