# Fase 0 — Auditoria forense e decisão de infraestrutura

**Data:** 16 dez 2026 · **Base auditada:** `main@10dd337` · **Referência:** *Modular Swiss — Plano Diretor de Evolução do Produto*, Prompt 1
**Regra desta fase:** nada foi alterado na Vercel, em domínios, branches remotas, proteção, variáveis ou deployments.

---

## 1. Resumo executivo

1. **`modular-swiss-rsx2` não é backup, staging nem ambiente alternativo. É uma duplicata acidental.** Os dois projetos foram
   criados com 14 s de diferença, têm configuração idêntica e recebem **todo push** (production e preview) com milissegundos
   de diferença. Nenhum domínio próprio, nenhuma diferença de proteção. Confiança: alta.
2. **O risco mais grave não está na Vercel, e sim no GitHub:** a *default branch* é `claude/inspiring-brahmagupta-9md4aa`
   (3 commits, parada em `edbdfb5`), enquanto produção é `main` (43 commits). Toda sessão de agente, clone ou PR aberto
   pela interface nasce **40 commits atrás de produção**. Esta própria sessão nasceu nessa base e foi corrigida manualmente.
3. **A duplicata tem um risco funcional, não só de custo:** os dois projetos publicam a função `/api/reservas`, que trava
   lotes num KV **por projeto**. Se os KVs forem distintos, o mesmo lote pode ser pré-reservado duas vezes, uma por URL.
   Isso é hipótese: as variáveis de ambiente retornaram 403 para esta sessão.
4. **Qualidade de código está saudável:** lint, typecheck, 81 testes unitários, build e 45 E2E (desktop e mobile, com axe
   WCAG 2.2 AA) passam. O JS inicial é de cerca de 191 KB gz. O motor 3D (263 KB gz) só carrega perto do configurador.

**Recomendação:** um único projeto de produção (`modular-swiss`) com previews por branch; `main` como default branch;
desativar RSX2 em duas etapas reversíveis. As ações estão na seção 5 e exigem sua autorização.

---

## 2. Matriz de evidências

| # | Evidência | Fato | Hipótese | Risco | Recomendação | Confiança |
|---|---|---|---|---|---|---|
| E1 | `GET /repos/...` → `default_branch: claude/inspiring-brahmagupta-9md4aa`; `git merge-base` = `edbdfb5`; `main` tem 43 commits | Default branch está 40 commits atrás de `main` e não tem nada que `main` não tenha | — | **P0**: sessões novas, PRs pela UI e clones partem de código obsoleto; um PR "contra a default" pode reverter meses de trabalho | Trocar default branch para `main` | Alta |
| E2 | `createdAt` 1797270781914 vs 1797270796184 | Projetos criados com 14 s de intervalo | Importação duplicada pelo fluxo "Import Git Repository" | Custo de build ×2, confusão operacional | Consolidar em `modular-swiss` | Alta |
| E3 | 40 deployments listados: cada SHA aparece nos dois projetos com Δ < 40 ms, mesmo `target` | Ambos são production de `main` e fazem preview de todas as branches | — | Dois "production" sem propósito, o que o plano veda explicitamente | Idem | Alta |
| E4 | `get_project`: framework, Node 26.x, SSO `all_except_custom_domains`, password off, Web Analytics off, nos dois | Configuração idêntica; nenhum domínio custom em nenhum | — | Nenhum dos dois é "o oficial" por configuração | Definir A como oficial | Alta |
| E5 | `api/reservas.ts` + `server/reservations.ts`: trava em `KV_REST_API_URL`/`UPSTASH_*` por projeto | Pré-reserva usa trava atômica em KV e envia lead ao CRM | Se RSX2 tiver KV próprio, trava não é global; se tiver o mesmo CRM, leads podem vir de duas origens | **P0 condicional**: dupla pré-reserva de lote real | Ler as env vars dos dois projetos (nomes apenas) antes de qualquer ação | Média (env 403) |
| E6 | `filter_project_envs` → 403 nos dois | Esta sessão não lê metadados de env | — | Não dá para provar quais integrações (KV, CRM) cada projeto tem | Verificação manual no painel (§5, passo 1) | — |
| E7 | `get_runtime_errors` 7 d → nenhum, nos dois | Sem erros de runtime registrados | Tráfego baixo ou feature de reserva desligada (`VITE_RESERVAS`) | — | — | Alta |
| E8 | `index.html`: sem `<link rel=canonical>`, `og:image=/og.jpg` relativo, sem `sitemap.xml` | SEO técnico incompleto | — | **P1**: conteúdo duplicado em 6 hosts `*.vercel.app` indexáveis; preview de compartilhamento sem imagem em WhatsApp/LinkedIn | Canonical + `og:url` + og:image absoluto + sitemap, após domínio definido | Alta |
| E9 | `site.ts` usa `contato@modularswiss.com.br`; nenhum domínio custom nos projetos | Marca tem domínio de e-mail mas o site roda em `vercel.app` | Domínio já registrado | **P1** de marca/SEO | Apontar `modularswiss.com.br` para o projeto A | Média |
| E10 | CI: `node-version: 22`; Vercel: `nodeVersion: 26.x`; `package.json` sem `engines` | Testes rodam em runtime diferente do build de produção | — | **P1**: "passa no CI, quebra no deploy" | Fixar `engines.node` e alinhar CI à Vercel | Alta |
| E11 | PR #6 `feat/exportar-glb`: 1 commit à frente, 22 atrás de `main` | Único trabalho não integrado | Configurador mudou muito depois | **P1**: merge direto pode conflitar ou regredir o configurador unificado | Rebasear sobre `main` e revalidar E2E, ou fechar | Alta |
| E12 | `GET .../branches/main/protection` → 403 | Não foi possível ler a proteção de `main` | — | Sem proteção, push direto em `main` vai para produção nos dois projetos | Exigir CI verde + PR em `main` | — |
| E13 | Build local: `site` 77,6 KB gz + `palette` 113,3 KB gz no carregamento inicial; `Lightformer` (three + drei) só via `lazy()` em `SceneSlot` | JS inicial ≈ 191 KB gz; 3D sob demanda | — | O alerta do plano sobre o chunk de 975 KB não afeta o primeiro carregamento | Medir LCP/INP de campo antes de otimizar | Alta |
| E14 | `palette-*.js` contém react-dom, motion, lucide | "palette" é o vendor compartilhado site/portal, nomeado pelo Rollup a partir de `portal/ui/palette.ts` | — | P3: nome engana a leitura de bundle | `manualChunks` com nome `vendor` | Alta |
| E15 | `SceneSlot`: `setVisible(e.isIntersecting)` desmonta o `<Canvas>` ao sair da viewport | Contexto WebGL é destruído e recriado a cada passagem de scroll | Recriação custa shader compile + texturas; risco de `context lost` em iOS após várias passagens | **P2** | Medir; se confirmado, manter montado e pausar com `frameloop="never"` | Média |
| E16 | `HeroScene` importado em `SceneSlot`, nunca usado (`scene="hero"` não ocorre) | Código morto | — | P3 | Remover | Alta |
| E17 | `PinGate.tsx`: `DEMO_CODE = '2020'` no bundle; `robots.txt` bloqueia `/portal/` | Trava de demonstração, documentada como não-segurança | Dados do portal são fictícios (`portal/data/demo.ts`) | P2 se dado real entrar no portal | Manter enquanto demo; nunca ligar a dados reais sem auth de servidor | Alta |
| E18 | Web Analytics `enabledAt: null` nos dois | Não há dado de campo de Core Web Vitals | — | **P1**: o critério de aceite (LCP/INP/CLS no p75) não é mensurável | Habilitar Speed Insights/Analytics no projeto A | Alta |
| E19 | `DELETE /api/reservas` compara token com `!==` | Comparação não é de tempo constante | — | P3 (exige token longo; exploração impraticável na prática) | `timingSafeEqual` sobre hashes | Alta |
| E20 | Aviso `Unknown env config "cache-dir"` (plano) não reproduz localmente (`npm ci` limpo, Node 22) | Origem está no ambiente de build da Vercel | Variável `NPM_CONFIG_CACHE_DIR` ou equivalente no projeto | P3 | Localizar na lista de env vars (passo 1 da §5) | Média |

---

## 3. Verificações executadas (reproduzíveis)

| Etapa | Comando | Resultado |
|---|---|---|
| Lint | `npm run lint` | ✅ 0 problemas |
| Tipos | `npm run typecheck` | ✅ |
| Unitários | `npm test` | ✅ 81/81 (7 arquivos) |
| Build | `vite build` | ✅ 3.260 módulos, chunks idênticos aos do plano |
| E2E + axe | `PW_CHROMIUM_PATH=/opt/pw-browsers/chromium npx playwright test --trace off` | ✅ 45 aprovados, 5 pulados (testes de menu mobile no projeto desktop), 1,1 min |
| Runtime (Vercel, 7 d) | `get_runtime_errors` nos dois projetos | ✅ nenhum erro |

**Limitações (não inventar resultados):**
- Env vars dos projetos: 403 para esta integração. Integrações KV/CRM de cada projeto **não verificadas**.
- URLs de produção bloqueadas pelo proxy desta sessão. **Não** usei link de compartilhamento da Vercel, porque ele contorna
  a proteção do deployment, o que esta fase proíbe. Sem inspeção visual da produção nem Lighthouse de produção.
- Proteção da branch `main`: 403.
- E2E rodou contra build local (`vite preview`), em Chromium headless sem GPU. Não houve aparelhos reais.

---

## 4. Topologia recomendada

```
GitHub  main (default, protegida: PR + CI verde)
   │
   ├── push em branch / PR ──► modular-swiss  · Preview  (SSO, URL por branch)
   └── merge em main ───────► modular-swiss  · Production ─► modularswiss.com.br (+ www → apex)
                                                             └► modular-swiss.vercel.app (redirect 308 → domínio)
Recuperação: Instant Rollback da Vercel (deployments anteriores já são rollback candidates)
             + Git como fonte de verdade + export periódico do KV de reservas.
modular-swiss-rsx2: Git desconectado → pausado → excluído após 30 dias sem dependência.
```

**Por que não manter RSX2 como "backup":** o plano já define que um segundo projeto com o mesmo commit não é DR. A
recuperação real já existe (rollback instantâneo e histórico Git). O que não está coberto é o **estado** (KV de reservas e
CRM), e um projeto gêmeo também não cobre isso. Se DR for requisito, ele se resolve com backup do KV, não com outro projeto.

---

## 5. Plano de ação (cada passo é reversível e requer sua autorização)

| Passo | Ação | Onde | Reversão | Sev. |
|---|---|---|---|---|
| 1 | Listar **nomes** das env vars dos dois projetos (Production/Preview) e integrações instaladas (KV, Marketplace). Comparar. | Vercel → Settings → Environment Variables | — (leitura) | P0 |
| 2 | Trocar default branch do GitHub para `main` | GitHub → Settings → Branches | Trocar de volta | P0 |
| 3 | Proteger `main`: exigir PR + checks `quality` e `e2e` | GitHub → Branch protection / Rulesets | Remover regra | P1 |
| 4 | Se passo 1 mostrar algo exclusivo do RSX2, migrar para A. Depois **desconectar o Git** do RSX2 (para builds duplicados, mantém o último deploy no ar) | Vercel → rsx2 → Settings → Git | Reconectar o repositório | P0/P1 |
| 5 | Após 7 dias sem tráfego/dependência no RSX2: **pausar** o projeto. Após 30 dias: excluir | Vercel | Despausar; exclusão é irreversível (por isso por último) | P2 |
| 6 | Domínio `modularswiss.com.br` no projeto A; redirect de `*.vercel.app` | Vercel → Domains + DNS | Remover domínio | P1 |
| 7 | Habilitar Speed Insights / Web Analytics no projeto A | Vercel | Desabilitar | P1 |
| 8 | Rebase do PR #6 sobre `main` + E2E, ou fechar | GitHub | — | P1 |

Os passos 2, 3, 6 e 7 também desbloqueiam a medição exigida pelos critérios de aceite (CWV de campo).

## 6. Próxima fase em código (sem tocar infraestrutura)

Pode ser feita já em branch/PR, porque não depende das decisões acima:

1. `engines.node` + CI alinhado à versão da Vercel (E10).
2. SEO técnico: canonical, `og:url`, og:image absoluto, `sitemap.xml`. Usa `VITE_SITE_URL` para não fixar o domínio antes do passo 6 (E8).
3. `SceneSlot`: medir recriação de contexto e trocar desmontagem por pausa, se confirmado (E15).
4. Remover `HeroScene` morto; nomear chunk `vendor` (E14, E16).
5. `timingSafeEqual` no `DELETE` (E19).

Estimativa: 1 a 1,5 dia de engenharia, com E2E e axe existentes como rede de regressão.
