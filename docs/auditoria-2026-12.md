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
| 8 | Mapa de lotes | "Cor nunca é o único indicador" (plano §05) | Status só por cor/hachura | P1 | Rótulo textual no lote (RESERV., VENDIDO, EM OBRA, INDISP.) + `aria-label` | Revisão visual |
| 9 | Mapa de lotes | Geometria: CRS e unidade explícitas (plano §05) | Modelo não declarava unidade nem georreferência | P1 | `units: 'm'` obrigatório; `geo` (origem WGS84 + rotação + fonte) opcional; norte só aparece se `north` for informado | Unit: integridade dos empreendimentos |
| 10 | Mapa de lotes | Estado compartilhável por URL (plano §05) | Seleção perdida ao compartilhar | P2 | `?empreendimento=…&tipologia=…&lote=…` com `replaceState` | E2E `link compartilhado restaura a seleção` |
| 11 | Formulário | Registro de origem do lead (plano §05) | Lead sem origem: impossível medir campanha por loteamento | P1 | Atribuição first-touch (UTM, gclid/fbclid, referrer, página de entrada) + `submittedAt` no payload. Sem cookies | Revisão de payload |
| 12 | Engenharia | Critérios de aceite (plano §08) | Sem testes nem CI | P1 | Vitest (regras de lotes e estimativa) · Playwright (jornadas P0/P1, teclado, layout) · axe · GitHub Actions | `npm run check` · `npm run test:e2e` |

---

## 3. Riscos abertos (não resolvidos por código)

| Risco | Sev. | Por que importa | Ação recomendada | Dono |
|---|---|---|---|---|
| Mapa da Quadra A é **esquemático** | P1 | Divergência entre oferta e planta aprovada gera risco de consumidor e publicidade | Substituir por polígonos da planta de parcelamento (CAD, em metros) e preencher `geo`/`north` só com levantamento | Comercial + engenharia |
| Disponibilidade de lotes é estática | **P0 ao abrir vendas** | Dois clientes podem disputar o mesmo lote; o site não é fonte de verdade | Status vindos do controle comercial (planilha/CRM) com reserva transacional no backend, nunca no front | Comercial + tecnologia |
| Formulário sem endpoint configurado | P1 | Sem `VITE_FORM_ENDPOINT` o lead cai em WhatsApp/mailto e se perde a atribuição estruturada | Configurar endpoint (CRM/n8n) que grave o payload completo | Operação |
| Preços por m² e áreas das tipologias | P1 | São ilustrativos; o site sinaliza, mas o risco é de expectativa | Validação técnico-comercial antes de campanha paga | Engenharia de custos |
| Peso inicial (~1 MB, chunk 3D de 930 kB) | P2 | Em 4G real o LCP tende a passar de 2,5 s | Medir com RUM; avaliar adiar o 3D do hero para depois da 1ª pintura com imagem estática | Tecnologia |
| Sem medição de campo (RUM/analytics) | P2 | Não há como provar Core Web Vitals nem a conversão por loteamento | Instrumentar Web Vitals + eventos (seleção de lote, interesse, envio) | Tecnologia + marketing |

---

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
