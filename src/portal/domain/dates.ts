import type { ISODate } from './types'

/** Datas civis manipuladas em UTC para não sofrer com fuso/horário de verão. */
export const toDate = (d: ISODate) => new Date(`${d}T00:00:00Z`)
export const toISO = (d: Date): ISODate => d.toISOString().slice(0, 10)

export const addDays = (d: ISODate, n: number): ISODate => {
  const x = toDate(d)
  x.setUTCDate(x.getUTCDate() + n)
  return toISO(x)
}

export const diffDays = (a: ISODate, b: ISODate) => Math.round((toDate(b).getTime() - toDate(a).getTime()) / 86_400_000)

export const monthKey = (d: ISODate) => d.slice(0, 7)

export const daysInMonth = (month: string) => {
  const [y, m] = month.split('-').map(Number)
  return new Date(Date.UTC(y, m, 0)).getUTCDate()
}

export const monthStart = (month: string): ISODate => `${month}-01`

export const addMonths = (month: string, n: number) => {
  const [y, m] = month.split('-').map(Number)
  const d = new Date(Date.UTC(y, m - 1 + n, 1))
  return toISO(d).slice(0, 7)
}

export const weekday = (d: ISODate) => toDate(d).getUTCDay() // 0 = domingo

export function eachDay(from: ISODate, to: ISODate): ISODate[] {
  const out: ISODate[] = []
  for (let d = from; d < to; d = addDays(d, 1)) out.push(d)
  return out
}

/** Noites de [checkIn, checkOut) que caem em [from, to) */
export function overlapNights(checkIn: ISODate, checkOut: ISODate, from: ISODate, to: ISODate) {
  const s = checkIn > from ? checkIn : from
  const e = checkOut < to ? checkOut : to
  return Math.max(0, diffDays(s, e))
}

const MONTHS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']
export const monthLabel = (month: string, withYear = false) => {
  const [y, m] = month.split('-').map(Number)
  return withYear ? `${MONTHS[m - 1]}/${String(y).slice(2)}` : MONTHS[m - 1]
}
export const fullMonthLabel = (month: string) => {
  const [y, m] = month.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric', timeZone: 'UTC' })
}
export const shortDate = (d: ISODate) => {
  const [, m, day] = d.split('-')
  return `${day}/${m}`
}
