# Auditoria de produto e engenharia — Modular Swiss

**Data:** 14 dez 2026 · **Escopo:** repositório `ModularSwiss` (site institucional + configurador + empreendimentos)
**Referência:** *Plano de Excelência Digital — Modular Swiss · Mano Imóveis · IMI* (v1.0)
**Fora de escopo:** Mano Imóveis e IMI (repositórios não disponíveis nesta sessão).

Abordagem do plano: primeiro descobrir e medir, depois alterar. Cada achado traz evidência, severidade (P0–P3),
correção e como foi validado.

---

## 1. Baseline medido (antes das correções)

| Medição | Desktop 1440 | Mobile 390 | Ferramenta |
|---|---|---|---|
| Violações WCAG *serious* | 3 regras · 52 nós | 4 regras · 62 nós | axe-core 4 (wcag2a/aa, 21aa, 22aa) |
| LCP (laboratório, sem throttling) | 2,43 s | 2,22 s | PerformanceObserver |
| CLS | 0 | 0 | PerformanceObserver |
| Transferido no 1º carregamento | ≈ 1,0 MB | ≈ 0,8 MB | Resource Timing |
| Rolagem horizontal da página | não | **sim (527 px em tela de 412 px)** | Playwright · Pixel 7 |
| Testes automatizados | nenhum | nenhum | — |
| CI | inexistente | — | — |

> LCP de laboratório sem limitação de rede **não** comprova a meta de Core Web Vitals (≤ 2,5 s no p75 de campo).
> É diagnóstico. A conformidade exige dados de campo (CrUX/RUM) após o lançamento.

---

## 2. Achados e correções

| # | Tela / área | Princípio | Evidência | Sev. | Correção | Validação |
|---|---|---|---|---|---|---|
| 1 | Configurador · mobile | Design responsivo; Nielsen (visibilidade) | Página com 527 px de largura em tela de 412 px; botões +/−, "Redefinir" ficavam fora do fundo escuro (texto branco sobre claro, contraste 1,12:1) | **P0** | `min-w-0` nas colunas do grid (descrições com `truncate` forçavam a largura) | E2E `sem rolagem horizontal` (desktop + mobile) |
| 2 | Configurador · métricas | Nielsen (visibilidade); Tesler | Faixa de investimento truncada: "R$ 597 mil – R$ 7…" — o dado central da decisão ficava ilegível | **P1** | Valor quebra linha em vez de truncar | E2E `faixa exibida por inteiro` |
| 3 | Configurador · estimativa | Tesler; transparência de preço (plano §04) | Usuário via a faixa, mas não as premissas | **P1** | Bloco expansível "Como esta estimativa é calculada", gerado das **mesmas constantes** da fórmula (`ESTIMATE`) + itens a confirmar | Unit `configurator.test.ts` |
| 4 | Site todo | WCAG 1.4.3 Contraste | 47–50 textos abaixo de 4,5:1 (`text-white/30…45`, `text-ink/50…60`, token `stone`) | **P1** | Escala de opacidade elevada; `stone` #6B6F72 → #5C6063; rótulo "08" legível | E2E axe sem *serious/critical* |
| 5 | Processo · Engenharia | WCAG 1.3.1 Semântica | `<li>` fora de `<ul>/<ol>` (wrapper de animação no meio) | P2 | `Reveal` renderiza como `li` (`as="li"`) | axe `list`/`listitem` |
| 6 | Galeria de ambientes | WCAG 2.1.1 Teclado | Região com rolagem não focável | P2 | `tabIndex=0` + rótulo | axe `scrollable-region-focusable` |
| 7 | Formulário · rodapé · configurador | Fitts; WCAG 2.5.8 alvo mínimo | Checkboxes 13×16 px; "Redefinir" 17 px de altura; links do rodapé 20 px | P2 | Checkboxes 20 px; área de toque ampliada | Varredura de alvos < 24 px |
| 8 | Planta de lotes · seleção | Integridade da regra de negócio (plano §05) | `adjacent()` tratava lotes que se tocam **só por um vértice** (diagonal) como vizinhos: 2.412 dos 7.851 pares da planta real permitiam "unificar" lotes que não compartilham divisa | **P1** | Vizinhança exige contato ao longo da divisa (> 2 m); pares válidos: 5.439 | Unit `lots.test.ts` (vértice ≠ vizinho) + recontagem na planta |
| 9 | Planta de lotes | Geometria: CRS e unidade explícitas (plano §05) | Mapa esquemático da Quadra A (reconstituído de vista aérea) coexistia com a planta real vinda da `main` | P1 | Esquemático **removido**; vale a planta topográfica (3.609 lotes, metros). Cada empreendimento declara `plan: { src, source, status }` e o seletor lê a planta do empreendimento em foco | Unit: integridade do JSON (`units: "m"`, ids únicos) |
| 10 | Seletor de lotes | Jornada ponta a ponta (plano §05) | Lote escolhido não chegava ao formulário | P1 | Busca "Quadra 27, lote 05" → implantação 3D → formulário já preenchido com empreendimento, quadra e lote | E2E `planta real: buscar lote → … → formulário` |
| 11 | Formulário | Registro de origem do lead (plano §05) | Lead sem origem: impossível medir campanha por loteamento | P1 | Atribuição first-touch (UTM, gclid/fbclid, referrer, página de entrada) + `submittedAt` no payload. Sem cookies | Revisão de payload |
| 12 | Engenharia | Critérios de aceite (plano §08) | Sem testes nem CI | P1 | Vitest (lotes, estimativa, planilha, estudo de viabilidade, orçamento) · Playwright (jornadas P0/P1, teclado, layout, planilha fictícia) · axe · GitHub Actions | `npm run check` · `npm run test:e2e` |

---

## 3. Riscos abertos (não resolvidos por código)

| Risco | Sev. | Por que importa | Ação recomendada | Dono |
|---|---|---|---|---|
| Planta é **reconstruída** do PDF topográfico (2017), não a registrada | P1 | Áreas ±3% e divisas estimadas em parte dos lotes: divergência com a matrícula gera risco de consumidor e publicidade | Conferir com a planta registrada/CAD e trocar `plan.status` para `registrada`; confirmar recuos no Código de Obras de Garanhuns | Comercial + engenharia |
| Disponibilidade vem de planilha publicada (sem reserva transacional) | P1 | CSV público atualiza em ~5 min; dois clientes ainda podem disputar o mesmo lote | Já exibida a partir da planilha (`docs/planilha-comercial.md`). Próximo passo: endpoint do CRM com trava de lote | Comercial + tecnologia |
| Planilha publicada é pública (LGPD) | **P0 operacional** | Coluna com nome/CPF de comprador na aba publicada vaza dado pessoal | Aba `site` separada só com Quadra, Lote, Status, Preço | Comercial |
| Recuos e índices (`LOT_SETBACKS`, `LOT_RULES`) são de estudo | **P1** | Definem o que cabe em cada lote e todas as recomendações do estudo de viabilidade | Validar com o Código de Obras/Plano Diretor de Garanhuns e o regulamento do loteamento; ajustar as constantes | Engenharia + jurídico |
| Formulário sem endpoint configurado | P1 | Sem `VITE_FORM_ENDPOINT` o lead cai em WhatsApp/mailto e se perde a atribuição estruturada | Configurar endpoint (CRM/n8n) que grave o payload completo | Operação |
| Preços por m² e áreas das tipologias | P1 | São ilustrativos; o site sinaliza, mas o risco é de expectativa | Validação técnico-comercial antes de campanha paga | Engenharia de custos |
| Peso inicial (~1 MB, chunk 3D de 930 kB) | P2 | Em 4G real o LCP tende a passar de 2,5 s | Medir com RUM; avaliar adiar o 3D do hero para depois da 1ª pintura com imagem estática | Tecnologia |
| Sem medição de campo (RUM/analytics) | P2 | Não há como provar Core Web Vitals nem a conversão por loteamento | Instrumentar Web Vitals + eventos (seleção de lote, interesse, envio) | Tecnologia + marketing |

---

## 3b. Evolução: do configurador ao estudo de viabilidade (dez/2026)

| Achado | Evidência | Correção |
|---|---|---|
| Motor só implantava módulos lado a lado na testada | Em lote de 10 m (72% do loteamento, 2.596 de 3.609) a faixa edificável é 7 m: cabiam no máximo 2 suítes, sem garagem — abaixo da própria Residência Padrão comercializada | **Implantação linear** para lotes estreitos: lote mediano (10 × 21,2 m) recebe 3 suítes + 2 vagas, 135 m² — o programa da Residência Padrão |
| Cliente precisava compor módulos sem saber o que cabe | Combinações inválidas só eram percebidas pelo aviso "Excede o lote" | **Estudo de viabilidade**: até 216 combinações por lote, restrições de recuo/ocupação/permeabilidade/teto, três projetos explicados e aplicáveis ao 3D |
| Orçamento era uma faixa sem composição | Premissas em texto, sem valores por item | **Orçamento item a item**; soma das linhas = total (teste unitário) |
| Lead sem situação do lote | CRM não distinguia proprietário de comprador de terreno | Payload com `lot.situacao` e `lot.funil` |

Distribuição do potencial construtivo nos 3.609 lotes (recuos de estudo): 1.617 comportam 3 suítes sem garagem coberta;
1.340, 3 suítes com 2 vagas; 502, 4 suítes; 145, 5–6 suítes.

## 4. Decisões tomadas (e por quê)

- **Não** foi criada camada compartilhada com Mano Imóveis/IMI: os repositórios não estão disponíveis e o plano
  proíbe impor monorepo sem medir custo e benefício.
- **Não** foi adicionado 3D novo nem norte/insolação: sem levantamento georreferenciado, seria visual sem base em dado
  (plano §02: "visualização com propósito"). O modelo de dados já está pronto para receber esses dados.
- **Não** foram inventadas regras comerciais: o detalhamento da estimativa expõe apenas o que a fórmula já calcula e
  lista o que **não** está considerado.
- Correções de contraste foram feitas na **escala de tokens**, não caso a caso, para não regredirem.

## 5. Como reproduzir

```bash
npm run check        # lint · typecheck · unit · build
npm run test:e2e     # jornadas P0/P1 + axe (desktop e mobile)
```
