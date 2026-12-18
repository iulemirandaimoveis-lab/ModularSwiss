/* ------------------------------------------------------------------ */
/* Alto Bellevue — Garanhuns · PE                                      */
/* Condomínio fechado de lotes residenciais às margens da BR-423.      */
/* Fonte: planta de parcelamento (prancha 07, dez/2024, escala 1:1000) */
/* e perspectivas do material do incorporador (ilustrativas).          */
/* ------------------------------------------------------------------ */

import type { Development } from './types'

const IMG = '/images/empreendimentos/alto-bellevue'

export const altoBellevue: Development = {
  slug: 'alto-bellevue',
  name: 'Alto Bellevue',
  city: 'Garanhuns',
  state: 'PE',
  kind: 'Condomínio fechado',
  nickname: 'Condomínio de lotes',
  claim: 'Um condomínio fechado na serra, com 383 lotes e lazer completo.',
  summary:
    'Lotes de cerca de 290 a 900 m² em 16 quadras, com portaria, piscinas com borda infinita e áreas verdes. A Modular Swiss constrói no lote escolhido qualquer projeto das Linhas Chalés e Quadrados, somando lotes vizinhos para os maiores.',
  status: 'pre-lancamento',
  order: 2,
  address: 'Fazenda Bela Vista · BR-423 · Garanhuns · PE',
  optionals: [
    'Coleção completa: Linhas Chalés e Quadrados',
    'Encaixe do projeto conferido no lote escolhido',
    'Estudo de viabilidade e orçamento pelo site',
    'Energia solar (opcional)',
    'Captação de água da chuva (opcional)',
  ],
  facts: [
    { label: 'Lotes residenciais', value: '383' },
    { label: 'Quadras', value: '16 (A a P)' },
    { label: 'Área do terreno', value: '≈ 24,4 ha' },
    { label: 'Área de lotes', value: '143.141,91 m² · 58,74%' },
    { label: 'Área verde', value: '37.021,22 m² · 15,19%' },
    { label: 'Lote mediano', value: '≈ 360 m² · 14 × 25 m' },
  ],
  amenities: {
    title: 'Lazer do condomínio',
    items: [
      'Pórtico e guarita',
      'Piscina coberta aquecida com borda infinita',
      'Piscina descoberta com borda infinita',
      'Espaço gourmet e grill',
      'Salão de festas (200 pessoas)',
      'Academia',
      'Coworking',
      'Quadra poliesportiva, society e de areia',
      'Capela',
      'Marco, mirante e fire pit',
      'Pista de cooper',
    ],
    gallery: [
      { src: `${IMG}/portaria.webp`, alt: 'Portaria e acesso de moradores', w: 1100, h: 619 },
      { src: `${IMG}/piscina-borda-infinita.webp`, alt: 'Piscina descoberta com borda infinita', w: 900, h: 506 },
      { src: `${IMG}/piscina.webp`, alt: 'Deck da piscina', w: 900, h: 506 },
      { src: `${IMG}/espaco-gourmet.webp`, alt: 'Espaço gourmet', w: 900, h: 506 },
      { src: `${IMG}/salao-de-festas.webp`, alt: 'Salão de festas', w: 900, h: 506 },
      { src: `${IMG}/academia.webp`, alt: 'Academia', w: 900, h: 507 },
      { src: `${IMG}/coworking.webp`, alt: 'Coworking', w: 836, h: 836 },
      { src: `${IMG}/brinquedoteca.webp`, alt: 'Brinquedoteca', w: 900, h: 506 },
      { src: `${IMG}/espaco-pet.webp`, alt: 'Espaço pet', w: 900, h: 507 },
      { src: `${IMG}/mirante.webp`, alt: 'Mirante e jardins', w: 900, h: 507 },
      { src: `${IMG}/capela.webp`, alt: 'Capela', w: 699, h: 874 },
    ],
  },
  media: {
    hero: { src: `${IMG}/aerea.webp`, alt: 'Perspectiva aérea do Condomínio Alto Bellevue com as residências entre a mata', w: 1440, h: 810 },
    block: { src: `${IMG}/situacao.webp`, alt: 'Situação urbana: a gleba do Alto Bellevue (em vermelho) junto ao entroncamento da BR-423', w: 900, h: 504 },
    implantation: { src: `${IMG}/portico.webp`, alt: 'Pórtico de acesso com o letreiro Alto Bellevue', w: 900, h: 507 },
  },
  plan: {
    src: '/data/alto-bellevue-lotes.json',
    source: 'Planta de parcelamento, prancha 07 (AutoCAD, dez/2024), escala 1:1000',
    status: 'reconstruida',
  },
  inventory: import.meta.env.VITE_INVENTORY_ALTO_BELLEVUE ? { src: import.meta.env.VITE_INVENTORY_ALTO_BELLEVUE } : undefined,
  typologies: [],
  disclaimer:
    'Perspectivas ilustrativas do material do incorporador. Planta de parcelamento sem topografia: áreas e medidas extraídas da prancha, sujeitas ao projeto aprovado e registrado. Lotes e lazer conforme memorial do condomínio; a residência é projeto Modular Swiss contratado à parte.',
}
