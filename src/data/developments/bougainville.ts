/* ------------------------------------------------------------------ */
/* Bougainville — Garanhuns · PE                                       */
/* Primeiro loteamento da operação Modular Swiss.                      */
/* Fonte: pranchas comerciais. Áreas aproximadas, sujeitas ao projeto  */
/* aprovado. Imagens são perspectivas ilustrativas.                    */
/* ------------------------------------------------------------------ */

import { gridBlock, rect } from './geometry'
import type { Development } from './types'

const IMG = '/images/empreendimentos/bougainville'

/*
 * Mapa ESQUEMÁTICO da Quadra A (entre as Ruas Projetadas 01, 02, 03 e 04),
 * reconstituído a partir da vista aérea comercial: 20 lotes de 10 × 20 m em
 * duas frentes. Substituir pelos polígonos da planta de parcelamento aprovada
 * (coordenadas em metros) e incluir as demais quadras quando liberadas.
 *
 * Status: todos "disponivel" até integração com o controle comercial.
 * Para reservar/vender um lote, informe a exceção em `status`, ex.: { 'A-07': 'reservado' }.
 */
const ST = 12 // largura de via (m)
const BLOCK_X = ST
const LOT_W = 10
const LOT_D = 20
const LOTS_PER_ROW = 10
const BLOCK_W = LOT_W * LOTS_PER_ROW
const W = BLOCK_W + ST * 2
const H = LOT_D * 2 + ST * 2

const lots = gridBlock({
  block: 'A',
  x: BLOCK_X,
  width: LOT_W,
  depth: LOT_D,
  count: LOTS_PER_ROW,
  rows: [
    { row: 'norte', street: 'Rua Projetada 01', y: ST, firstNumber: 1 },
    { row: 'sul', street: 'Rua Projetada 03', y: ST + LOT_D, firstNumber: 11 },
  ],
  status: {},
})

export const bougainville: Development = {
  slug: 'bougainville',
  name: 'Bougainville',
  city: 'Garanhuns',
  state: 'PE',
  nickname: 'A Suíça Pernambucana',
  claim: 'Mais que terrenos. Um legado para o futuro.',
  summary:
    'Três tipologias de residências em steel frame, desenhadas para o clima e a paisagem de Garanhuns, do lote padrão ao terreno de esquina.',
  status: 'pre-lancamento',
  phase: 'Fase 1 · Quadra A',
  focus: true,
  order: 1,
  address: 'Ruas Projetadas 01 a 04',
  optionals: ['Automação residencial', 'Energia solar (opcional)', 'Captação de água da chuva (opcional)'],
  media: {
    hero: { src: `${IMG}/quadra.webp`, alt: 'Vista aérea noturna da quadra entre as Ruas Projetadas 01, 02, 03 e 04, com residências Modular Swiss e coberturas solares', w: 1090, h: 635 },
    implantation: { src: `${IMG}/implantacao.webp`, alt: 'Vista aérea da Rua Projetada 03 com as três tipologias implantadas lado a lado: terreno padrão, duplo e de esquina', w: 1030, h: 303 },
    block: { src: `${IMG}/quadra.webp`, alt: 'Vista aérea noturna da quadra entre as Ruas Projetadas 01, 02, 03 e 04, com residências Modular Swiss e coberturas solares', w: 1090, h: 635 },
  },
  map: {
    viewBox: [0, 0, W, H],
    source: 'esquematico',
    units: 'm',
    // sem `geo` e sem `north`: orientação ainda não levantada — o mapa não exibe norte
    note: 'Mapa esquemático da Quadra A. Lotes, dimensões e disponibilidade são confirmados pelo comercial e pela planta de parcelamento aprovada.',
    streets: [
      { name: 'Rua Projetada 01', shape: rect(0, 0, W, ST), label: { at: [W / 2, ST / 2] } },
      { name: 'Rua Projetada 03', shape: rect(0, H - ST, W, ST), label: { at: [W / 2, H - ST / 2] } },
      { name: 'Rua Projetada 04', shape: rect(0, 0, ST, H), label: { at: [ST / 2, H / 2], rotate: -90 } },
      { name: 'Rua Projetada 02', shape: rect(W - ST, 0, ST, H), label: { at: [W - ST / 2, H / 2], rotate: 90 } },
    ],
    lots,
  },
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
      fit: { lots: 1 },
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
      fit: { lots: 2 },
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
      fit: { lots: 4, corner: true },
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
