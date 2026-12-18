import { useEffect, useState } from 'react'
import { useReducedMotion } from 'motion/react'

/** Série que recebe uma nova leitura a cada `ms` (passeio aleatório limitado) */
export function useLiveSeries(base: number, noise: number, lo: number, hi: number, n = 48, ms = 1400) {
  const reduce = useReducedMotion()
  const [data, setData] = useState(() => {
    let v = base
    return Array.from({ length: n }, () => (v = clamp(v + (Math.random() - 0.5) * noise * 2 + (base - v) * 0.15, lo, hi)))
  })
  useEffect(() => {
    if (reduce) return
    const id = setInterval(() => {
      setData((d) => {
        const v = d[d.length - 1]
        const next = clamp(v + (Math.random() - 0.5) * noise * 2 + (base - v) * 0.15, lo, hi)
        return [...d.slice(1), next]
      })
    }, ms + Math.random() * 400)
    return () => clearInterval(id)
  }, [base, noise, lo, hi, ms, reduce])
  return data
}

export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))

/** Relógio de Brasília atualizado a cada segundo */
export function useClock() {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(id)
  }, [])
  return now.toLocaleTimeString('pt-BR', { timeZone: 'America/Recife', hour: '2-digit', minute: '2-digit', second: '2-digit' })
}

