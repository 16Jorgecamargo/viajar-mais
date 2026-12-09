# 4. Modelagem do banco de dados

SQLite com TypeORM. Convenções:

- Tabelas e colunas em `snake_case`, entidades em `PascalCase`.
- Chave primária `id` UUID (`varchar(36)`), exceto nas tabelas de referência pequenas (`role`, `permission`, `region`), que usam um `code` textual estável.
- Toda tabela de negócio tem `created_at` e `updated_at`. As que admitem exclusão lógica têm `deleted_at` (`@DeleteDateColumn`).
- Dinheiro em centavos (`integer`). Datas de estadia em `YYYY-MM-DD` (`varchar(10)`). Instantes em `datetime` UTC.
- Status são `varchar` com `CHECK`, gerados a partir dos enums do `packages/contracts`.
- `PRAGMA foreign_keys = ON` sempre ativo.

## Diagrama entidade-relacionamento

```mermaid
erDiagram
  USER ||--|| USER_PROFILE : tem
  USER }o--o{ ROLE : user_role
  ROLE }o--o{ PERMISSION : role_permission
  USER ||--o| PARTNER_PROFILE : solicita
  USER ||--o{ REFRESH_TOKEN : sessoes
  USER ||--o{ PASSWORD_RESET_TOKEN : recupera

  REGION ||--o{ DESTINATION : agrupa
  DESTINATION ||--o{ POINT_OF_INTEREST : possui
  DESTINATION ||--o{ DESTINATION_PHOTO : galeria
  CATEGORY ||--o{ DESTINATION : classifica

  PARTNER_PROFILE ||--o{ ACCOMMODATION : administra
  DESTINATION ||--o{ ACCOMMODATION : localiza
  CATEGORY ||--o{ ACCOMMODATION : tipo
  ACCOMMODATION ||--o{ ACCOMMODATION_PHOTO : galeria
  ACCOMMODATION }o--o{ AMENITY : accommodation_amenity
  ACCOMMODATION ||--o{ ACCOMMODATION_UNIT : oferece
  ACCOMMODATION_UNIT ||--o{ AVAILABILITY : calendario

  PARTNER_PROFILE ||--o{ EXPERIENCE : oferece
  DESTINATION ||--o{ EXPERIENCE : localiza
  CATEGORY ||--o{ EXPERIENCE : tipo
  EXPERIENCE ||--o{ EXPERIENCE_PHOTO : galeria
  EXPERIENCE ||--o{ EXPERIENCE_SESSION : sessoes

  USER ||--o{ RESERVATION : contrata
  RESERVATION ||--|{ RESERVATION_ITEM : itens
  ACCOMMODATION_UNIT ||--o{ RESERVATION_ITEM : reservado
  EXPERIENCE_SESSION ||--o{ RESERVATION_ITEM : reservado
  RESERVATION ||--o{ PAYMENT_TRANSACTION : pagamentos
  RESERVATION ||--o| RECEIPT : comprovante
  RESERVATION ||--o| REVIEW : avaliada
  COUPON |o--o{ RESERVATION : desconto

  REVIEW ||--o{ REVIEW_REPORT : denuncias
  USER ||--o{ FAVORITE : salva
  USER ||--o{ TRAVEL_ITINERARY : planeja
  TRAVEL_ITINERARY ||--o{ ITINERARY_DAY : dias
  ITINERARY_DAY ||--o{ ITINERARY_ITEM : atividades

  USER ||--o{ NOTIFICATION : recebe
  USER ||--|| LOYALTY_ACCOUNT : fidelidade
  LOYALTY_ACCOUNT ||--o{ LOYALTY_TRANSACTION : extrato
  BENEFIT ||--o{ LOYALTY_TRANSACTION : resgatado
  LOYALTY_TRANSACTION |o--o| COUPON : gera
  USER ||--o{ USER_INTEREST : prefere
  CATEGORY ||--o{ USER_INTEREST : interesse
  USER ||--o{ AUDIT_LOG : executa
  USER ||--o{ ARTICLE : escreve
```

## Entidades

### Identidade e acesso

| Entidade | Campos principais | Restrições e índices |
|---|---|---|
| `User` | id, email, password_hash, name, phone, status (`active`·`suspended`), push_topic, last_login_at, deleted_at | `email` único (minúsculo); `push_topic` único |
| `UserProfile` | user_id (PK/FK), avatar_url, bio, city, birth_date, marketing_opt_in, accepted_terms_at | 1:1 com User |
| `Role` | code (PK: `tourist`·`lodging_owner`·`experience_provider`·`admin`), name | O visitante não tem papel: é a ausência de sessão |
| `Permission` | code (PK, ex.: `accommodation.manage`), description | — |
| `user_role` | user_id, role_code | PK composta |
| `role_permission` | role_code, permission_code | PK composta |
| `PartnerProfile` | id, user_id (único), kind (`lodging`·`experience`), trade_name, document (CNPJ/CPF), phone, description, status (`pending`·`approved`·`rejected`·`suspended`), reviewed_by, reviewed_at, rejection_reason | Índice em `status`. RN03: o papel de parceiro só é concedido após `approved` |
| `RefreshToken` | id, user_id, token_hash, expires_at, revoked_at, replaced_by, user_agent | Índice em `token_hash` |
| `PasswordResetToken` | id, user_id, token_hash, expires_at, used_at | Expira em 30 min e só pode ser usado uma vez |

### Geografia e catálogo

| Entidade | Campos principais | Restrições |
|---|---|---|
| `Region` | code (PK, ex.: `litoral`), name, description, outline_path, color, sort_order | Os 11 contornos vêm de `paranaData.js` |
| `Destination` | id, slug, name (município), state (`PR`), region_code, category_id, summary, description, travel_tips, best_season, cover_image, is_featured, map_x, map_y, status (`draft`·`published`) | `slug` único; índices em `region_code` e `is_featured` |
| `PointOfInterest` | id, destination_id, name, description, kind | — |
| `DestinationPhoto` / `AccommodationPhoto` / `ExperiencePhoto` | id, owner_id, url, alt, sort_order | Três tabelas com FK real, em vez de uma polimórfica sem integridade |
| `Category` | id, scope (`destination`·`accommodation`·`experience`), slug, name, icon | Único em (`scope`, `slug`) |
| `Amenity` | id, slug, name, icon | `slug` único |

### Hospedagens

A modelagem separa três níveis:

1. **`Accommodation`** – o estabelecimento (hotel, pousada, chalé, resort, casa de temporada).
2. **`AccommodationUnit`** – o tipo de acomodação vendável (Duplo, Suíte, Chalé família), com capacidade, diária base e **quantidade de unidades físicas iguais**.
3. **`Availability`** – uma linha por tipo de acomodação e por data, com o total de unidades, as unidades já reservadas, um preço opcional do dia e um bloqueio opcional.

| Entidade | Campos principais | Restrições |
|---|---|---|
| `Accommodation` | id, partner_id, destination_id, category_id, slug, name, summary, description, address, house_rules, check_in_time, check_out_time, cancellation_policy (`flexible`·`moderate`·`strict`), status (`draft`·`pending_review`·`published`·`rejected`·`suspended`), rejection_reason, rating_avg, rating_count, booking_count, min_price_cents, deleted_at | `slug` único; índices em (`status`, `destination_id`), `partner_id`, `min_price_cents`, `rating_avg` |
| `accommodation_amenity` | accommodation_id, amenity_id | PK composta |
| `AccommodationUnit` | id, accommodation_id, name, description, capacity, bed_setup, base_price_cents, quantity, active | `CHECK capacity > 0 AND quantity > 0` |
| `Availability` | id, unit_id, date, total_units, reserved_units, price_cents (nulo = base), closed | **Único (`unit_id`, `date`)**; `CHECK reserved_units <= total_units` |

As linhas de `Availability` são geradas para 365 dias quando o tipo é criado e quando a quantidade muda. O parceiro edita preço e bloqueio por intervalo.

### Experiências

Modelo de disponibilidade separado (por sessão, não por data):

| Entidade | Campos principais | Restrições |
|---|---|---|
| `Experience` | id, partner_id, destination_id, category_id, slug, name, summary, description, meeting_point, duration_minutes, price_per_person_cents, max_capacity, min_age, included, cancellation_policy, status (mesmos de Accommodation), rating_avg, rating_count, booking_count, deleted_at | `slug` único; índices iguais aos de Accommodation |
| `ExperienceSession` | id, experience_id, starts_at, ends_at, capacity, reserved_seats, price_cents (nulo = preço da experiência), status (`open`·`cancelled`) | Índice (`experience_id`, `starts_at`); `CHECK reserved_seats <= capacity` |

### Reservas e pagamentos

| Entidade | Campos principais | Restrições |
|---|---|---|
| `Reservation` | id, code (ex.: `VJ-7K2Q9M`), user_id, kind (`lodging`·`experience`), accommodation_id ou experience_id, status (`pending_payment`·`confirmed`·`completed`·`cancelled`), check_in, check_out, nights, guests, subtotal_cents, discount_cents, total_cents, coupon_id, cancellation_policy (cópia), cancellation_reason, refund_cents, expires_at, confirmed_at, completed_at, cancelled_at, idempotency_key | `code` único; único (`user_id`, `idempotency_key`); índices em (`user_id`, `status`), (`accommodation_id`, `status`), (`experience_id`, `status`), `expires_at`; `CHECK` exatamente um alvo |
| `ReservationItem` | id, reservation_id, unit_id ou session_id, quantity, unit_price_cents (cópia), nights, line_total_cents | CHECK exatamente um alvo |
| `PaymentTransaction` | id, reservation_id, type (`charge`·`refund`), method (`demo_card`·`demo_pix`·`demo_boleto`), status (`approved`·`declined`·`refunded`), amount_cents, reference, failure_reason, processed_at | Índice `reservation_id`. Nenhum dado de cartão é guardado: só o método demonstrativo e o último dígito escolhido na simulação |
| `Receipt` | id, reservation_id (único), number, issued_at, snapshot (JSON) | RN17: o snapshot fica congelado no momento da emissão |
| `Coupon` | id, code, description, discount_type (`percent`·`fixed`), discount_value, min_total_cents, valid_from, valid_until, max_uses, used_count, user_id (nulo = público), active | `code` único |

**Máquina de estados da reserva**

```mermaid
stateDiagram-v2
  [*] --> pending_payment: criar (estoque reservado)
  pending_payment --> confirmed: pagamento aprovado
  pending_payment --> pending_payment: pagamento recusado (nova tentativa)
  pending_payment --> cancelled: expira em 15 min · cancelamento
  confirmed --> cancelled: cancelamento com reembolso pela política
  confirmed --> completed: data final passou (job) · parceiro conclui
  completed --> [*]
  cancelled --> [*]
```

**Política de cancelamento (RN10):**

| Política | Reembolso |
|---|---|
| `flexible` | 100% até 24 h antes |
| `moderate` | 100% até 5 dias antes; 50% depois |
| `strict` | 50% até 7 dias antes; 0 depois |

Uma reserva em `pending_payment` cancelada não gera reembolso, porque não houve cobrança.

**Alteração (RN11):** gera uma nova validação dentro da mesma transação. O estoque antigo é liberado, o novo é reservado, o preço é recalculado com as tarifas atuais e a diferença vira cobrança ou reembolso demonstrativo.

### Engajamento

| Entidade | Campos principais | Restrições |
|---|---|---|
| `Review` | id, reservation_id (único), user_id, accommodation_id ou experience_id, rating 1–5, title, comment, status (`published`·`hidden`), partner_reply | RN13: só nasce de reserva `completed` do próprio usuário; uma por reserva |
| `ReviewReport` | id, review_id, reporter_id, reason, status (`open`·`resolved`·`dismissed`), resolved_by, resolution_note | Único (`review_id`, `reporter_id`) |
| `Favorite` | id, user_id, accommodation_id ou experience_id | Único por usuário e alvo; CHECK exatamente um |
| `TravelItinerary` | id, user_id, title, destination_id, start_date, end_date, notes, visibility (`private`·`public`), slug | — |
| `ItineraryDay` | id, itinerary_id, day_number, date, title | Único (`itinerary_id`, `day_number`) |
| `ItineraryItem` | id, day_id, position, kind (`accommodation`·`experience`·`note`), accommodation_id, experience_id, reservation_id, start_time, end_time, note | RN15: o item nunca cria reserva; `reservation_id` só vincula uma existente |
| `UserInterest` | user_id, category_id | PK composta; base das recomendações |

### Fidelidade

| Entidade | Campos principais | Regra |
|---|---|---|
| `LoyaltyAccount` | user_id (PK), balance, lifetime_points, tier (`semente`·`pinhao`·`araucaria`) | Faixas por pontos acumulados |
| `LoyaltyTransaction` | id, account_id, type (`earn`·`redeem`·`reverse`), points, reservation_id, benefit_id, coupon_id, description | RN14: `earn` só quando a reserva passa a `completed`, 1 ponto a cada R$ 10 |
| `Benefit` | id, name, description, cost_points, discount_type, discount_value, active | O resgate gera um `Coupon` pessoal |

### Comunicação, conteúdo e auditoria

| Entidade | Campos principais |
|---|---|
| `Notification` | id, user_id, type, title, body, link, read_at, created_at · índice (`user_id`, `read_at`) |
| `Article` | id, slug, title, excerpt, body (markdown), cover_image, author_id, status, published_at |
| `NewsletterSubscription` | id, email (único), confirmed_at, confirm_token_hash, unsubscribed_at |
| `Promotion` | id, title, subtitle, coupon_id, season (`summer`·`autumn`·`winter`·`spring`), starts_at, ends_at, active · alimenta a barra promocional e a seção de temporadas |
| `AuditLog` | id, actor_id, action (ex.: `partner.approve`), entity, entity_id, payload (JSON), ip, created_at · índices (`entity`, `entity_id`) e `created_at` |

## Decisões de modelagem

1. **Contador por data em vez de reserva por unidade física.** Hóspedes reservam "um Duplo", não "o quarto 12". O contador `reserved_units` com atualização condicional elimina a corrida entre duas reservas simultâneas (D4).
2. **Experiência com modelo próprio.** Sessão tem início, fim e vagas; não há noites. Misturar os dois modelos foi proibido pelo prompt.
3. **Snapshot de preço e política no item da reserva.** O parceiro pode mudar a tarifa amanhã sem afetar reservas já confirmadas (RN12).
4. **Dois FKs opcionais com CHECK em vez de polimorfismo.** Favoritos, avaliações e itens de roteiro apontam para hospedagem ou experiência com integridade referencial real.
5. **Papéis e permissões em tabela.** O guard verifica papéis; as permissões ficam documentadas e consultáveis no painel administrativo.
6. **Visitante não é papel persistido.** É o estado sem sessão.
7. **Exclusão lógica só onde há histórico.** Usuários, hospedagens e experiências têm `deleted_at`, porque reservas antigas apontam para eles.
8. **Campos desnormalizados com atualização transacional.** `rating_avg`, `rating_count`, `booking_count` e `min_price_cents` deixam busca e ordenação rápidas e são recalculados na mesma transação do evento que os altera.

## Ajustes feitos na implementação (fase 3, onda 1)

A migration inicial (`backend/src/database/migrations/1796839646011-InitialSchema.ts`) segue as tabelas acima, com estes acréscimos:

| Tabela | Ajuste | Motivo |
|---|---|---|
| `refresh_token` | `family_id` (indexado) e `token_hash` único | A rotação mantém a família; reuso de um token já revogado revoga a família inteira, sem derrubar as sessões de outros aparelhos |
| `destination` | `municipality` | Destinos como Vila Velha (Ponta Grossa) e Ilha do Mel (Paranaguá) não são municípios. São 401 destinos: 399 municípios de `paranaData.js` + 2 recortes. Os 27 com ilustração ficam `published` e `is_featured`; os demais ficam `draft` |
| `region` | `color` atribuída por paleta própria | A landing não define cor por região |
| `reservation_item` | `label` | Texto congelado do item (ex.: "Duplo · 2 noites") para comprovante e histórico |
| `payment_transaction` | `card_last_digits`; `reference` único | Final do cartão de demonstração; referência idempotente |
| `receipt` | `number` único | Numeração do comprovante |
| `review` | `partner_replied_at` | Data da resposta do parceiro |
| `article` | `cover_alt`, `destination_id` | Texto alternativo da capa e vínculo opcional com destino |
| `loyalty_transaction` | único (`reservation_id`, `type`) | Garante um único `earn` por reserva (RN14) |
| Únicos de chave natural | `experience_session` (`experience_id`, `starts_at`), `accommodation_unit` (`accommodation_id`, `name`), `point_of_interest` (`destination_id`, `name`), `promotion.title`, `benefit.name` | Seeds idempotentes e proteção contra duplicidade |
| Controle de migrations | tabela `migration_history` | Nome explícito em vez de `migrations` |

Faixas de fidelidade usadas no seed: `semente` abaixo de 500 pontos acumulados, `pinhao` de 500 a 1.499, `araucaria` a partir de 1.500.

## Regras de catálogo e disponibilidade (fase 3, onda 2)

Nenhuma tabela mudou nesta onda: as regras abaixo usam o esquema da migration inicial.

| Tema | Decisão |
|---|---|
| Visibilidade pública | Hospedagem ou experiência só aparece com `status = published`, `deleted_at` nulo e parceiro `approved`. Destino só aparece com `status = published`. Um anúncio pode ficar em destino `draft` (a maioria dos 399 municípios); ele aparece na busca, mas a página do destino responde 404 |
| Edição de anúncio publicado | Permitida e mantém `published`. O status só muda por envio (`draft`/`rejected` → `pending_review`) e moderação (`approve` → `published`, `reject` → `rejected`, `suspend` → `suspended`, `reinstate` → `published`). O `slug` nasce do nome e não muda quando o nome é editado, para não quebrar links |
| Envio para análise | Hospedagem precisa de ao menos uma acomodação ativa. Recusa limpa o motivo no reenvio |
| RN03 nas rotas de parceiro | Perfil de parceiro ausente ou diferente de `approved` → 403 `PARTNER_NOT_APPROVED`; parceiro de outro tipo → 403 `FORBIDDEN`; recurso de outro parceiro → 404 |
| Geração de `availability` | Ao criar a acomodação: 365 linhas a partir de hoje (fuso de São Paulo) com `total_units = quantity`. Ao mudar a quantidade: cria as linhas que faltam e atualiza `total_units` só de hoje em diante, numa transação; se alguma data tiver `reserved_units` maior que a nova quantidade, nada muda e a API responde 409 |
| Edição por período | `PUT /partner/units/:unitId/availability` aceita até 366 dias, não aceita datas passadas, cria linhas ausentes e altera `price_cents` (nulo volta à diária base) e/ou `closed` |
| Exclusão de acomodação (tipo) | Bloqueada com 409 se houver unidades reservadas de hoje em diante. Se já houver `reservation_item` apontando para ela, vira `active = false` (o histórico mantém a FK); senão é apagada |
| Exclusão de anúncio | Exclusão lógica. Hospedagem: bloqueada se houver reserva `pending_payment`/`confirmed` com saída depois de hoje. Experiência: bloqueada se houver sessão futura aberta com vagas reservadas |
| `min_price_cents` | Recalculado na mesma transação de criar, editar ou excluir acomodação: menor diária base entre as ativas |
| Preço na busca | Sem datas: `min_price_cents` (ou a menor diária das acomodações que comportam `guests`). Com datas: total do período da acomodação mais barata livre em todas as noites (`reserved_units + 1 <= total_units`, `closed = 0`). Os filtros `minPrice`/`maxPrice` comparam a diária média |
| Sessões | Horários do cadastro em lote são do fuso de São Paulo; instantes passados e horários repetidos são ignorados (único `experience_id`, `starts_at`). Capacidade da sessão não passa de `max_capacity` da experiência nem fica abaixo de `reserved_seats`. Cancelar sessão com `reserved_seats > 0` responde 409 |
