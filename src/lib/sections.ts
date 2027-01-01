/**
 * Fonte única da navegação: mesma ordem das seções em App.tsx, que segue a decisão de compra da casa
 * (projetos → onde construir → configurador → como é feita → dúvidas → contato).
 */
export const SECTIONS = [
  { href: '#colecao', label: 'Projetos' },
  { href: '#empreendimentos', label: 'Onde construir' },
  { href: '#configurador', label: 'Configurador' },
  { href: '#processo', label: 'Como é feita' },
  { href: '#faq', label: 'FAQ' },
] as const

/** Páginas por público: incorporador e dono de casa de renda não dividem a home com o comprador da casa. */
export const AUDIENCE_PAGES = [
  { href: '/incorporadores/', label: 'Para incorporadores', text: 'Obra mais rápida e preço fechado para loteamentos, condomínios e pousadas.' },
  { href: '/host/', label: 'Casa de renda', text: 'O Host OS vende em todos os canais, paga as contas e presta contas no app.' },
] as const

/** na home a seção é âncora local; nas páginas por público, volta para a home */
export const sectionHref = (hash: string) =>
  typeof window === 'undefined' || window.location.pathname === '/' ? hash : `/${hash}`

/** seções que viraram página: links já enviados a clientes continuam valendo */
export const MOVED: Record<string, string> = { '#investidores': '/incorporadores/', '#gestao': '/host/' }

/** redireciona âncoras antigas para a página nova, na abertura e quando o hash muda */
export function redirectMoved() {
  const go = () => {
    const to = MOVED[window.location.hash]
    if (to && window.location.pathname === '/') window.location.replace(to + window.location.search)
  }
  go()
  window.addEventListener('hashchange', go)
}
