/* ------------------------------------------------------------------ */
/* Bougainvillea — Garanhuns · PE                                       */
/* Primeiro loteamento da operação Modular Swiss.                      */
/* Fonte: pranchas comerciais. Áreas aproximadas, sujeitas ao projeto  */
/* aprovado. Imagens são perspectivas ilustrativas.                    */
/* ------------------------------------------------------------------ */

import type { Development } from './types'

const IMG = '/images/empreendimentos/bougainville'

export const bougainville: Development = {
  slug: 'bougainville',
  name: 'Bougainvillea',
  city: 'Garanhuns',
  state: 'PE',
  kind: 'Loteamento aberto',
  nickname: 'A Suíça Pernambucana',
  claim: 'Mais que terrenos. Um legado para o futuro.',
  summary:
    'Linhas Chalés e Quadrados em 1, 2 ou 4 lotes de 10 × 20 m, desenhadas para o clima e a paisagem de Garanhuns.',
  status: 'pre-lancamento',
  phase: 'Fase 1',
  focus: true,
  order: 1,
  address: 'Garanhuns · PE',
  optionals: ['Automação residencial', 'Energia solar (opcional)', 'Captação de água da chuva (opcional)'],
  media: {
    hero: { src: `${IMG}/quadra.webp`, alt: 'Vista aérea noturna da quadra entre as Ruas Projetadas 01, 02, 03 e 04, com residências Modular Swiss e coberturas solares', w: 1090, h: 635 },
    implantation: { src: `${IMG}/implantacao.webp`, alt: 'Vista aérea da Rua Projetada 03 com as residências da Linha Quadrados implantadas lado a lado em 1, 2 e 4 lotes', w: 1030, h: 303 },
    block: { src: `${IMG}/quadra.webp`, alt: 'Vista aérea noturna da quadra entre as Ruas Projetadas 01, 02, 03 e 04, com residências Modular Swiss e coberturas solares', w: 1090, h: 635 },
  },
  plan: {
    src: '/data/bougainville-lotes.json',
    source: 'Planta topográfica (AutoCAD, 2017), escala 1:2000',
    status: 'reconstruida',
  },
  // disponibilidade: planilha do comercial publicada como CSV (variável de ambiente na Vercel)
  inventory: import.meta.env.VITE_INVENTORY_BOUGAINVILLE ? { src: import.meta.env.VITE_INVENTORY_BOUGAINVILLE } : undefined,
  typologies: [
    {
      id: 'padrao',
      code: '01',
      name: 'Residência Padrão',
      lot: '1 lote',
      lotArea: 200,
      builtArea: 128,
      bedrooms: '3 dormitórios',
      baths: 3,
      parking: 2,
      highlights: ['Living integrado', 'Área gourmet', 'Piscina privativa', 'Jardim'],
      cover: { src: `${IMG}/padrao-fachada.webp`, alt: 'Fachada da Residência Padrão em dois pavimentos, steel frame com revestimento grafite, madeira e pedra', w: 993, h: 550 },
      thumb: { src: `${IMG}/tip-padrao.webp`, alt: 'Residência Padrão, vista frontal', w: 372, h: 326 },
      gallery: [
        { src: `${IMG}/padrao-gourmet.webp`, alt: 'Área gourmet e piscina', w: 312, h: 156 },
        { src: `${IMG}/padrao-living.webp`, alt: 'Living integrado', w: 348, h: 156 },
        { src: `${IMG}/padrao-suite.webp`, alt: 'Suíte master', w: 297, h: 156 },
      ],
    },
    {
      id: 'dupla',
      code: '02',
      name: 'Residência Dupla',
      lot: '2 lotes',
      lotArea: 400,
      builtArea: 265,
      bedrooms: '4 suítes',
      baths: 5,
      parking: 3,
      highlights: ['Piscina privativa', 'Área gourmet', 'Home office', 'Jardim amplo'],
      cover: { src: `${IMG}/dupla-fachada.webp`, alt: 'Fachada da Residência Dupla com garagem para três carros e volume superior em balanço', w: 796, h: 428 },
      thumb: { src: `${IMG}/tip-dupla.webp`, alt: 'Residência Dupla, vista do jardim e piscina', w: 521, h: 326 },
      gallery: [
        { src: `${IMG}/dupla-living.webp`, alt: 'Living integrado à piscina', w: 490, h: 175 },
        { src: `${IMG}/dupla-gourmet.webp`, alt: 'Área gourmet', w: 296, h: 175 },
        { src: `${IMG}/dupla-suite.webp`, alt: 'Suíte master', w: 250, h: 158 },
        { src: `${IMG}/dupla-piscina.webp`, alt: 'Piscina privativa', w: 298, h: 158 },
        { src: `${IMG}/dupla-office.webp`, alt: 'Home office', w: 233, h: 158 },
      ],
    },
    {
      id: 'esquina',
      code: '03',
      name: 'Residência Esquina',
      lot: '4 lotes · esquina',
      lotArea: 800,
      builtArea: 420,
      bedrooms: '5 suítes',
      baths: 6,
      parking: 4,
      highlights: ['Piscina privativa', 'Espaço wellness', 'Adega', 'Jardim integrado'],
      cover: { src: `${IMG}/esquina-fachada.webp`, alt: 'Residência Esquina em terreno de quatro lotes, com piscina, paisagismo e totem Modular Swiss', w: 1020, h: 428 },
      thumb: { src: `${IMG}/tip-esquina.webp`, alt: 'Residência Esquina, vista aérea', w: 636, h: 326 },
      gallery: [
        { src: `${IMG}/esquina-gourmet.webp`, alt: 'Área gourmet e piscina', w: 322, h: 147 },
        { src: `${IMG}/esquina-living.webp`, alt: 'Living com lareira', w: 308, h: 147 },
        { src: `${IMG}/esquina-cozinha.webp`, alt: 'Cozinha gourmet', w: 309, h: 147 },
        { src: `${IMG}/esquina-suite.webp`, alt: 'Suíte master', w: 274, h: 147 },
        { src: `${IMG}/esquina-wellness.webp`, alt: 'Espaço wellness', w: 311, h: 147 },
        { src: `${IMG}/esquina-aerea.webp`, alt: 'Implantação na esquina das Ruas Projetadas 02 e 03', w: 490, h: 272 },
      ],
    },
  ],
  disclaimer:
    'Imagens meramente ilustrativas. Mobiliário, paisagismo e veículos são sugestões de decoração. Áreas aproximadas, sujeitas ao projeto aprovado e à disponibilidade de lotes.',
}
