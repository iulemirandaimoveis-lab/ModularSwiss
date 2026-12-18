# Planilha comercial → mapa de lotes

O site lê a situação de cada lote de uma planilha mantida pelo comercial. **A planilha é a fonte da verdade:**
o site só exibe. Reserva e venda continuam no comercial, nunca no navegador.

## 1. Formato

Uma linha por lote. Modelo pronto: [`modelo-planilha-lotes.csv`](modelo-planilha-lotes.csv).

| Coluna | Obrigatória | Aceita (sinônimos) | Exemplo |
|---|---|---|---|
| Quadra | sim | Quadra, QD, Q | `27` ou `Q27` |
| Lote | sim | Lote, LT, Número | `05` ou `5` |
| Status | sim | Status, Situação, Disponibilidade | ver abaixo |
| Preço de tabela | não | Preço, Valor, Valor (R$), Tabela | `R$ 171.900,00` · `171900` · `171,9 mil` |
| Observação | não | Obs, Observação | texto livre (não é exibido) |
| Atualizado em | não | Atualizado, Data | `14/12/2026` (o site mostra a mais recente) |

**Status reconhecidos** (maiúsculas e acentos não importam):

| Exibido no site | Termos aceitos na planilha |
|---|---|
| Disponível | disponível, livre, à venda, liberado |
| Reservado | reservado, reserva, em negociação, proposta, em análise |
| Vendido | vendido, quitado, escriturado, contrato assinado |
| Indisponível | bloqueado, indisponível, permuta, caucionado, suspenso, retido |

Linhas com status desconhecido ou sem quadra/lote são ignoradas e listadas como diagnóstico
(`Inventory.issues`). Lote repetido: vale a última linha.

**Preço:** só é exibido quando o lote está *Disponível*, e sempre **à parte** da faixa de investimento da casa.

## 2. Publicar (Google Sheets)

1. Crie uma aba **`site`** contendo **apenas** as colunas acima (use `=QUERY(Vendas!A:F; "select A,B,C,D")` ou `IMPORTRANGE`).
2. Arquivo → Compartilhar → **Publicar na Web** → escolha a aba `site` → formato **CSV** → Publicar.
3. Copie a URL (`https://docs.google.com/spreadsheets/d/e/…/pub?gid=…&single=true&output=csv`).
4. Na Vercel: Settings → Environment Variables → `VITE_INVENTORY_BOUGAINVILLE` = URL → redeploy.

Excel/OneDrive ou um endpoint do CRM também servem, desde que devolvam o mesmo CSV (vírgula ou ponto e vírgula)
com CORS liberado.

## 3. Riscos e regras de operação

- **LGPD — crítico.** "Publicar na Web" torna a aba **pública** para quem tiver a URL. Nunca inclua nome de comprador,
  CPF, telefone, e-mail, condições de pagamento ou comissão. Por isso a aba `site` separada, só com colunas públicas.
- **Latência.** O Google atualiza o CSV publicado em ~5 minutos. Não use o site para decidir reserva em tempo real.
- **Falha.** Se a planilha não responder em 8 s ou estiver fora do ar, o site some com os status e avisa
  "confirme com a equipe de vendas" — nunca exibe disponibilidade antiga ou inventada.
- **Sem planilha configurada** o mapa mostra só a planta e o potencial construtivo.
- **Evolução recomendada** quando houver vários loteamentos e corretores: endpoint do CRM com reserva transacional
  (trava de lote com prazo) — o site já consome qualquer URL no mesmo formato.

## 4. Novos loteamentos

Cada empreendimento declara a sua planilha em `src/data/developments/<slug>.ts`:

```ts
inventory: import.meta.env.VITE_INVENTORY_<SLUG> ? { src: import.meta.env.VITE_INVENTORY_<SLUG> } : undefined,
```
