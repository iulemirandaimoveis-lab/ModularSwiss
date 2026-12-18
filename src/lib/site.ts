export const SITE = {
  name: 'Modular Swiss',
  email: import.meta.env.VITE_CONTACT_EMAIL || 'contato@modularswiss.com.br',
  // comercial: variável de ambiente na Vercel; sem ela, o número da operação
  whatsapp: (import.meta.env.VITE_WHATSAPP || '5581986141487').replace(/\D/g, ''),
  formEndpoint: import.meta.env.VITE_FORM_ENDPOINT || '',
}

export const brl = (v: number) =>
  v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 })

export const compactBrl = (v: number) =>
  v >= 1_000_000
    ? `R$ ${(v / 1_000_000).toLocaleString('pt-BR', { maximumFractionDigits: 2 })} mi`
    : `R$ ${Math.round(v / 1000).toLocaleString('pt-BR')} mil`
