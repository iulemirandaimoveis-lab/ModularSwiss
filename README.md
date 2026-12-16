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
- **Bougainville · Garanhuns-PE:** seção `src/components/Bougainville.tsx`, dados em `TYPOLOGIES`/`BOUGAINVILLE`
  (`src/data/content.ts`). Imagens em `public/images/bougainville/`, recortadas das pranchas comerciais (WebP).
  São **perspectivas ilustrativas** e o site as identifica como tal.
- **Pendências de conteúdo:** renders originais em alta resolução (os ambientes internos têm ~150 px de altura),
  validação das áreas/quantitativos de cada tipologia e SVG oficial do logotipo.

## Atelier — Quadrados e Chalés (`#chales`)

Experiência de configuração em 7 etapas, no estilo "build your own" de montadoras premium:
**Projeto → Silhueta → Envelope → Esquadrias → Tecnologia → Identidade → Ficha**.

| Recurso | Implementação |
|---|---|
| Empreendimento define lotes e metragem | `DEVELOPMENTS` em `src/data/chalets.ts` (mapa de cada empreendimento) |
| Duas linhas com as mesmas funções | `QUADRADO_MODELS` (tipologias Bougainville) e `CHALET_MODELS` (pranchas Linha Chalés) |
| Casa 100% paramétrica em 3D | `src/three/ChaletModel.tsx` — A-frame (pórticos MLC, oitões, mezanino) e volumes ortogonais (balanço, pátio em L, escalonado) |
| Coreografia de montagem + vista técnica explodida | camadas base → estrutura → envelope → cobertura, com etiquetas técnicas |
| Câmera cinematográfica por etapa | `Director` em `src/three/ChaletScene.tsx` (voo com arco, cede controle ao usuário) |
| Golden hour, blue hour e noite | céu em shader, reflexos com `Lightformer` locais (sem HDR externo) |
| Materiais procedurais com escala real | `src/three/chaletMaterials.ts` (UV em metros: ripado, stand-seam, pedra) |
| Branding do projeto | nome, cor de assinatura e monograma no totem 3D, na ficha e na UI |
| Preço, prazo e variação ao vivo | `chaletEstimate` em `src/lib/chalet.ts` |
| Link compartilhável validado | `?chale=` (cada campo é validado contra as listas; nada da URL é confiado) |
| Integração | a configuração segue anexada ao formulário de contato; as abas do Bougainville abrem o Atelier no modelo correspondente |

**Pendências do Atelier (validar antes do lançamento):**

- **Mapa oficial do Alto Bellevue**: lote-padrão e composições permitidas estão PROVISÓRIOS (`verified: false`, sinalizado na UI).
- **Linha Quadrados**: divisão térreo/superior e altura não constam nas pranchas (exibidas como "a validar").
- **Pranchas dos chalés**: há inconsistências de unidade ("pé-direito duplo ≈ 6,00 m²/5,80 m²" deveria ser m) e altura
  total do modelo 2 lotes aparece como 6,50 m e 7,50 m em pranchas diferentes (adotado 7,50 m).
- Todos os preços por m², opcionais e prazos do Atelier são ilustrativos.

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
