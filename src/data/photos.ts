import type { ChaletModel } from './chalets'

/** Fotografia de cada modelo: renders da Linha Chalés e fachadas do Bougainvillea (Linha Quadrados). */
export const MODEL_PHOTO: Record<ChaletModel['id'], { src: string; small: string; alt: string }> = {
  refugio: { src: '/images/chales/chale-refugio.webp', small: '/images/chales/chale-refugio-640.webp', alt: 'Chalé Refúgio ao entardecer: fachada em A de vidro e madeira, chaminé de pedra e piscina elevada' },
  ampliado: { src: '/images/chales/chale-ampliado.webp', small: '/images/chales/chale-ampliado-640.webp', alt: 'Chalé Ampliado: volume central em A com pé-direito duplo, alas laterais e piscina' },
  resort: { src: '/images/chales/chale-resort.webp', small: '/images/chales/chale-resort-640.webp', alt: 'Chalé Resort em quatro lotes: volume em A, alas envidraçadas, fogo de chão e piscina de borda infinita' },
  'q-padrao': { src: '/images/empreendimentos/bougainville/padrao-fachada.webp', small: '/images/empreendimentos/bougainville/padrao-fachada.webp', alt: 'Residência Padrão em dois pavimentos, steel frame com revestimento grafite, madeira e pedra' },
  'q-dupla': { src: '/images/empreendimentos/bougainville/dupla-fachada.webp', small: '/images/empreendimentos/bougainville/dupla-fachada.webp', alt: 'Residência Dupla com volume superior em balanço e garagem para três carros' },
  'q-esquina': { src: '/images/empreendimentos/bougainville/esquina-fachada.webp', small: '/images/empreendimentos/bougainville/esquina-fachada.webp', alt: 'Residência Esquina em quatro lotes, com piscina e paisagismo' },
}
