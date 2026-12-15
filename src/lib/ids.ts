/**
 * Identificadores de lote, sem dependências: usados no navegador e no servidor (api/reservas).
 * Quadras são textuais: numéricas ("7") ou por letra ("A"), como na planta.
 */

/** Normaliza o rótulo da quadra: "07" → "7", " a " → "A". */
export const normQuadra = (q: number | string) => {
  const s = String(q).trim().toUpperCase()
  return /^\d+$/.test(s) ? String(Number(s)) : s
}

/** "A-03", "12-05" */
export const lotId = (q: number | string, n: number) => `${normQuadra(q)}-${String(n).padStart(2, '0')}`
