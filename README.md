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

## Portal do cliente (`#/cliente`)

Demonstração da área logada em que o comprador acompanha a própria obra. Acesso pelo botão **Minha obra** no menu.
Código em `src/portal/`, carregado em chunk separado (não pesa no site institucional).

| Área | O que mostra |
|---|---|
| Visão geral | **Gêmeo digital 3D**: cada módulo assume o estado do dia (em projeto, na fábrica, em transporte, montado); linha do tempo arrastável reconstrói a obra; % executado × previsto, próximo marco, feed ao vivo, cronograma |
| Evolução da obra | Comparador projeto × canteiro, diário de obra, vistoria técnica com tolerâncias, agendamento de visita |
| Monitoramento | Câmera com detecções de segurança (EPI, pessoas em altura), 6 sensores IoT com leitura contínua, clima com janela de içamento, rota fábrica → canteiro, rastreamento RFID por módulo |
| Documentos | Contratos, projetos, licenças e laudos com selo SHA-256, filtro e busca, fluxo de assinatura |
| Financeiro | Pagamentos liberados por marco físico vistoriado; pago × executado |
| Copiloto | Assistente que responde sobre prazo, módulos, pagamentos e mudanças, citando as fontes |

**Todos os dados são fictícios** (`src/portal/data.ts`) e o portal sinaliza isso na interface. Para produção, `data.ts`
vira uma camada de API: ERP de obra (cronograma/medições), MES da fábrica e RFID (módulos), gateway IoT (sensores),
VMS com visão computacional (câmeras), GED com assinatura ICP-Brasil/gov.br (documentos) e LLM com RAG somente-leitura (copiloto).
O login é simulado: em produção, gov.br/OIDC com MFA e autorização por contrato.

## Marca e empreendimento

- **Identidade:** paleta oficial (`#1A1D1F` grafite, `#4B4F52`, `#A6AAAD` prata, `#2E4B3F` verde-floresta, `#B71C1C` vermelho suíço)
  em `src/index.css`. O verde é o destaque; o vermelho fica restrito à cruz suíça, ao foco e aos erros.
  O logotipo em `src/components/Primitives.tsx` (`LogoMark`) é uma **vetorização de referência**: substituir pelo SVG oficial.
- **Bougainville · Garanhuns-PE:** seção `src/components/Bougainville.tsx`, dados em `TYPOLOGIES`/`BOUGAINVILLE`
  (`src/data/content.ts`). Imagens em `public/images/bougainville/`, recortadas das pranchas comerciais (WebP).
  São **perspectivas ilustrativas** e o site as identifica como tal.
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
