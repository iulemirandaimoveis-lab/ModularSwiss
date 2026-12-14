# Pré-reserva de lotes integrada ao CRM

**Endpoint:** `api/reservas.ts` (Vercel Function). **Núcleo:** `server/reservations.ts`. **Testes:** `server/__tests__`.

## Fluxo

1. O cliente escolhe o lote no configurador, toca em **Pré-reservar** e informa nome, e-mail, telefone e consentimento LGPD.
2. O servidor valida o pedido e aplica o honeypot e o limite de 5 pedidos por IP a cada 10 min.
3. Consulta a planilha comercial, quando configurada. Lote vendido, reservado ou bloqueado responde **409**.
4. Trava **todos** os lotes de forma atômica no Redis (tudo ou nada, script Lua), com expiração (`RESERVATION_TTL_HOURS`, padrão 48 h).
5. Envia o evento `lote.pre_reserva` ao CRM (`CRM_WEBHOOK_URL`) com assinatura `X-ModularSwiss-Signature: sha256=<HMAC do corpo>`.
   Se o CRM não confirmar (2xx), a trava é desfeita e o cliente recebe **502**.
6. O mapa passa a exibir o lote como **Reservado** para todos (`GET /api/reservas?dev=<slug>`, sem dados pessoais).

## Variáveis na Vercel

| Variável | Obrigatória | Uso |
|---|---|---|
| `KV_REST_API_URL` / `KV_REST_API_TOKEN` (ou `UPSTASH_REDIS_REST_URL` / `_TOKEN`) | sim (produção) | trava atômica. Sem elas, a produção responde 503 |
| `CRM_WEBHOOK_URL` | sim (produção) | n8n, Make, HubSpot, RD Station, Pipedrive (via automação) |
| `CRM_WEBHOOK_SECRET` | recomendada | o CRM valida a assinatura HMAC |
| `RESERVATION_ADMIN_TOKEN` | recomendada | o CRM libera lotes com `DELETE /api/reservas` e `Authorization: Bearer <token>`, corpo `{dev,q,ns}` |
| `RESERVATION_TTL_HOURS` | não | validade da pré-reserva (1–168 h) |
| `INVENTORY_<SLUG>` (ex.: `INVENTORY_ALTO_BELLEVUE`) | não | CSV da planilha consultado pelo servidor. Também aceita `VITE_INVENTORY_<SLUG>` |
| `VITE_RESERVAS=1` | sim | exibe o botão no site. Ligue **por último**, depois de testar o webhook |

Fora de produção (preview e dev), sem Redis o servidor usa memória e sem CRM aceita o pedido sem entregá-lo. Isso serve só para testes.

## Payload enviado ao CRM

```json
{
  "event": "lote.pre_reserva",
  "protocolo": "MS-…",
  "criadoEm": "…",
  "expiraEm": "…",
  "empreendimento": "alto-bellevue",
  "quadra": "B",
  "lotes": [7],
  "ids": ["B-07"],
  "situacaoPlanilha": "disponivel | nao-cadastrado | nao-consultada",
  "lead": { "nome": "…", "email": "…", "telefone": "…" },
  "consentimento": { "aceito": true, "versao": "2026-12", "texto": "…", "em": "…" },
  "configuracao": "…",
  "estimativa": "…",
  "origem": "site-modularswiss",
  "atribuicao": { "utm_source": "…" }
}
```

## Regras de negócio e riscos

- **Não é contrato.** A pré-reserva dá prioridade de atendimento por tempo limitado, sem custo. A reserva só se confirma com a proposta do comercial. O texto está em `src/lib/reservationTerms.ts`; se ele mudar, suba `CONSENT_VERSION`.
- **A planilha continua sendo a fonte da verdade.** Ao fechar ou perder um negócio, o comercial atualiza a planilha e/ou libera a trava pelo `DELETE`.
- **LGPD.** O Redis guarda só o protocolo e a validade. Os dados pessoais vão apenas ao CRM, com a versão do consentimento aceito.
