# Guia da API do Viajar+

API REST do back-end NestJS. A referência viva e navegável é o Swagger; este guia explica as convenções e traz o fluxo de reserva testado de ponta a ponta.

| Recurso | URL local |
|---|---|
| Base da API | `http://localhost:3333/api/v1` |
| Swagger (interface) | `http://localhost:3333/api/docs` |
| Swagger (JSON) | `http://localhost:3333/api/docs-json` |
| Saúde | `GET /api/v1/health` |
| Pelo front-end (mesma origem) | `http://localhost:3000/api/v1` (rewrite do Next) |

## Convenções

- Prefixo `/api/v1`, recursos no plural em inglês (`/accommodations`, `/reservations`).
- Corpo e resposta em JSON. Só o upload de imagem usa `multipart/form-data` (campo `file`).
- Dinheiro em centavos, em campos terminados em `Cents`. Datas de estadia em `YYYY-MM-DD`. Instantes em ISO 8601 UTC. O fuso da plataforma é `America/Sao_Paulo`.
- Identificadores são UUID; reservas também têm um `code` legível (`VJ-ZY6HWA`) usado nas rotas.
- Mensagens de erro e textos de negócio em português do Brasil.

## Autenticação

A sessão usa dois cookies `httpOnly` e `SameSite=Lax`, definidos por `POST /auth/login` ou `POST /auth/verify-email`. O cadastro (`POST /auth/register`) não abre sessão: ele responde `verificationRequired: true` e envia um código de 6 números por e-mail, que é confirmado em `/auth/verify-email` (reenvio em `/auth/resend-verification`). Com `EMAIL_VERIFICATION_REQUIRED=false` ou `MAIL_ENABLED=false`, o cadastro já abre a sessão:

| Cookie | Conteúdo | Validade |
|---|---|---|
| `vj_access` | JWT de acesso | 15 minutos |
| `vj_refresh` | Refresh token opaco, trocado a cada uso | 7 dias |

O cliente precisa reenviar os cookies. Com curl, use um cookie jar (`-c` para gravar, `-b` para enviar). `POST /auth/refresh` renova a sessão e rotaciona o refresh token; `POST /auth/logout` encerra. O back-end também aceita `Authorization: Bearer <jwt>`, útil para testes, mas o front usa só cookies.

Papéis (`RoleCode`): `tourist`, `lodging_owner`, `experience_provider` e `admin`. O visitante é a ausência de sessão. Todo usuário tem `tourist`; parceiros aprovados ganham o papel de parceiro e administradores acumulam `admin`.

Coluna "Acesso" nas tabelas abaixo:

| Valor | Significado |
|---|---|
| público | Sem sessão |
| autenticado | Qualquer usuário com sessão ativa (401 `UNAUTHENTICATED` sem sessão) |
| proprietário | Papel `lodging_owner` com parceiro `approved` |
| prestador | Papel `experience_provider` com parceiro `approved` |
| parceiro | `lodging_owner` ou `experience_provider` |
| admin | Papel `admin` (403 `FORBIDDEN` para os demais) |

Recursos de outro usuário ou outro parceiro respondem 404, não 403.

## Formato de erro

```json
{ "error": { "code": "PAYMENT_DECLINED", "message": "Pagamento recusado pela simulação. ...", "details": null } }
```

Erros de validação trazem `details` com a lista de campos:

```json
{ "error": { "code": "VALIDATION_FAILED", "message": "Confira os campos destacados.", "details": [ { "field": "unitId", "message": "Campo obrigatório." } ] } }
```

| Status | Códigos |
|---|---|
| 400 | `VALIDATION_FAILED`, `INVALID_DATE_RANGE`, `UPLOAD_INVALID`, `INVALID_TOKEN` (token de recuperação de senha inválido) |
| 401 | `UNAUTHENTICATED`, `INVALID_CREDENTIALS`, `INVALID_TOKEN` (refresh token inválido ou expirado) |
| 403 | `FORBIDDEN`, `PARTNER_NOT_APPROVED`, `ACCOUNT_SUSPENDED` |
| 404 | `NOT_FOUND` |
| 409 | `CONFLICT`, `EMAIL_IN_USE`, `RESERVATION_UNAVAILABLE`, `RESERVATION_INVALID_STATE`, `RESERVATION_EXPIRED`, `LISTING_NOT_EDITABLE`, `REVIEW_ALREADY_EXISTS` |
| 422 | `PAYMENT_DECLINED`, `COUPON_INVALID`, `INSUFFICIENT_POINTS`, `REVIEW_NOT_ALLOWED`, e `CAPACITY_EXCEEDED` / `RESERVATION_INVALID_STATE` em alguns casos |
| 429 | `RATE_LIMITED` |
| 500 | `INTERNAL_ERROR` |

A lista de códigos vem de `packages/contracts/src/common.ts`. O status de cada código de negócio é definido no service que o lança e alguns códigos aparecem com mais de um status conforme o caso (a tabela mostra os mais comuns). Sempre confie primeiro no campo `error.code`. Nos testes manuais deste guia, o pagamento recusado respondeu 422 e o pagamento repetido de uma reserva já confirmada respondeu 409.

## Paginação

Listas aceitam `page` (a partir de 1) e `pageSize` (padrão 12, máximo 50) e respondem:

```json
{ "data": [ ... ], "meta": { "page": 1, "pageSize": 1, "total": 27, "totalPages": 27 } }
```

## Busca e filtros

`GET /accommodations` aceita `destination`, `region`, `q`, `category`, `minPrice`, `maxPrice`, `minRating`, `guests`, `amenities`, `checkIn`, `checkOut`, `sort`, `page` e `pageSize`. `GET /experiences` e `GET /search` (com `type`, `date` e `participants`) seguem a mesma ideia. `sort` aceita `relevance`, `price_asc`, `price_desc`, `rating` e `popularity`. Com datas, o preço devolvido é o total do período e só entram acomodações livres em todas as noites.

## Limites e cabeçalhos

Limite padrão de 300 requisições por minuto por IP. Login, cadastro, recuperação de senha e newsletter têm limite próprio por minuto (`AUTH_RATE_LIMIT`, 5 no `.env.example`). As respostas trazem `X-RateLimit-Limit`, `X-RateLimit-Remaining` e `X-RateLimit-Reset`. Excedido o limite, a resposta é 429 `RATE_LIMITED`.

## Fluxo de reserva com curl

Todos os comandos abaixo foram executados contra a API local em 09/12/2026 com a conta de demonstração do seed. As respostas estão resumidas com `...` onde havia campos repetidos. Os identificadores mudam a cada execução; use os valores devolvidos pela sua API.

### 1. Login com cookie jar

```bash
curl -s -c jar.txt -X POST http://localhost:3333/api/v1/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"turista@viajar.local","password":"Viajar@2026"}'
```

```json
{"user":{"id":"b8e9ae62-969c-4411-b8f8-86293854d745","name":"Marina Souza","email":"turista@viajar.local","avatarUrl":null,"roles":["tourist"],"partner":null,"pushTopic":"vj-cb63314aa1e5f580fd0029bd"}}
```

O `jar.txt` passa a conter `vj_access` e `vj_refresh`.

### 2. Escolher a acomodação e consultar o calendário

```bash
curl -s http://localhost:3333/api/v1/accommodations/chale-entre-araucarias
```

O detalhe traz `units` com os identificadores das acomodações vendáveis. Usaremos `319e51a2-ba6d-4be2-92e1-5ae02cbc9772` ("Chalé de casal", diária de R$ 349,00).

```bash
curl -s "http://localhost:3333/api/v1/accommodations/chale-entre-araucarias/availability?unitId=319e51a2-ba6d-4be2-92e1-5ae02cbc9772&from=2027-03-10&to=2027-03-14"
```

```json
{"unitId":"319e51a2-...","from":"2027-03-10","to":"2027-03-14","days":[{"date":"2027-03-10","availableUnits":3,"totalUnits":3,"reservedUnits":0,"priceCents":34900,"customPrice":false,"closed":false}, ...]}
```

### 3. Cotação (não reserva nada)

```bash
curl -s -b jar.txt -X POST http://localhost:3333/api/v1/reservations/quote \
  -H 'Content-Type: application/json' \
  -d '{"selection":{"kind":"lodging","unitId":"319e51a2-ba6d-4be2-92e1-5ae02cbc9772","checkIn":"2027-03-10","checkOut":"2027-03-13","guests":2}}'
```

```json
{"kind":"lodging","available":true,"nights":3,"lines":[{"label":"Chalé de casal · 3 noites","quantity":3,"unitPriceCents":34900,"totalCents":104700}],"subtotalCents":104700,"discountCents":0,"totalCents":104700,"cancellationPolicy":"strict","couponApplied":null,"couponError":null}
```

Para experiências o `selection` é `{"kind":"experience","sessionId":"<uuid>","participants":2}`. Um cupom entra em `couponCode`.

### 4. Criar a reserva com `idempotencyKey`

```bash
KEY=$(uuidgen | tr A-Z a-z)
curl -s -i -b jar.txt -X POST http://localhost:3333/api/v1/reservations \
  -H 'Content-Type: application/json' \
  -d '{"selection":{"kind":"lodging","unitId":"319e51a2-ba6d-4be2-92e1-5ae02cbc9772","checkIn":"2027-03-10","checkOut":"2027-03-13","guests":2},"idempotencyKey":"'$KEY'"}'
```

```text
HTTP/1.1 201 Created
```

```json
{"id":"ed8428e4-...","code":"VJ-ZY6HWA","kind":"lodging","status":"pending_payment","listing":{"name":"Chalé Entre Araucárias","slug":"chale-entre-araucarias", ...},"checkIn":"2027-03-10","checkOut":"2027-03-13","nights":3,"guests":2,"totalCents":104700,"expiresAt":"2026-12-09T19:45:16.377Z","paidCents":0,"amountDueCents":104700,"cancellationPolicy":"strict","payments":[],"receipt":null,"actions":{"canPay":true,"canCancel":true,"canChange":true,"canReview":false}, ...}
```

A reserva segura o estoque por 15 minutos (`expiresAt`). Repetir exatamente a mesma `idempotencyKey` não cria outra reserva: a API responde 200 com a reserva existente.

### 5. Pagar (simulação)

O número do cartão passa pela verificação de Luhn e a validade não pode estar no passado. O CVV não é enviado. Um cartão terminado em `0000` é sempre recusado (status 422), e a reserva continua aguardando pagamento:

```bash
curl -s -b jar.txt -X POST http://localhost:3333/api/v1/reservations/VJ-ZY6HWA/pay \
  -H 'Content-Type: application/json' \
  -d '{"method":"demo_card","card":{"holder":"MARINA SOUZA","number":"4242424242420000","expMonth":12,"expYear":2030}}'
```

```json
{"error":{"code":"PAYMENT_DECLINED","message":"Pagamento recusado pela simulação. Cartões de demonstração terminados em 0000 são sempre recusados. Tente outro cartão ou método."}}
```

Com outro final, o pagamento é aprovado, a reserva vira `confirmed` e o comprovante é emitido. Com `"saveCard":true` o cartão fica salvo (só bandeira, final e validade) e pode ser usado depois com `{"method":"demo_card","savedCardId":"<id>"}`:

```bash
curl -s -b jar.txt -X POST http://localhost:3333/api/v1/reservations/VJ-ZY6HWA/pay \
  -H 'Content-Type: application/json' \
  -d '{"method":"demo_card","card":{"holder":"MARINA SOUZA","number":"4242424242424242","expMonth":12,"expYear":2030}}'
```

```json
{"reservation":{"status":"confirmed","paidCents":104700,"receipt":{"number":"VJR-2026-000016", ...}, ...}, ...}
```

Métodos aceitos: `demo_card`, `demo_pix` e `demo_boleto`. Pagar de novo uma reserva já confirmada responde 409 `RESERVATION_INVALID_STATE` ("Esta reserva não está aguardando pagamento.").

### 6. Comprovante

```bash
curl -s -b jar.txt http://localhost:3333/api/v1/reservations/VJ-ZY6HWA/receipt
```

```json
{"id":"2bde1072-...","number":"VJR-2026-000016","reservationCode":"VJ-ZY6HWA","issuedAt":"2026-12-09T19:30:24.837Z","snapshot":{"receiptNumber":"VJR-2026-000016","kind":"lodging","status":"confirmed","reissued":false,"payer":{"name":"Marina Souza","email":"turista@viajar.local"},"listing":{"name":"Chalé Entre Araucárias","destination":"Guarapuava","location":"Guarapuava, Paraná"},"schedule":{"checkIn":"2027-03-10","checkOut":"2027-03-13","nights":3,"guests":2, ...},"items":[{"label":"Chalé de casal · 3 noites","quantity":1,"nights":3,"unitPriceCents":34900,"totalCents":104700}],"amounts":{"subtotalCents":104700,"discountCents":0,"totalCents":104700,"paidCents":104700,"couponCode":null},"payment":{"method":"demo_card","methodLabel":"Cartão de demonstração","cardLastDigits":"4242", ...},"cancellationPolicy":{"code":"strict","description":"Rígida: reembolso de 50% até 7 dias antes do início; sem reembolso depois disso."},"disclaimer":"Este comprovante registra a reserva na plataforma Viajar+ e não é nota fiscal nem comprovante bancário."}}
```

### 7. Cancelamento com prévia do reembolso

```bash
curl -s -b jar.txt http://localhost:3333/api/v1/reservations/VJ-ZY6HWA/cancellation-preview
```

```json
{"policy":"strict","paidCents":104700,"refundCents":52350,"refundPercent":50,"explanation":"Política rígida: reembolso de 50% até 7 dias antes do início."}
```

```bash
curl -s -b jar.txt -X POST http://localhost:3333/api/v1/reservations/VJ-ZY6HWA/cancel \
  -H 'Content-Type: application/json' -d '{"reason":"Mudança de planos"}'
```

A resposta é o detalhe da reserva com `status: "cancelled"`, `refundCents: 52350` e três transações em `payments`: a cobrança recusada, a cobrança aprovada e o reembolso simulado.

### 8. Listagem paginada e erro sem sessão

```bash
curl -s -b jar.txt 'http://localhost:3333/api/v1/reservations?page=1&pageSize=1'
```

O `meta` desta execução foi `{"page":1,"pageSize":1,"total":27,"totalPages":27}`.

```bash
curl -s -i http://localhost:3333/api/v1/reservations
```

```text
HTTP/1.1 401 Unauthorized
{"error":{"code":"UNAUTHENTICATED","message":"Entre na sua conta para continuar."}}
```

### 9. Renovar e encerrar a sessão

```bash
curl -s -b jar.txt -c jar.txt -X POST http://localhost:3333/api/v1/auth/refresh
curl -s -b jar.txt -c jar.txt -X POST http://localhost:3333/api/v1/auth/logout
```

O primeiro comando respondeu 200 e gravou novos cookies no jar (verificado); `logout` limpa os cookies.

## Endpoints

Tabela gerada a partir do Swagger (`/api/docs-json`), 190 operações agrupadas por tag. O prefixo `/api/v1` foi omitido dos caminhos. A coluna "Acesso" combina a segurança declarada no Swagger com os papéis exigidos pelos controllers (`@Public`, `@Roles`, guard de parceiro aprovado).

### notifications

| Método | Caminho | Acesso |
|---|---|---|
| `GET` | `/notifications` | autenticado |
| `GET` | `/notifications/unread-count` | autenticado |
| `PATCH` | `/notifications/read-all` | autenticado |
| `PATCH` | `/notifications/{id}/read` | autenticado |

### auth

| Método | Caminho | Acesso |
|---|---|---|
| `POST` | `/auth/register` | público |
| `POST` | `/auth/login` | público |
| `POST` | `/auth/refresh` | público |
| `POST` | `/auth/logout` | público |
| `GET` | `/auth/me` | autenticado |
| `POST` | `/auth/verify-email` | público |
| `POST` | `/auth/resend-verification` | público |
| `POST` | `/auth/forgot-password` | público |
| `POST` | `/auth/reset-password` | público |
| `PATCH` | `/auth/password` | autenticado |

### users

| Método | Caminho | Acesso |
|---|---|---|
| `GET` | `/users/me/profile` | autenticado |
| `PATCH` | `/users/me/profile` | autenticado |
| `POST` | `/users/me/avatar` | autenticado |
| `GET` | `/users/me/interests` | autenticado |
| `PUT` | `/users/me/interests` | autenticado |
| `GET` | `/users/me/export` | autenticado |
| `DELETE` | `/users/me` | autenticado |
| `GET` | `/users/me/cards` | autenticado |
| `POST` | `/users/me/cards` | autenticado |
| `PATCH` | `/users/me/cards/{id}` | autenticado |
| `DELETE` | `/users/me/cards/{id}` | autenticado |

### partners

| Método | Caminho | Acesso |
|---|---|---|
| `POST` | `/partners/apply` | autenticado |
| `GET` | `/partners/me` | autenticado |

### admin-partners

| Método | Caminho | Acesso |
|---|---|---|
| `GET` | `/admin/partners` | admin |
| `GET` | `/admin/partners/{id}` | admin |
| `POST` | `/admin/partners/{id}/approve` | admin |
| `POST` | `/admin/partners/{id}/reject` | admin |

### health

| Método | Caminho | Acesso |
|---|---|---|
| `GET` | `/health` | público |

### loyalty

| Método | Caminho | Acesso |
|---|---|---|
| `GET` | `/loyalty/account` | autenticado |
| `GET` | `/loyalty/transactions` | autenticado |
| `GET` | `/loyalty/benefits` | autenticado |
| `GET` | `/loyalty/coupons` | autenticado |
| `POST` | `/loyalty/benefits/{id}/redeem` | autenticado |

### admin-loyalty

| Método | Caminho | Acesso |
|---|---|---|
| `GET` | `/admin/benefits` | admin |
| `POST` | `/admin/benefits` | admin |
| `PATCH` | `/admin/benefits/{id}` | admin |
| `DELETE` | `/admin/benefits/{id}` | admin |
| `GET` | `/admin/coupons` | admin |
| `GET` | `/admin/coupons/analytics` | admin |
| `POST` | `/admin/coupons` | admin |
| `PATCH` | `/admin/coupons/{id}` | admin |
| `DELETE` | `/admin/coupons/{id}` | admin |

### reservations

| Método | Caminho | Acesso |
|---|---|---|
| `POST` | `/reservations/quote` | autenticado |
| `POST` | `/reservations` | autenticado |
| `GET` | `/reservations` | autenticado |
| `GET` | `/reservations/{code}` | autenticado |
| `GET` | `/reservations/{code}/cancellation-preview` | autenticado |
| `POST` | `/reservations/{code}/cancel` | autenticado |
| `PATCH` | `/reservations/{code}/change` | autenticado |

### partner-reservations

| Método | Caminho | Acesso |
|---|---|---|
| `GET` | `/partner/reservations` | parceiro (lodging_owner ou experience_provider) |
| `POST` | `/partner/reservations/{code}/complete` | parceiro (lodging_owner ou experience_provider) |
| `POST` | `/partner/reservations/{code}/cancel` | parceiro (lodging_owner ou experience_provider) |

### admin-reservations

| Método | Caminho | Acesso |
|---|---|---|
| `GET` | `/admin/reservations` | admin |

### payments

| Método | Caminho | Acesso |
|---|---|---|
| `POST` | `/reservations/{code}/pay` | autenticado |
| `GET` | `/reservations/{code}/receipt` | autenticado |
| `GET` | `/payments` | autenticado |
| `GET` | `/admin/transactions` | admin |

### reviews

| Método | Caminho | Acesso |
|---|---|---|
| `GET` | `/reviews/accommodation/{id}` | público |
| `GET` | `/reviews/experience/{id}` | público |
| `POST` | `/reviews` | autenticado |
| `GET` | `/reviews/mine` | autenticado |
| `GET` | `/reviews/pending` | autenticado |
| `POST` | `/reviews/{id}/reply` | autenticado |
| `POST` | `/reviews/{id}/report` | autenticado |

### partner-reviews

| Método | Caminho | Acesso |
|---|---|---|
| `GET` | `/partner/reviews` | parceiro (lodging_owner ou experience_provider) |

### admin-reviews

| Método | Caminho | Acesso |
|---|---|---|
| `GET` | `/admin/review-reports` | admin |
| `POST` | `/admin/review-reports/{id}/resolve` | admin |

### favorites

| Método | Caminho | Acesso |
|---|---|---|
| `GET` | `/favorites` | autenticado |
| `POST` | `/favorites` | autenticado |
| `GET` | `/favorites/ids` | autenticado |
| `DELETE` | `/favorites/{target}/{id}` | autenticado |

### itineraries

| Método | Caminho | Acesso |
|---|---|---|
| `GET` | `/itineraries/public` | autenticado |
| `GET` | `/itineraries/public/{slug}` | autenticado |
| `GET` | `/itineraries` | autenticado |
| `POST` | `/itineraries` | autenticado |
| `PATCH` | `/itineraries/{id}/items/reorder` | autenticado |
| `GET` | `/itineraries/{id}/summary` | autenticado |
| `GET` | `/itineraries/{id}` | autenticado |
| `PATCH` | `/itineraries/{id}` | autenticado |
| `DELETE` | `/itineraries/{id}` | autenticado |
| `PATCH` | `/itineraries/{id}/days/{dayId}` | autenticado |
| `GET` | `/itineraries/{id}/days/{dayId}/items` | autenticado |
| `POST` | `/itineraries/{id}/days/{dayId}/items` | autenticado |
| `PATCH` | `/itineraries/{id}/days/{dayId}/items/{itemId}` | autenticado |
| `DELETE` | `/itineraries/{id}/days/{dayId}/items/{itemId}` | autenticado |

### recommendations

| Método | Caminho | Acesso |
|---|---|---|
| `GET` | `/recommendations` | público |

### articles

| Método | Caminho | Acesso |
|---|---|---|
| `GET` | `/articles` | público |
| `GET` | `/articles/{slug}` | público |

### admin-articles

| Método | Caminho | Acesso |
|---|---|---|
| `GET` | `/admin/articles` | admin |
| `POST` | `/admin/articles` | admin |
| `GET` | `/admin/articles/{id}` | admin |
| `PATCH` | `/admin/articles/{id}` | admin |
| `DELETE` | `/admin/articles/{id}` | admin |

### promotions

| Método | Caminho | Acesso |
|---|---|---|
| `GET` | `/promotions/active` | público |

### admin-promotions

| Método | Caminho | Acesso |
|---|---|---|
| `GET` | `/admin/promotions` | admin |
| `POST` | `/admin/promotions` | admin |
| `PATCH` | `/admin/promotions/{id}` | admin |
| `DELETE` | `/admin/promotions/{id}` | admin |

### newsletter

| Método | Caminho | Acesso |
|---|---|---|
| `POST` | `/newsletter/subscribe` | público |
| `GET` | `/newsletter/confirm` | público |
| `GET` | `/newsletter/unsubscribe` | público |

### landing

| Método | Caminho | Acesso |
|---|---|---|
| `GET` | `/public/landing` | público |

### admin

| Método | Caminho | Acesso |
|---|---|---|
| `GET` | `/admin/dashboard` | admin |
| `GET` | `/admin/users` | admin |
| `PATCH` | `/admin/users/{id}/status` | admin |
| `PUT` | `/admin/users/{id}/roles` | admin |
| `GET` | `/admin/reports/reservations` | admin |
| `GET` | `/admin/reports/financial` | admin |
| `GET` | `/admin/audit-logs` | admin |

### partner

| Método | Caminho | Acesso |
|---|---|---|
| `GET` | `/partner/dashboard` | parceiro (lodging_owner ou experience_provider) |
| `GET` | `/partner/reports` | parceiro (lodging_owner ou experience_provider) |
| `GET` | `/partner/profile` | parceiro (lodging_owner ou experience_provider) |
| `PATCH` | `/partner/profile` | parceiro (lodging_owner ou experience_provider) |

### catalog

| Método | Caminho | Acesso |
|---|---|---|
| `GET` | `/categories` | público |
| `GET` | `/amenities` | público |

### admin-catalog

| Método | Caminho | Acesso |
|---|---|---|
| `GET` | `/admin/categories` | admin |
| `POST` | `/admin/categories` | admin |
| `PATCH` | `/admin/categories/{id}` | admin |
| `DELETE` | `/admin/categories/{id}` | admin |
| `GET` | `/admin/amenities` | admin |
| `POST` | `/admin/amenities` | admin |
| `PATCH` | `/admin/amenities/{id}` | admin |
| `DELETE` | `/admin/amenities/{id}` | admin |

### accommodations

| Método | Caminho | Acesso |
|---|---|---|
| `GET` | `/accommodations` | público |
| `GET` | `/accommodations/{slug}` | público |
| `GET` | `/accommodations/{slug}/availability` | público |

### partner-accommodations

| Método | Caminho | Acesso |
|---|---|---|
| `GET` | `/partner/accommodations` | proprietário (lodging_owner) |
| `POST` | `/partner/accommodations` | proprietário (lodging_owner) |
| `GET` | `/partner/accommodations/{id}` | proprietário (lodging_owner) |
| `PATCH` | `/partner/accommodations/{id}` | proprietário (lodging_owner) |
| `DELETE` | `/partner/accommodations/{id}` | proprietário (lodging_owner) |
| `POST` | `/partner/accommodations/{id}/submit` | proprietário (lodging_owner) |
| `PUT` | `/partner/accommodations/{id}/amenities` | proprietário (lodging_owner) |
| `GET` | `/partner/accommodations/{id}/photos` | proprietário (lodging_owner) |
| `POST` | `/partner/accommodations/{id}/photos` | proprietário (lodging_owner) |
| `PATCH` | `/partner/accommodations/{id}/photos/order` | proprietário (lodging_owner) |
| `DELETE` | `/partner/accommodations/{id}/photos/{photoId}` | proprietário (lodging_owner) |
| `GET` | `/partner/accommodations/{id}/units` | proprietário (lodging_owner) |
| `POST` | `/partner/accommodations/{id}/units` | proprietário (lodging_owner) |
| `GET` | `/partner/accommodations/{id}/units/{unitId}` | proprietário (lodging_owner) |
| `PATCH` | `/partner/accommodations/{id}/units/{unitId}` | proprietário (lodging_owner) |
| `DELETE` | `/partner/accommodations/{id}/units/{unitId}` | proprietário (lodging_owner) |
| `GET` | `/partner/units/{unitId}/availability` | proprietário (lodging_owner) |
| `PUT` | `/partner/units/{unitId}/availability` | proprietário (lodging_owner) |

### admin-listings

| Método | Caminho | Acesso |
|---|---|---|
| `GET` | `/admin/accommodations/{id}` | admin |
| `POST` | `/admin/accommodations/{id}/approve` | admin |
| `POST` | `/admin/accommodations/{id}/reject` | admin |
| `POST` | `/admin/accommodations/{id}/suspend` | admin |
| `POST` | `/admin/accommodations/{id}/reinstate` | admin |
| `GET` | `/admin/experiences/{id}` | admin |
| `POST` | `/admin/experiences/{id}/approve` | admin |
| `POST` | `/admin/experiences/{id}/reject` | admin |
| `POST` | `/admin/experiences/{id}/suspend` | admin |
| `POST` | `/admin/experiences/{id}/reinstate` | admin |
| `GET` | `/admin/listings` | admin |

### experiences

| Método | Caminho | Acesso |
|---|---|---|
| `GET` | `/experiences` | público |
| `GET` | `/experiences/{slug}` | público |

### partner-experiences

| Método | Caminho | Acesso |
|---|---|---|
| `GET` | `/partner/experiences` | prestador (experience_provider) |
| `POST` | `/partner/experiences` | prestador (experience_provider) |
| `GET` | `/partner/experiences/{id}` | prestador (experience_provider) |
| `PATCH` | `/partner/experiences/{id}` | prestador (experience_provider) |
| `DELETE` | `/partner/experiences/{id}` | prestador (experience_provider) |
| `POST` | `/partner/experiences/{id}/submit` | prestador (experience_provider) |
| `GET` | `/partner/experiences/{id}/photos` | prestador (experience_provider) |
| `POST` | `/partner/experiences/{id}/photos` | prestador (experience_provider) |
| `PATCH` | `/partner/experiences/{id}/photos/order` | prestador (experience_provider) |
| `DELETE` | `/partner/experiences/{id}/photos/{photoId}` | prestador (experience_provider) |
| `GET` | `/partner/experiences/{id}/sessions` | prestador (experience_provider) |
| `POST` | `/partner/experiences/{id}/sessions` | prestador (experience_provider) |
| `POST` | `/partner/experiences/{id}/sessions/bulk` | prestador (experience_provider) |
| `PATCH` | `/partner/experiences/{id}/sessions/{sessionId}` | prestador (experience_provider) |
| `POST` | `/partner/experiences/{id}/sessions/{sessionId}/cancel` | prestador (experience_provider) |
| `GET` | `/partner/experiences/{id}/sessions/{sessionId}/participants` | prestador (experience_provider) |

### geo

| Método | Caminho | Acesso |
|---|---|---|
| `GET` | `/regions` | público |
| `GET` | `/regions/{code}` | público |
| `GET` | `/destinations` | público |
| `GET` | `/destinations/{slug}` | público |

### admin-geo

| Método | Caminho | Acesso |
|---|---|---|
| `GET` | `/admin/regions` | admin |
| `PATCH` | `/admin/regions/{id}` | admin |
| `GET` | `/admin/destinations` | admin |
| `POST` | `/admin/destinations` | admin |
| `GET` | `/admin/destinations/{id}` | admin |
| `PATCH` | `/admin/destinations/{id}` | admin |
| `POST` | `/admin/destinations/{id}/publish` | admin |
| `POST` | `/admin/destinations/{id}/unpublish` | admin |
| `POST` | `/admin/destinations/{id}/feature` | admin |
| `POST` | `/admin/destinations/{id}/photos` | admin |
| `PATCH` | `/admin/destinations/{id}/photos/order` | admin |
| `DELETE` | `/admin/destinations/{id}/photos/{photoId}` | admin |
| `POST` | `/admin/destinations/{id}/points` | admin |
| `PATCH` | `/admin/destinations/{id}/points/{pointId}` | admin |
| `DELETE` | `/admin/destinations/{id}/points/{pointId}` | admin |

### search

| Método | Caminho | Acesso |
|---|---|---|
| `GET` | `/search` | público |
