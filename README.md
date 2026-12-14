# Modular Swiss — site institucional e configurador 3D

Landing page de alto padrão para uma marca de **arquitetura modular** (residencial, hospitalidade e incorporação),
com configurador 3D em tempo real e captação qualificada de leads.

## Destaques

| Recurso | Implementação |
|---|---|
| Hero 3D com coreografia de montagem dos módulos | React Three Fiber + drei, câmera isométrica ortográfica |
| Configurador: módulos, fachada, pavimentos (com balanço estrutural) | Store sem dependências (`useSyncExternalStore`) compartilhada entre 3D, UI e formulário |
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
- **Empreendimentos (loteamentos):** a operação é orientada a dados em `src/data/developments/`.
  O **Bougainville · Garanhuns-PE** (`bougainville.ts`) é o empreendimento em foco (`focus: true`).
  Imagens em `public/images/empreendimentos/<slug>/`. São **perspectivas ilustrativas** e o site as identifica como tal.
- **Pendências de conteúdo:** renders originais em alta resolução (os ambientes internos têm ~150 px de altura),
  validação das áreas/quantitativos de cada tipologia, SVG oficial do logotipo e **planta de parcelamento do
  Bougainville** (o mapa atual da Quadra A é esquemático, reconstituído da vista aérea).

## Como adicionar um loteamento

1. Copie `src/data/developments/bougainville.ts` para `src/data/developments/<slug>.ts` e ajuste os dados:
   status operacional (`prospeccao` → `pre-lancamento` → `lancamento` → `em-obras` → `entregue`), fase, tipologias e mídia.
2. Coloque as imagens em `public/images/empreendimentos/<slug>/` (WebP).
3. Mapa de lotes (`map`, opcional): para quadras em grade use `gridBlock()`; para quadras irregulares informe o
   polígono de cada lote (`shape`, **em metros, nunca em pixels**) direto da planta de parcelamento.
   `source: 'planta-aprovada'` remove o selo de "mapa esquemático". Preencha `geo` (origem WGS84, rotação e fonte) e
   `north` **somente** a partir de levantamento topográfico: a rosa dos ventos só aparece quando `north` existe.
4. Registre o objeto em `DEVELOPMENTS` (`src/data/developments/index.ts`).

Com isso o site exibe automaticamente: seletor de empreendimentos (a partir de 2), card no portfólio, mapa de lotes
com filtro "onde cabe" por tipologia e o empreendimento no formulário de contato.

**Regras de implantação:** cada tipologia declara `fit: { lots, corner? }` — quantos lotes contíguos da mesma frente
ocupa e se exige esquina. O cálculo está em `src/lib/lots.ts`.

**Disponibilidade de lotes:** hoje é estática (`status` por lote). Para venda real, a fonte da verdade deve ser o
controle comercial (planilha/CRM) — o próximo passo é carregar os status via endpoint em vez de editar o código.

**Deep links:** `#<slug>` abre o empreendimento; `#<slug>-lotes` vai direto ao mapa.

## Rodando

```bash
npm install
npm run dev        # desenvolvimento
npm run build      # typecheck + build de produção em dist/
npm run lint
npm test           # testes unitários (regras de lotes e estimativa)
npm run test:e2e   # Playwright: jornadas P0/P1 + acessibilidade (axe) em desktop e mobile
npm run check      # lint + typecheck + unit + build (o mesmo que o CI roda)
```

## Qualidade

- **Critérios de aceite:** build, lint e typecheck limpos; jornadas P0 cobertas por E2E; zero violações
  *serious/critical* do axe (WCAG 2.2 AA); sem rolagem horizontal no mobile.
- **CI:** `.github/workflows/ci.yml` roda as duas suítes em todo PR.
- **Auditoria:** `docs/auditoria-2026-12.md` registra baseline, achados, correções e riscos abertos.
- **Leads:** o payload do formulário inclui empreendimento, lotes, tipologia e origem (UTM, gclid/fbclid, referrer,
  página de entrada).
- **Links compartilháveis do mapa:** `/?empreendimento=bougainville&tipologia=dupla&lote=A-15#bougainville-lotes`.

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
