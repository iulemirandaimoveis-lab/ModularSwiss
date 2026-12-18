# Modular Swiss Host — gestão de renda por temporada

Feature para empreendimentos com foco em rentabilidade: a Modular Swiss (ou empresa operadora do grupo) administra
as unidades em hospedagem de curta duração e o proprietário acompanha tudo por um portal próprio.

| Entrega neste PR | Onde |
|---|---|
| Seção comercial no site (`#gestao`), perfil "Gestão de renda" no formulário, 2 FAQs | `src/components/Hosting.tsx`, `src/data/content.ts` |
| Portal do proprietário e da gestora (demonstração navegável) | `/portal/` → `src/portal/` |
| Domínio: reservas, KPIs (ocupação, ADR, RevPAR), extrato e repasse | `src/portal/domain/` |
| Motor de precificação dinâmica explicável (calendário de Garanhuns) | `src/portal/domain/pricing.ts` |
| Contrato de integração com OTAs, adapter de channel manager, iCal, livro de inventário | `src/portal/integrations/` |

> O portal roda hoje sobre **dados simulados** (`src/portal/data/demo.ts`). É uma demonstração funcional do produto
> e a base de código do front-end, não um sistema em produção. O que falta para produção está na seção 6.

---

## 1. Posicionamento: o que é "um Airbnb superior"

O Airbnb é **um canal**. O produto que entrega mais que ele é a camada acima dos canais: um **PMS (property management
system) + channel manager + revenue management + operação**, com transparência para o dono. O diferencial competitivo
não está em replicar a OTA, e sim em:

1. **Distribuição total** — mesma unidade vendida em todos os canais, sem overbooking.
2. **Receita, não ocupação** — preço dinâmico por demanda; o KPI que manda é RevPAR, não "casa cheia".
3. **Reserva direta crescente** — canal próprio com 3% de custo (gateway) contra 15–18% das OTAs. Cada ponto
   percentual migrado para o direto é margem do proprietário.
4. **Padrão operacional de hotel** — limpeza, enxoval, vistoria e manutenção rastreados por estadia.
5. **Prestação de contas em tempo real** — o dono vê o mesmo número que a gestora.

## 2. Estratégia de integração (decisão mais importante)

| Caminho | Prazo | Custo | Quando |
|---|---|---|---|
| **Channel manager certificado** (Channex, Rentals United, Stays, Hostaway…) | semanas | mensalidade por unidade | **Fase 1 — recomendado** |
| API direta Booking.com (Connectivity Partner) | 3–6+ meses de certificação | engenharia própria + manutenção | Fase 2, se escala justificar |
| API direta Expedia Group (EQC / Rapid) | idem | idem | Fase 2 |
| API Airbnb | **restrita a parceiros homologados**; não há acesso aberto | — | Na prática, via channel manager |
| iCal | imediato | zero | Só para canais sem API (bloqueio de datas, sem preço; risco de overbooking) |

**Recomendação:** começar 100% via channel manager. O código já isola isso atrás de `ChannelAdapter`
(`integrations/adapter.ts`): trocar um canal para API direta no futuro não altera reservas, financeiro nem portal.
Gatilho para reavaliar API própria: ~150+ unidades ou custo do channel manager > custo de uma squad de integração.

Critérios de escolha do channel manager: cobertura de Airbnb + Booking + Expedia/Vrbo + Decolar + Google Vacation
Rentals; webhooks de reserva; API ARI com rate limit adequado; suporte em português; split de pagamento; preço por
unidade; SLA de sincronização.

### Regras de engenharia que evitam os incidentes clássicos
- **Livro de inventário único** (`integrations/inventory.ts`): toda reserva passa por ele antes de confirmar; depois o
  ARI é reenviado a todos os outros canais. No servidor: transação serializável ou *exclusion constraint* no Postgres
  por `(unit_id, noite)`.
- **Idempotência** por `canal + código externo` — webhooks chegam duplicados e fora de ordem.
- **Webhook + polling de reconciliação** (`pullReservations`) — webhook sozinho perde eventos.
- **HMAC** em todo webhook; credenciais só no servidor, em cofre de segredos.
- **Buffer para canais iCal**: antecedência mínima maior e alerta quando o feed atrasa (já exibido no portal).

## 3. Riscos jurídicos e regulatórios (antecipados)

| Risco | Impacto | Mitigação |
|---|---|---|
| **Oferta pública de investimento (CVM).** Vender unidades prometendo rentabilidade com operação centralizada/pool de receitas pode caracterizar **contrato de investimento coletivo** (modelo condo-hotel), exigindo registro/dispensa na CVM (Resolução CVM 86/2022). | **Alto** — sanção da CVM, nulidade de vendas | Separar venda do imóvel e contrato de gestão; **sem pool e sem rentabilidade prometida** no material de venda; gestão opcional e individual por unidade. Se o modelo comercial for pool, estruturar com assessoria jurídica especializada antes do lançamento. O site já traz "rentabilidade não garantida". |
| **Convenção do condomínio** pode restringir hospedagem de curta duração (há precedentes no STJ). | Alto | Prever expressamente a locação por temporada na convenção do Bougainvillea **antes** das vendas. |
| **Natureza do contrato:** locação por temporada (Lei 8.245/91, art. 48, até 90 dias) x hospedagem (Lei 11.771/08, exige Cadastur e FNRH). Oferecer serviços hoteleiros aproxima a operação de meio de hospedagem. | Médio | Definir o enquadramento com o jurídico; a operadora deve ter Cadastur; FNRH já está prevista no fluxo de check-in. |
| **Tributário.** Proprietário PF: rendimento de aluguel via carnê-leão. Operadora: ISS sobre a taxa de administração, NFS-e mensal. Reforma tributária (IBS/CBS) muda a tributação de locação e hospedagem na transição 2026–2033. | Médio | Parametrizar `taxRate` por proprietário no extrato; validar com contador; revisar anualmente. |
| **LGPD.** Dados de hóspedes (documento, contato) vindos das OTAs. | Médio | Base legal por contrato e obrigação legal (FNRH); minimização (o iCal exportado não expõe nome); retenção definida; DPA com channel manager. |
| **Marcas de terceiros** (Airbnb, Booking etc.) no site. | Baixo | Uso nominativo, sem logotipos oficiais; aviso de que não há parceria ou endosso (já incluído). |
| **Dependência de OTA.** Mudança de algoritmo/comissão derruba receita. | Médio | Meta de reserva direta ≥ 25% em 24 meses; base própria de hóspedes (CRM). |

## 4. Modelo de negócio e extrato

Extrato mensal por proprietário, **regime de caixa por check-out** (`domain/metrics.ts → ownerStatement`):

```
  Diárias
+ Taxas de limpeza cobradas do hóspede
− Comissões de canal (OTAs e gateway)
− Taxa de administração (% sobre diárias líquidas de comissão; 18–20% no demo)
− Limpeza e enxoval (custo, coberto pela taxa de limpeza)
− Manutenção e reposições (acima de um limite contratual, exige aprovação do dono no portal)
− Tributos retidos (parametrizável; 0 para PF que recolhe via carnê-leão)
= Repasse ao proprietário (dia 10)
```

Valores monetários em **centavos inteiros** em todo o domínio, para que o repasse feche com o extrato bancário.

## 5. Produto entregue (portal `/portal/`)

Perfis de acesso (no demo, alternáveis no topo):
- **Proprietário** — visão geral, calendário, reservas, extrato e repasse, operação (com aprovação de orçamentos).
- **Operação** — tudo acima para o portfólio inteiro + canais e integrações + precificação dinâmica + conciliação.

Acesso à demonstração protegido por código (PIN de 4 dígitos, entregue pelo time comercial). **A trava é só de
demonstração**: o código está no bundle do navegador. Produção exige login com senha + 2FA/passkey e sessão no servidor.

| Tela | Conteúdo |
|---|---|
| Visão geral | Receita, ocupação, ADR, RevPAR, reservas, avaliação; receita por mês (realizado x contratado, com tabela); mix de canais com comissão efetiva; alertas; próximas chegadas |
| Calendário | Timeline multiunidade, cor por canal, eventos/feriados, diária sugerida nas noites livres |
| Reservas | Filtros por período/canal, busca, bruto/comissão/líquido |
| Extrato e repasse | DRE do mês, histórico de 11 meses, exportação CSV para o contador |
| Canais e integrações | Status, modo de conexão, comissão, matriz de capacidades, log de sincronização |
| Precificação dinâmica | Calendário de diárias (rampa sequencial), fatores que explicam cada preço, receita em aberto |
| Operação | Limpezas, check-ins, vistorias, manutenção; aprovação de orçamento pelo dono |
| Pagamentos | Gateway próprio: PIX, cartão em até 6x, boleto e repasses de OTA; split por transação; agenda de liquidação; antecipação; contestação; simulador de cobrança |
| Contas e resultado (ERP) | Contas a pagar das unidades e da operação; DRE por competência; fluxo de caixa de 13 semanas; conciliação bancária |
| Fiscal | NFS-e da taxa da plataforma (documento, rejeição e reemissão); ISS; destaque CBS/IBS 2026; carnê-leão do proprietário PF; informe de rendimentos |

Regras financeiras puras em `src/portal/domain/finance.ts` (MDR, liquidação, split com invariante de soma, ISS,
carnê-leão, antecipação), cobertas por testes em `finance.test.ts`. Livro-razão da demo em `src/portal/data/ledger.ts`.

## 6. Host OS: posicionamento como tecnologia e o que isso exige

O produto passa a ser apresentado como **tecnologia (Host OS)** e não como "serviço de gestão". É o posicionamento
certo para valor de marca e escala, mas não muda a natureza jurídica do que a empresa faz:

1. **Dinheiro de terceiros (maior risco novo).** Receber o pagamento do hóspede e repassar ao proprietário pode
   caracterizar atividade de instituição de pagamento (Lei 12.865/2013 e regulamentação do Banco Central).
   Recomendação: **não custodiar**. Usar subadquirente/BaaS licenciado com **split na liquidação** (cada parte cai
   direto na conta do destinatário, inclusive a do proprietário, aberta em nome dele). O split do Host OS foi
   modelado assim. Antecipação de recebíveis só pelo parceiro licenciado e com aceite do proprietário.
2. **Cartão (PCI DSS).** Dados de cartão nunca tocam nossos servidores: checkout/tokenização do gateway (escopo SAQ A).
3. **Fiscal.** A plataforma emite NFS-e apenas da sua taxa (LC 116, item 17.12; ISS do município do prestador, 2–5%).
   O aluguel do proprietário não é serviço e não gera NFS-e. O carnê-leão é **cálculo e lembrete**, não substitui o
   contador; tabela progressiva e redutor de 2026 ficam parametrizados. CBS/IBS: destaque informativo em 2026
   (LC 214/2025), regime específico de locação a partir de 2027 — validar com a contabilidade.
4. **Operação continua sendo hospedagem.** "Ser tecnologia" não dispensa Cadastur/FNRH (se enquadrado como
   hospedagem), convenção condominial nem o cuidado com a CVM (sem pool de receita, sem promessa de retorno).
5. **LGPD.** CPF/CNPJ exibidos mascarados; dado completo e documentos fiscais só no backend, com trilha de auditoria.

**Fornecedores a cotar (não vinculados ao código):** subadquirente com split e conta para o proprietário;
emissor de NFS-e com acesso ao Emissor Nacional; Open Finance para extrato e conciliação; leitor de boletos/DDA.

## 7. Caminho para produção

**Backend (não incluído neste PR — o site é estático):**
- API (Node/TypeScript, reutilizando `src/portal/domain` e `src/portal/integrations`) + Postgres.
- Autenticação com perfis e escopo por proprietário (RLS no Postgres); 2FA para a gestora.
- Filas para ARI e webhooks (retentativa, dead-letter, auditoria).
- Gateway com split via parceiro licenciado (webhooks de pagamento, liquidação, chargeback, antecipação).
- Emissão de NFS-e da taxa da plataforma no fechamento; conciliação bancária por Open Finance; DDA para contas.
- Integrações de operação: fechadura digital, mensageria (WhatsApp Business API), FNRH.

**Roadmap sugerido**

| Fase | Escopo | Saída |
|---|---|---|
| 0 — Jurídico (antes de vender com esse argumento) | Estrutura CVM, convenção condominial, contrato de gestão, Cadastur | Parecer + minutas |
| 1 — MVP operacional (8–10 semanas) | Channel manager contratado, backend + portal real, extrato, operação | Primeiras unidades no ar |
| 2 — Receita | Motor de preço com dados de mercado, reserva direta com pagamento, CRM de hóspedes | RevPAR e % direto como metas |
| 3 — Escala | App do proprietário (PWA), BI, API direta onde compensar, outros empreendimentos | Plataforma multiempreendimento |

**Pendências de negócio:** contratos reais de comissão por canal, taxa de administração final, limite de despesa sem
aprovação, calendário oficial de eventos de Garanhuns (FIG, São João), diárias-base por tipologia validadas com estudo
de mercado.
