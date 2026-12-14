export const SITE = {
  name: 'Modular Swiss',
  email: import.meta.env.VITE_CONTACT_EMAIL || 'contato@modularswiss.com.br',
  whatsapp: (import.meta.env.VITE_WHATSAPP || '').replace(/\D/g, ''),
  formEndpoint: import.meta.env.VITE_FORM_ENDPOINT || '',
}

export const brl = (v: number) =>
  v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 })

export const compactBrl = (v: number) =>
  v >= 1_000_000
    ? `R$ ${(v / 1_000_000).toLocaleString('pt-BR', { maximumFractionDigits: 2 })} mi`
    : `R$ ${Math.round(v / 1000).toLocaleString('pt-BR')} mil`
