# Modular Swiss — site institucional e configurador 3D

Landing page de alto padrão para uma marca de **arquitetura modular** (residencial, hospitalidade e incorporação),
com configurador 3D em tempo real e captação qualificada de leads.

## Destaques

| Recurso | Implementação |
|---|---|
| Hero 3D com coreografia de montagem dos módulos | React Three Fiber + drei, câmera isométrica ortográfica |
| Configurador: módulos, fachada, pavimentos (com balanço estrutural) | Store sem dependências (`useSyncExternalStore`) compartilhada entre 3D, UI e formulário |
| Motor de implantação fiel às perspectivas do Bougainville | `layoutMassing()` em `src/lib/configurator.ts`: barras equilibradas (≤13,5 m), bloco íntimo em balanço sobre o carport, varandas com guarda-corpo de vidro, piscina, lote e paisagismo |
| Planta real do loteamento: escolha de 1 a 4 lotes confrontantes | `public/data/bougainville-lotes.json` (3.609 lotes, 126 quadras, gerado da planta topográfica em AutoCAD, 1:2000) + `src/components/LotPicker.tsx` (SVG com zoom/pinça, busca por quadra/lote) |
| Implantação no lote real | Testada/profundidade do terreno limitam as barras; recuos de estudo (`LOT_SETBACKS`), taxa de ocupação, coeficiente de aproveitamento e alerta quando o programa não cabe |
| Render realista sem assets externos | Câmera em perspectiva com enquadramento automático, sol de fim de tarde, reflexos procedurais (`Lightformer`), texturas de pedra/ripado/deck geradas em canvas (`src/three/textures.ts`) |
| Área, faixa de investimento e prazo recalculados ao vivo | `src/lib/configurator.ts` |
| Tipografia cinética, scroll horizontal fixado, contadores, transições | Motion (`motion/react`) + Lenis (smooth scroll) |
| Gráfico de caixa para incorporadores | SVG animado, sem biblioteca de chart |
| Formulário com validação, LGPD e anexo da configuração | POST para endpoint, WhatsApp ou e-mail (fallback em cascata) |
| Performance | 3D em chunk sob demanda, montado só perto da viewport; fontes self-hosted |
| Acessibilidade | `prefers-reduced-motion`, fallback sem WebGL, foco visível, skip link, `aria-*` |

**Stack:** Vite 8 · React 19 · TypeScript · Tailwind CSS 4 · three.js / R3F 9 / drei 10 · Motion 12 · Lenis.

## Marca e empreendimento

- **Identidade:** paleta oficial (`#1A1D1F` grafite, `#4B4F52`, `#A6AAAD` prata, `#2E4B3F` verde-floresta, `#B71C1C` vermelho suíço)
  em `src/index.css`. O verde é o destaque; o vermelho fica restrito à cruz suíça, ao foco e aos erros.
  O logotipo em `src/components/Primitives.tsx` (`LogoMark`) é uma **vetorização de referência**: substituir pelo SVG oficial.
- **Bougainville · Garanhuns-PE:** seção `src/components/Bougainville.tsx`, dados em `TYPOLOGIES`/`BOUGAINVILLE`
  (`src/data/content.ts`). Imagens em `public/images/bougainville/`, recortadas das pranchas comerciais (WebP).
  São **perspectivas ilustrativas** e o site as identifica como tal.
- **Planta do loteamento:** polígonos reconstruídos automaticamente do PDF da planta topográfica (divisas traçadas em ~72% dos lotes,
  estimadas pela numeração nos demais). Áreas ±3%. Antes de uso comercial: validar com a planta registrada, confirmar recuos
  reais (Código de Obras de Garanhuns / regulamento do loteamento) e integrar a disponibilidade de cada lote.
- **Pendências de conteúdo:** renders originais em alta resolução (os ambientes internos têm ~150 px de altura),
  validação das áreas/quantitativos de cada tipologia e SVG oficial do logotipo.

## Rodando

```bash
npm install
npm run dev        # desenvolvimento
npm run build      # typecheck + build de produção em dist/
npm run lint
```

## Configuração

Copie `.env.example` para `.env` e preencha:

- `VITE_FORM_ENDPOINT` — recebe `POST` JSON do formulário (Formspree, Make, n8n, CRM).
- `VITE_WHATSAPP` — número comercial (só dígitos, com DDI). Usado se não houver endpoint.
- `VITE_CONTACT_EMAIL` — fallback final via `mailto:`.

## Conteúdo e números

Todo o texto, módulos, acabamentos, preços por m², modelos e FAQ estão em `src/data/content.ts`.
**Os valores comerciais são ilustrativos** e precisam ser validados pelo time técnico/comercial antes do
lançamento — o site já sinaliza isso ao usuário nos pontos em que aparecem.

## Deploy

Build estático (`dist/`). Compatível com Vercel, Netlify ou Cloudflare Pages sem configuração adicional.
Antes de publicar: definir domínio, adicionar `canonical`/`og:url` absolutos em `index.html` e `sitemap.xml`.
