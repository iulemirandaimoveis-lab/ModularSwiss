/**
 * Fonte única da navegação: mesma ordem das seções em App.tsx.
 * `nav: false` aparece só no rodapé (o menu principal fica com no máximo 7 destinos — lei de Hick).
 */
export const SECTIONS = [
  { href: '#empreendimentos', label: 'Empreendimentos', nav: true },
  { href: '#colecao', label: 'Coleção', nav: true },
  { href: '#configurador', label: 'Configurador', nav: true },
  { href: '#processo', label: 'Processo', nav: true },
  { href: '#tecnologia', label: 'Engenharia', nav: false },
  { href: '#investidores', label: 'Incorporadores', nav: true },
  { href: '#gestao', label: 'Host OS', nav: true },
  { href: '#faq', label: 'FAQ', nav: true },
] as const

export const NAV_LINKS = SECTIONS.filter((s) => s.nav)
