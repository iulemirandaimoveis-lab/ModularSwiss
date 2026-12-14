# ModularSwiss — site institucional e configurador 3D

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
