# Modular Swiss — site institucional e configurador 3D

Landing page de alto padrão para uma marca de **arquitetura modular** (residencial, hospitalidade e incorporação),
com configurador 3D em tempo real e captação qualificada de leads.

## Destaques

| Recurso | Implementação |
|---|---|
| Hero 3D: o chalé da Linha Chalés se monta peça a peça, abre em vista explodida e alterna modelo e luz, com HUD de obra sincronizado | React Three Fiber + drei (mesmo motor do configurador), câmera cinematográfica sem OrbitControls |
| Render de padrão engine (baseline Unity URP / Unreal) | Sobre o palco fotográfico: AO (N8AO), bloom HDR (LEDs e interiores acesos), ACES, vinheta e SMAA — `src/three/PostFX.tsx`, `Stage.tsx` |
| Ambiência Dia · Entardecer · Noite | Controle no palco do configurador; presets em `src/three/atmosphere.ts` (Entardecer = luz calibrada original), transição interpolada; fora do orçamento, URL e lead |
| Qualidade adaptativa | `PerformanceMonitor` rebaixa DPR/AO em GPU fraca; móvel começa no perfil econômico |
| Configurador: módulos, fachada, pavimentos (com balanço estrutural) | Store sem dependências (`useSyncExternalStore`) compartilhada entre 3D, UI e formulário |
| Motor de implantação fiel às perspectivas do Bougainvillea | `layoutMassing()` em `src/lib/configurator.ts`: barras equilibradas (≤13,5 m), bloco íntimo em balanço sobre o carport, varandas com guarda-corpo de vidro, piscina, lote e paisagismo |
| Planta real do loteamento: escolha de 1 a 4 lotes confrontantes | `public/data/bougainville-lotes.json` (3.609 lotes, 126 quadras, gerado da planta topográfica em AutoCAD, 1:2000) + `src/components/LotPicker.tsx` (SVG com zoom/pinça, busca por quadra/lote) |
| Implantação no lote real | Testada/profundidade do terreno limitam as barras; recuos de estudo (`LOT_SETBACKS`), taxa de ocupação, coeficiente de aproveitamento e alerta quando o programa não cabe |
| Render realista sem assets externos | Câmera em perspectiva com enquadramento automático, sol de fim de tarde, reflexos procedurais (`Lightformer`), texturas de pedra/ripado/deck geradas em canvas (`src/three/textures.ts`) |
| Área, faixa de investimento e prazo recalculados ao vivo | `src/lib/configurator.ts` |
| Tipografia cinética, scroll horizontal fixado, contadores, transições | Motion (`motion/react`) + Lenis (smooth scroll) |
| Gráfico de caixa para incorporadores | SVG animado, sem biblioteca de chart |
| Formulário com validação, LGPD e anexo da configuração | POST para endpoint, WhatsApp ou e-mail (fallback em cascata) |
| Performance | 3D em chunk sob demanda, montado só perto da viewport; pós-processamento (≈75 kB gz) carregado após o 1º frame e AO (≈106 kB gz) só no configurador em perfil alto; fontes self-hosted |
| Acessibilidade | `prefers-reduced-motion`, fallback sem WebGL, foco visível, skip link, `aria-*` |

**Stack:** Vite 8 · React 19 · TypeScript · Tailwind CSS 4 · three.js / R3F 9 / drei 10 · Motion 12 · Lenis.

## Minha obra · área do cliente (`/obra/`)

Demonstração da área logada em que o comprador acompanha a própria obra. Acesso pelo botão **Minha obra** no menu.
Página própria (`obra/index.html` → `src/obra/`), com bundle independente, como o Host OS em `/portal/`. Abas por hash (`/obra/#/monitor`). Fora do índice via `robots.txt`.

| Área | O que mostra |
|---|---|
| Visão geral | **Gêmeo digital 3D**: cada módulo assume o estado do dia (em projeto, na fábrica, em transporte, montado); linha do tempo arrastável reconstrói a obra; % executado × previsto, próximo marco, feed ao vivo, cronograma |
| Evolução da obra | Comparador projeto × canteiro, diário de obra, vistoria técnica com tolerâncias, agendamento de visita |
| Monitoramento | Câmera com detecções de segurança (EPI, pessoas em altura), 6 sensores IoT com leitura contínua, clima com janela de içamento, rota fábrica → canteiro, rastreamento RFID por módulo |
| Documentos | Contratos, projetos, licenças e laudos com selo SHA-256, filtro e busca, fluxo de assinatura |
| Financeiro | Pagamentos liberados por marco físico vistoriado; pago × executado |
| Copiloto | Assistente que responde sobre prazo, módulos, pagamentos e mudanças, citando as fontes |

**Todos os dados são fictícios** (`src/obra/data.ts`) e o portal sinaliza isso na interface. Para produção, `data.ts`
vira uma camada de API: ERP de obra (cronograma/medições), MES da fábrica e RFID (módulos), gateway IoT (sensores),
VMS com visão computacional (câmeras), GED com assinatura ICP-Brasil/gov.br (documentos) e LLM com RAG somente-leitura (copiloto).
O login é simulado: em produção, gov.br/OIDC com MFA e autorização por contrato.

## Marca e empreendimento

- **Identidade:** paleta oficial (`#1A1D1F` grafite, `#4B4F52`, `#A6AAAD` prata, `#2E4B3F` verde-floresta, `#B71C1C` vermelho suíço)
  em `src/index.css`. O verde é o destaque; o vermelho fica restrito à cruz suíça, ao foco e aos erros.
  O logotipo em `src/components/Primitives.tsx` (`LogoMark`) é uma **vetorização de referência**: substituir pelo SVG oficial.
- **Empreendimentos (loteamentos):** a operação é orientada a dados em `src/data/developments/`.
  O **Bougainvillea · Garanhuns-PE** (`bougainville.ts`) é o empreendimento em foco (`focus: true`).
  Imagens em `public/images/empreendimentos/<slug>/`. São **perspectivas ilustrativas** e o site as identifica como tal.
- **Planta do loteamento:** polígonos reconstruídos automaticamente do PDF da planta topográfica (divisas traçadas em ~72% dos lotes,
  estimadas pela numeração nos demais). Áreas ±3%. Antes de uso comercial: validar com a planta registrada, confirmar recuos
  reais (Código de Obras de Garanhuns / regulamento do loteamento) e integrar a disponibilidade de cada lote.
- **Pendências de conteúdo:** renders originais em alta resolução (os ambientes internos têm ~150 px de altura),
  validação das áreas/quantitativos de cada tipologia, SVG oficial do logotipo e conferência da planta reconstruída
  contra a **planta registrada** do Bougainvillea.

## Como adicionar um loteamento

1. Copie `src/data/developments/bougainville.ts` para `src/data/developments/<slug>.ts` e ajuste os dados:
   status operacional (`prospeccao` → `pre-lancamento` → `lancamento` → `em-obras` → `entregue`), fase, tipologias e mídia.
2. Coloque as imagens em `public/images/empreendimentos/<slug>/` (WebP).
3. Planta de lotes (`plan`, opcional): gere `public/data/<slug>-lotes.json` no mesmo formato de
   `bougainville-lotes.json` (polígonos **em metros, nunca em pixels**, `units: "m"`, ids únicos) e informe
   `plan: { src, source, status }`. Use `status: 'registrada'` somente quando a geometria vier da planta registrada;
   `'reconstruida'` mantém o aviso de que as áreas são aproximadas.
4. Registre o objeto em `DEVELOPMENTS` (`src/data/developments/index.ts`).

Com isso o site exibe automaticamente: seletor de empreendimentos (a partir de 2), card no portfólio, bloco
"Planta do loteamento" com acesso ao seletor de lotes e o empreendimento no formulário de contato.
O seletor de lotes do configurador lê a planta do empreendimento em foco (`FOCUS_DEVELOPMENT.plan.src`).

**Regras de lotes:** a combinação de lotes vizinhos e o cálculo de frente/área estão em `src/lib/lots.ts`.
Dois lotes só são considerados vizinhos quando compartilham divisa (mais de 2 m de contato); lotes que se tocam
apenas por um vértice (diagonal) não podem ser unificados.

**Estudo de viabilidade (`src/lib/planner.ts`):** para o lote escolhido e o programa da família (suítes, vagas,
home office, piscina, solar, teto), testa as combinações de módulos no mesmo motor do 3D, descarta o que viola a
faixa edificável, a taxa de ocupação, a área permeável (`LOT_RULES`) ou o teto, e recomenda até três projetos
(Equilibrado, Essencial, Ampliado) com planta de implantação, orçamento item a item, prazo e as razões da escolha.
Pesos do critério em `WEIGHTS`. Lotes estreitos (faixa edificável < 2 módulos, ex.: 10 m) usam **implantação
linear**: módulos girados em fita na profundidade.

**Potencial construtivo:** camada do mapa que classifica os ~3.600 lotes pelo número de suítes que comportam
(`capacity`), calculada em fatias para não travar a interface.

**Orçamento (`budget` em `src/lib/configurator.ts`):** paramétrico, item a item; a soma das linhas é exatamente o
total sobre o qual a faixa é aplicada. O terreno (preço de tabela) aparece à parte.

**Disponibilidade de lotes:** lida da planilha do comercial publicada como CSV (`VITE_INVENTORY_<SLUG>`).
Formato, publicação e riscos (LGPD) em [`docs/planilha-comercial.md`](docs/planilha-comercial.md).
Reserva e venda continuam no comercial; o lead chega ao CRM com quadra, lotes, situação e funil
(`proprietario-construcao` · `terreno-e-casa` · `a-qualificar`).

**Deep links:** `#<slug>` abre o empreendimento; `#<slug>-lotes` vai ao bloco da planta;
`?empreendimento=<slug>` também seleciona o empreendimento.

## Modular Swiss Host OS — tecnologia para casas de renda

Plataforma para unidades com foco em rentabilidade: channel manager, precificação, pagamentos com split, ERP, fiscal e app do proprietário.

- **Site:** seção `#gestao` (`src/components/Hosting.tsx`) e perfil "Renda com Host OS" no formulário.
- **App (demo):** `/portal/` (entrada própria do Vite, bundle separado, `noindex`), protegido por código de acesso
  de demonstração. Perfis proprietário e operação; visão geral, calendário, reservas, operação, canais, precificação,
  pagamentos (gateway e split), extrato e repasse, ERP (contas, DRE, caixa, conciliação) e fiscal (NFS-e, carnê-leão).
- **Integrações:** `src/portal/integrations/` — contrato `ChannelAdapter`, adapter para channel manager certificado
  (Airbnb, Booking.com, Expedia, Vrbo, Decolar, Google), iCal e livro de inventário anti-overbooking.
- **Dados de demonstração:** `src/portal/data/demo.ts` e `src/portal/data/ledger.ts`. Ainda não há backend: ver o caminho para produção, os riscos
  jurídicos (CVM, convenção condominial, LGPD) e o roadmap em [`docs/gestao-hospedagem.md`](docs/gestao-hospedagem.md).

## Configurador único (`#configurador`)

Uma seção, duas portas de entrada para o mesmo estudo técnico (`src/components/ConfiguratorHub.tsx`):

- **Linhas Quadrados e Chalés** (padrão, `?modo=linhas`): o Atelier 3D descrito abaixo.
- **Sob medida no seu lote** (`?modo=lote`): planta real, viabilidade, módulos e pré-reserva.

O modo vem da URL (`?modo=`, `?chale=` → linhas, `?planta=` ou `#palco-3d` → lote) e o formulário de contato anexa o projeto do modo em uso. Links antigos para `#chales` continuam funcionando.

### Atelier — Quadrados e Chalés

Experiência de configuração em 7 etapas, no estilo "build your own" de montadoras premium:
**Projeto → Silhueta → Envelope → Esquadrias → Tecnologia → Identidade → Ficha**.

| Recurso | Implementação |
|---|---|
| Empreendimento define lotes e metragem | `DEVELOPMENTS` em `src/data/chalets.ts` (mapa de cada empreendimento) |
| Duas linhas com as mesmas funções | `QUADRADO_MODELS` (tipologias Bougainvillea) e `CHALET_MODELS` (pranchas Linha Chalés) |
| Casa 100% paramétrica em 3D | `src/three/ChaletModel.tsx` — A-frame (pórticos MLC, oitões, mezanino) e volumes ortogonais (balanço, pátio em L, escalonado) |
| Coreografia de montagem + vista técnica explodida | camadas base → estrutura → envelope → cobertura, com etiquetas técnicas |
| Câmera cinematográfica por etapa | `Director` em `src/three/ChaletScene.tsx` (voo com arco, cede controle ao usuário) |
| Pôr do sol, anoitecer e noite | céu em shader, reflexos com `Lightformer` locais (sem HDR externo) |
| Materiais procedurais com escala real | `src/three/chaletMaterials.ts` (UV em metros: ripado, standing seam, pedra) |
| Branding do projeto | nome, cor de assinatura e monograma no totem 3D, na ficha e na UI |
| Preço, prazo e variação ao vivo | `chaletEstimate` em `src/lib/chalet.ts` |
| Link compartilhável validado | `?chale=` (cada campo é validado contra as listas; nada da URL é confiado) |
| Integração | a configuração segue anexada ao formulário de contato; a foto da home e cada modelo da Coleção e dos empreendimentos abrem o projeto no Atelier; "Montar sob medida" abre o modo por lote |

**Pendências do Atelier (validar antes do lançamento):**

- **Alto Bellevue**: lote de referência = lote mediano da planta de parcelamento (14 × 25 m, 360 m²), composições de 1 e 2 lotes. O lote exato (290 a 900 m²) é escolhido no Configurador.
- **Linha Quadrados**: divisão térreo/superior e altura não constam nas pranchas (exibidas como "a validar").
- **Pranchas dos chalés**: há inconsistências de unidade ("pé-direito duplo ≈ 6,00 m²/5,80 m²" deveria ser m) e altura
  total do modelo 2 lotes aparece como 6,50 m e 7,50 m em pranchas diferentes (adotado 7,50 m).
- Todos os preços por m², opcionais e prazos do Atelier são ilustrativos.

## Rodando

```bash
npm install
npm run dev        # desenvolvimento (site em /, portal em /portal/)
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
- **Links compartilháveis:** `/?empreendimento=alto-bellevue#empreendimentos` (abre o empreendimento), `/?modo=lote` (configurador por lote) e `/?chale=…` (projeto das Linhas, gerado pelo botão "Copiar link").

## Configuração

Copie `.env.example` para `.env` e preencha:

- `VITE_FORM_ENDPOINT` — recebe `POST` JSON do formulário (Formspree, Make, n8n, CRM).
- `VITE_WHATSAPP` — número comercial (só dígitos, com DDI; padrão `5581986141487`). Recebe o estudo do configurador (mensagem pronta + PDF) e o fallback do formulário quando não há endpoint.
- `VITE_CONTACT_EMAIL` — fallback final via `mailto:`.

## Conteúdo e números

Todo o texto, módulos, acabamentos, preços por m², modelos e FAQ estão em `src/data/content.ts`.
**Os valores comerciais são ilustrativos** e precisam ser validados pelo time técnico/comercial antes do
lançamento — o site já sinaliza isso ao usuário nos pontos em que aparecem.

## Deploy

Build estático (`dist/`). Compatível com Vercel, Netlify ou Cloudflare Pages sem configuração adicional.
Antes de publicar: definir domínio, adicionar `canonical`/`og:url` absolutos em `index.html` e `sitemap.xml`.
