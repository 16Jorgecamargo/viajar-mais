# Modelo lógico do banco de dados

Banco SQLite gerenciado pelo TypeORM. O esquema vem da migration `backend/src/database/migrations/1796839646011-InitialSchema.ts`; as tabelas abaixo foram extraídas por `PRAGMA` do banco migrado a partir dela (43 tabelas de negócio, mais a tabela de controle `migration_history`). O modelo entidade-relacionamento está em [../architecture/04_data_model.md](../architecture/04_data_model.md) e as classes de domínio em [class_diagram.md](class_diagram.md).

## Convenções

- Tabelas e colunas em `snake_case`. Chave primária `id` em UUID (`varchar`), exceto as tabelas de referência `role`, `permission` e `region`, cuja chave é um `code` textual, e as de junção, com chave composta.
- Toda tabela de negócio tem `created_at` e `updated_at` (padrão `now`). Têm `deleted_at` (exclusão lógica) usuários, hospedagens e experiências.
- Dinheiro em centavos (`integer`, colunas `*_cents`). Datas de estadia em `YYYY-MM-DD` (`varchar(10)`). Instantes em `datetime` UTC. Booleanos são `boolean` (0 ou 1).
- Status são `varchar` com `CHECK` gerado a partir dos enums do `packages/contracts`.
- `PRAGMA foreign_keys = ON`. A coluna "Chave" mostra a ação de exclusão quando diferente da padrão.
- Colunas indicadas como "não" em "Nulo" são `NOT NULL`. "Padrão" mostra o `DEFAULT`; `now` equivale a `datetime('now')`.

## Visão geral dos relacionamentos

```mermaid
erDiagram
  user ||--|| user_profile : tem
  user }o--o{ role : user_role
  role }o--o{ permission : role_permission
  user ||--o| partner_profile : solicita
  region ||--o{ destination : agrupa
  destination ||--o{ accommodation : localiza
  destination ||--o{ experience : localiza
  partner_profile ||--o{ accommodation : administra
  partner_profile ||--o{ experience : oferece
  accommodation ||--o{ accommodation_unit : oferece
  accommodation_unit ||--o{ availability : calendario
  experience ||--o{ experience_session : sessoes
  user ||--o{ reservation : contrata
  reservation ||--|{ reservation_item : itens
  reservation ||--o{ payment_transaction : pagamentos
  reservation ||--o| receipt : comprovante
  reservation ||--o| review : avaliacao
  user ||--o{ favorite : favorita
  user ||--o{ travel_itinerary : planeja
  travel_itinerary ||--o{ itinerary_day : dias
  itinerary_day ||--o{ itinerary_item : itens
  user ||--|| loyalty_account : pontos
  loyalty_account ||--o{ loyalty_transaction : extrato
  user ||--o{ notification : recebe
```

## Tabelas

### `accommodation`

| Coluna | Tipo | Nulo | Chave | Padrão |
|---|---|---|---|---|
| `id` | varchar | não | PK |  |
| `partner_id` | varchar(36) | não | FK → partner_profile.id (RESTRICT) |  |
| `destination_id` | varchar(36) | não | FK → destination.id (RESTRICT) |  |
| `category_id` | varchar(36) | não | FK → category.id (RESTRICT) |  |
| `slug` | varchar(120) | não |  |  |
| `name` | varchar(120) | não |  |  |
| `summary` | varchar(300) | não |  |  |
| `description` | text | não |  |  |
| `address` | varchar(200) | não |  |  |
| `house_rules` | text | sim |  |  |
| `check_in_time` | varchar(5) | não |  | '14:00' |
| `check_out_time` | varchar(5) | não |  | '11:00' |
| `cancellation_policy` | varchar(20) | não |  | 'moderate' |
| `status` | varchar(20) | não |  | 'draft' |
| `rejection_reason` | varchar(500) | sim |  |  |
| `rating_avg` | real | não |  | 0 |
| `rating_count` | integer | não |  | 0 |
| `booking_count` | integer | não |  | 0 |
| `min_price_cents` | integer | sim |  |  |
| `created_at` | datetime | não |  | now |
| `updated_at` | datetime | não |  | now |
| `deleted_at` | datetime | sim |  |  |

Índices: `IDX_accommodation_status_destination` (status, destination_id); `IDX_accommodation_partner` (partner_id); `IDX_accommodation_min_price` (min_price_cents); `IDX_accommodation_rating` (rating_avg); `IDX_accommodation_category` (category_id); `UQ_accommodation_slug` (slug) único

Restrições CHECK: `CHK_accommodation_rating: "rating_avg" >= 0 AND "rating_avg" <= 5 AND "rating_count" >= 0`; `CHK_accommodation_status: "status" IN ('draft', 'pending_review', 'published', 'rejected', 'suspended')`

### `accommodation_amenity`

| Coluna | Tipo | Nulo | Chave | Padrão |
|---|---|---|---|---|
| `accommodation_id` | varchar | não | PK, FK → accommodation.id (CASCADE) |  |
| `amenity_id` | varchar | não | PK, FK → amenity.id (CASCADE) |  |

Índices: `IDX_cdbac8b80853f5607d1afb342d` (amenity_id); `IDX_c7ed60ccb7c123d5e2784b0a18` (accommodation_id)

### `accommodation_photo`

| Coluna | Tipo | Nulo | Chave | Padrão |
|---|---|---|---|---|
| `id` | varchar | não | PK |  |
| `accommodation_id` | varchar(36) | não | FK → accommodation.id (CASCADE) |  |
| `url` | varchar(300) | não |  |  |
| `alt` | varchar(300) | não |  |  |
| `sort_order` | integer | não |  | 0 |
| `created_at` | datetime | não |  | now |
| `updated_at` | datetime | não |  | now |

Índices: `IDX_accommodation_photo_owner` (accommodation_id, sort_order)

### `accommodation_unit`

| Coluna | Tipo | Nulo | Chave | Padrão |
|---|---|---|---|---|
| `id` | varchar | não | PK |  |
| `accommodation_id` | varchar(36) | não | FK → accommodation.id (CASCADE) |  |
| `name` | varchar(120) | não |  |  |
| `description` | text | sim |  |  |
| `capacity` | integer | não |  |  |
| `bed_setup` | varchar(160) | sim |  |  |
| `base_price_cents` | integer | não |  |  |
| `quantity` | integer | não |  |  |
| `active` | boolean | não |  | 1 |
| `created_at` | datetime | não |  | now |
| `updated_at` | datetime | não |  | now |

Índices: `IDX_accommodation_unit_accommodation` (accommodation_id); `UQ_accommodation_unit_name` (accommodation_id, name) único

Restrições CHECK: `CHK_accommodation_unit_capacity: "capacity" > 0 AND "quantity" > 0 AND "base_price_cents" >= 0`

### `amenity`

| Coluna | Tipo | Nulo | Chave | Padrão |
|---|---|---|---|---|
| `id` | varchar | não | PK |  |
| `slug` | varchar(80) | não |  |  |
| `name` | varchar(80) | não |  |  |
| `icon` | varchar(40) | sim |  |  |
| `created_at` | datetime | não |  | now |
| `updated_at` | datetime | não |  | now |

Índices: `UQ_amenity_slug` (slug) único

### `article`

| Coluna | Tipo | Nulo | Chave | Padrão |
|---|---|---|---|---|
| `id` | varchar | não | PK |  |
| `slug` | varchar(140) | não |  |  |
| `title` | varchar(160) | não |  |  |
| `excerpt` | varchar(300) | não |  |  |
| `body` | text | não |  |  |
| `cover_image` | varchar(300) | sim |  |  |
| `cover_alt` | varchar(300) | sim |  |  |
| `author_id` | varchar(36) | não | FK → user.id (RESTRICT) |  |
| `destination_id` | varchar(36) | sim | FK → destination.id (SET NULL) |  |
| `status` | varchar(20) | não |  | 'draft' |
| `published_at` | datetime | sim |  |  |
| `created_at` | datetime | não |  | now |
| `updated_at` | datetime | não |  | now |

Índices: `IDX_article_status_published` (status, published_at); `UQ_article_slug` (slug) único

Restrições CHECK: `CHK_article_status: "status" IN ('draft', 'published')`

### `audit_log`

| Coluna | Tipo | Nulo | Chave | Padrão |
|---|---|---|---|---|
| `id` | varchar | não | PK |  |
| `actor_id` | varchar(36) | sim | FK → user.id (SET NULL) |  |
| `action` | varchar(80) | não |  |  |
| `entity` | varchar(60) | não |  |  |
| `entity_id` | varchar(60) | sim |  |  |
| `payload` | text | sim |  |  |
| `ip` | varchar(60) | sim |  |  |
| `created_at` | datetime | não |  | now |

Índices: `IDX_audit_log_entity` (entity, entity_id); `IDX_audit_log_created_at` (created_at); `IDX_audit_log_actor` (actor_id)

### `availability`

| Coluna | Tipo | Nulo | Chave | Padrão |
|---|---|---|---|---|
| `id` | varchar | não | PK |  |
| `unit_id` | varchar(36) | não | FK → accommodation_unit.id (CASCADE) |  |
| `date` | varchar(10) | não |  |  |
| `total_units` | integer | não |  |  |
| `reserved_units` | integer | não |  | 0 |
| `price_cents` | integer | sim |  |  |
| `closed` | boolean | não |  | 0 |
| `created_at` | datetime | não |  | now |
| `updated_at` | datetime | não |  | now |

Índices: `UQ_availability_unit_date` (unit_id, date) único; `IDX_availability_date` (date)

Restrições CHECK: `CHK_availability_price: "price_cents" IS NULL OR "price_cents" >= 0`

### `benefit`

| Coluna | Tipo | Nulo | Chave | Padrão |
|---|---|---|---|---|
| `id` | varchar | não | PK |  |
| `name` | varchar(120) | não |  |  |
| `description` | varchar(300) | não |  |  |
| `cost_points` | integer | não |  |  |
| `discount_type` | varchar(20) | não |  |  |
| `discount_value` | integer | não |  |  |
| `active` | boolean | não |  | 1 |
| `created_at` | datetime | não |  | now |
| `updated_at` | datetime | não |  | now |

Índices: `UQ_benefit_name` (name) único

Restrições CHECK: `CHK_benefit_values: "cost_points" > 0 AND "discount_value" > 0 AND ("discount_type" <> 'percent' OR "discount_value" <= 100)`

### `category`

| Coluna | Tipo | Nulo | Chave | Padrão |
|---|---|---|---|---|
| `id` | varchar | não | PK |  |
| `scope` | varchar(20) | não |  |  |
| `slug` | varchar(80) | não |  |  |
| `name` | varchar(80) | não |  |  |
| `icon` | varchar(40) | sim |  |  |
| `created_at` | datetime | não |  | now |
| `updated_at` | datetime | não |  | now |

Índices: `UQ_category_scope_slug` (scope, slug) único

Restrições CHECK: `CHK_category_scope: "scope" IN ('destination', 'accommodation', 'experience')`

### `coupon`

| Coluna | Tipo | Nulo | Chave | Padrão |
|---|---|---|---|---|
| `id` | varchar | não | PK |  |
| `code` | varchar(40) | não |  |  |
| `description` | varchar(200) | não |  |  |
| `discount_type` | varchar(20) | não |  |  |
| `discount_value` | integer | não |  |  |
| `min_total_cents` | integer | não |  | 0 |
| `valid_from` | datetime | sim |  |  |
| `valid_until` | datetime | sim |  |  |
| `max_uses` | integer | sim |  |  |
| `used_count` | integer | não |  | 0 |
| `user_id` | varchar(36) | sim | FK → user.id (CASCADE) |  |
| `active` | boolean | não |  | 1 |
| `created_at` | datetime | não |  | now |
| `updated_at` | datetime | não |  | now |

Índices: `IDX_coupon_user` (user_id); `UQ_coupon_code` (code) único

Restrições CHECK: `CHK_coupon_values: "discount_value" > 0 AND ("discount_type" <> 'percent' OR "discount_value" <= 100) AND "min_total_cents" >= 0 AND "used_count" >= 0 AND ("max_uses" IS NULL OR "used_count" <= "max_u`

### `destination`

| Coluna | Tipo | Nulo | Chave | Padrão |
|---|---|---|---|---|
| `id` | varchar | não | PK |  |
| `slug` | varchar(120) | não |  |  |
| `name` | varchar(120) | não |  |  |
| `municipality` | varchar(120) | não |  |  |
| `state` | varchar(2) | não |  | 'PR' |
| `region_code` | varchar(40) | não | FK → region.code (RESTRICT) |  |
| `category_id` | varchar(36) | sim | FK → category.id (SET NULL) |  |
| `summary` | varchar(300) | sim |  |  |
| `description` | text | sim |  |  |
| `travel_tips` | text | sim |  |  |
| `best_season` | varchar(120) | sim |  |  |
| `cover_image` | varchar(300) | sim |  |  |
| `is_featured` | boolean | não |  | 0 |
| `map_x` | real | sim |  |  |
| `map_y` | real | sim |  |  |
| `status` | varchar(20) | não |  | 'draft' |
| `created_at` | datetime | não |  | now |
| `updated_at` | datetime | não |  | now |

Índices: `IDX_destination_region` (region_code); `IDX_destination_featured` (is_featured); `IDX_destination_status` (status); `UQ_destination_slug` (slug) único

Restrições CHECK: `CHK_destination_status: "status" IN ('draft', 'published')`

### `destination_photo`

| Coluna | Tipo | Nulo | Chave | Padrão |
|---|---|---|---|---|
| `id` | varchar | não | PK |  |
| `destination_id` | varchar(36) | não | FK → destination.id (CASCADE) |  |
| `url` | varchar(300) | não |  |  |
| `alt` | varchar(300) | não |  |  |
| `sort_order` | integer | não |  | 0 |
| `created_at` | datetime | não |  | now |
| `updated_at` | datetime | não |  | now |

Índices: `IDX_destination_photo_owner` (destination_id, sort_order)

### `experience`

| Coluna | Tipo | Nulo | Chave | Padrão |
|---|---|---|---|---|
| `id` | varchar | não | PK |  |
| `partner_id` | varchar(36) | não | FK → partner_profile.id (RESTRICT) |  |
| `destination_id` | varchar(36) | não | FK → destination.id (RESTRICT) |  |
| `category_id` | varchar(36) | não | FK → category.id (RESTRICT) |  |
| `slug` | varchar(120) | não |  |  |
| `name` | varchar(120) | não |  |  |
| `summary` | varchar(300) | não |  |  |
| `description` | text | não |  |  |
| `meeting_point` | varchar(200) | não |  |  |
| `duration_minutes` | integer | não |  |  |
| `price_per_person_cents` | integer | não |  |  |
| `max_capacity` | integer | não |  |  |
| `min_age` | integer | não |  | 0 |
| `included` | text | sim |  |  |
| `cancellation_policy` | varchar(20) | não |  | 'flexible' |
| `status` | varchar(20) | não |  | 'draft' |
| `rejection_reason` | varchar(500) | sim |  |  |
| `rating_avg` | real | não |  | 0 |
| `rating_count` | integer | não |  | 0 |
| `booking_count` | integer | não |  | 0 |
| `created_at` | datetime | não |  | now |
| `updated_at` | datetime | não |  | now |
| `deleted_at` | datetime | sim |  |  |

Índices: `IDX_experience_status_destination` (status, destination_id); `IDX_experience_partner` (partner_id); `IDX_experience_price` (price_per_person_cents); `IDX_experience_rating` (rating_avg); `IDX_experience_category` (category_id); `UQ_experience_slug` (slug) único

Restrições CHECK: `CHK_experience_rating: "rating_avg" >= 0 AND "rating_avg" <= 5 AND "rating_count" >= 0`; `CHK_experience_cancellation_policy: "cancellation_policy" IN ('flexible', 'moderate', 'strict')`

### `experience_photo`

| Coluna | Tipo | Nulo | Chave | Padrão |
|---|---|---|---|---|
| `id` | varchar | não | PK |  |
| `experience_id` | varchar(36) | não | FK → experience.id (CASCADE) |  |
| `url` | varchar(300) | não |  |  |
| `alt` | varchar(300) | não |  |  |
| `sort_order` | integer | não |  | 0 |
| `created_at` | datetime | não |  | now |
| `updated_at` | datetime | não |  | now |

Índices: `IDX_experience_photo_owner` (experience_id, sort_order)

### `experience_session`

| Coluna | Tipo | Nulo | Chave | Padrão |
|---|---|---|---|---|
| `id` | varchar | não | PK |  |
| `experience_id` | varchar(36) | não | FK → experience.id (CASCADE) |  |
| `starts_at` | datetime | não |  |  |
| `ends_at` | datetime | não |  |  |
| `capacity` | integer | não |  |  |
| `reserved_seats` | integer | não |  | 0 |
| `price_cents` | integer | sim |  |  |
| `status` | varchar(20) | não |  | 'open' |
| `created_at` | datetime | não |  | now |
| `updated_at` | datetime | não |  | now |

Índices: `UQ_experience_session_start` (experience_id, starts_at) único; `IDX_experience_session_starts_at` (starts_at)

Restrições CHECK: `CHK_experience_session_period: "ends_at" > "starts_at"`; `CHK_experience_session_status: "status" IN ('open', 'cancelled')`

### `favorite`

| Coluna | Tipo | Nulo | Chave | Padrão |
|---|---|---|---|---|
| `id` | varchar | não | PK |  |
| `user_id` | varchar(36) | não | FK → user.id (CASCADE) |  |
| `accommodation_id` | varchar(36) | sim | FK → accommodation.id (CASCADE) |  |
| `experience_id` | varchar(36) | sim | FK → experience.id (CASCADE) |  |
| `created_at` | datetime | não |  | now |

Índices: `UQ_favorite_user_accommodation` (user_id, accommodation_id) único; `UQ_favorite_user_experience` (user_id, experience_id) único

Restrições CHECK: `CHK_favorite_target: ("accommodation_id" IS NOT NULL) + ("experience_id" IS NOT NULL) = 1`

### `itinerary_day`

| Coluna | Tipo | Nulo | Chave | Padrão |
|---|---|---|---|---|
| `id` | varchar | não | PK |  |
| `itinerary_id` | varchar(36) | não | FK → travel_itinerary.id (CASCADE) |  |
| `day_number` | integer | não |  |  |
| `date` | varchar(10) | sim |  |  |
| `title` | varchar(120) | sim |  |  |
| `created_at` | datetime | não |  | now |
| `updated_at` | datetime | não |  | now |

Índices: `UQ_itinerary_day_number` (itinerary_id, day_number) único

Restrições CHECK: `CHK_itinerary_day_number: "day_number" > 0`

### `itinerary_item`

| Coluna | Tipo | Nulo | Chave | Padrão |
|---|---|---|---|---|
| `id` | varchar | não | PK |  |
| `day_id` | varchar(36) | não | FK → itinerary_day.id (CASCADE) |  |
| `position` | integer | não |  | 0 |
| `kind` | varchar(20) | não |  |  |
| `accommodation_id` | varchar(36) | sim | FK → accommodation.id (SET NULL) |  |
| `experience_id` | varchar(36) | sim | FK → experience.id (SET NULL) |  |
| `reservation_id` | varchar(36) | sim | FK → reservation.id (SET NULL) |  |
| `start_time` | varchar(5) | sim |  |  |
| `end_time` | varchar(5) | sim |  |  |
| `note` | text | sim |  |  |
| `created_at` | datetime | não |  | now |
| `updated_at` | datetime | não |  | now |

Índices: `IDX_itinerary_item_day_position` (day_id, position)

Restrições CHECK: `CHK_itinerary_item_target: ("kind" = 'note' AND "accommodation_id" IS NULL AND "experience_id" IS NULL) OR ("kind" = 'accommodation' AND "accommodation_id" IS NOT NULL AND "experience_id" IS NULL) OR `

### `loyalty_account`

| Coluna | Tipo | Nulo | Chave | Padrão |
|---|---|---|---|---|
| `user_id` | varchar(36) | não | PK, FK → user.id (CASCADE) |  |
| `balance` | integer | não |  | 0 |
| `lifetime_points` | integer | não |  | 0 |
| `tier` | varchar(20) | não |  | 'semente' |
| `created_at` | datetime | não |  | now |
| `updated_at` | datetime | não |  | now |

Restrições CHECK: `CHK_loyalty_account_points: "balance" >= 0 AND "lifetime_points" >= 0`

### `loyalty_transaction`

| Coluna | Tipo | Nulo | Chave | Padrão |
|---|---|---|---|---|
| `id` | varchar | não | PK |  |
| `account_id` | varchar(36) | não | FK → loyalty_account.user_id (CASCADE) |  |
| `type` | varchar(20) | não |  |  |
| `points` | integer | não |  |  |
| `reservation_id` | varchar(36) | sim | FK → reservation.id (SET NULL) |  |
| `benefit_id` | varchar(36) | sim | FK → benefit.id (SET NULL) |  |
| `coupon_id` | varchar(36) | sim | FK → coupon.id (SET NULL) |  |
| `description` | varchar(200) | não |  |  |
| `created_at` | datetime | não |  | now |
| `updated_at` | datetime | não |  | now |

Índices: `IDX_loyalty_transaction_account` (account_id, created_at); `UQ_loyalty_transaction_reservation_type` (reservation_id, type) único

Restrições CHECK: `CHK_loyalty_transaction_points: "points" > 0`

### `newsletter_subscription`

| Coluna | Tipo | Nulo | Chave | Padrão |
|---|---|---|---|---|
| `id` | varchar | não | PK |  |
| `email` | varchar(160) | não |  |  |
| `confirmed_at` | datetime | sim |  |  |
| `confirm_token_hash` | varchar(64) | sim |  |  |
| `unsubscribed_at` | datetime | sim |  |  |
| `created_at` | datetime | não |  | now |
| `updated_at` | datetime | não |  | now |

Índices: `UQ_newsletter_subscription_email` (email) único

### `notification`

| Coluna | Tipo | Nulo | Chave | Padrão |
|---|---|---|---|---|
| `id` | varchar | não | PK |  |
| `user_id` | varchar(36) | não | FK → user.id (CASCADE) |  |
| `type` | varchar(40) | não |  |  |
| `title` | varchar(160) | não |  |  |
| `body` | text | não |  |  |
| `link` | varchar(300) | sim |  |  |
| `read_at` | datetime | sim |  |  |
| `created_at` | datetime | não |  | now |

Índices: `IDX_notification_user_read` (user_id, read_at); `IDX_notification_user_created` (user_id, created_at)

Restrições CHECK: `CHK_notification_type: "type" IN ('reservation_created', 'reservation_confirmed', 'payment_declined', 'reservation_cancelled', 'reservation_changed', 'reservation_completed', 'reservation_expired', 'r`

### `partner_profile`

| Coluna | Tipo | Nulo | Chave | Padrão |
|---|---|---|---|---|
| `id` | varchar | não | PK |  |
| `user_id` | varchar(36) | não | FK → user.id (CASCADE) |  |
| `kind` | varchar(20) | não |  |  |
| `trade_name` | varchar(120) | não |  |  |
| `document` | varchar(14) | não |  |  |
| `phone` | varchar(20) | não |  |  |
| `description` | text | não |  |  |
| `status` | varchar(20) | não |  | 'pending' |
| `reviewed_by` | varchar(36) | sim | FK → user.id (SET NULL) |  |
| `reviewed_at` | datetime | sim |  |  |
| `rejection_reason` | varchar(500) | sim |  |  |
| `created_at` | datetime | não |  | now |
| `updated_at` | datetime | não |  | now |

Índices: `IDX_partner_profile_status` (status); `UQ_partner_profile_user` (user_id) único

Restrições CHECK: `CHK_partner_profile_status: "status" IN ('pending', 'approved', 'rejected', 'suspended')`

### `password_reset_token`

| Coluna | Tipo | Nulo | Chave | Padrão |
|---|---|---|---|---|
| `id` | varchar | não | PK |  |
| `user_id` | varchar(36) | não | FK → user.id (CASCADE) |  |
| `token_hash` | varchar(64) | não |  |  |
| `expires_at` | datetime | não |  |  |
| `used_at` | datetime | sim |  |  |
| `created_at` | datetime | não |  | now |
| `updated_at` | datetime | não |  | now |

Índices: `IDX_password_reset_token_user` (user_id); `UQ_password_reset_token_hash` (token_hash) único

### `payment_transaction`

| Coluna | Tipo | Nulo | Chave | Padrão |
|---|---|---|---|---|
| `id` | varchar | não | PK |  |
| `reservation_id` | varchar(36) | não | FK → reservation.id (RESTRICT) |  |
| `type` | varchar(20) | não |  |  |
| `method` | varchar(20) | não |  |  |
| `status` | varchar(20) | não |  |  |
| `amount_cents` | integer | não |  |  |
| `reference` | varchar(40) | não |  |  |
| `card_last_digits` | varchar(4) | sim |  |  |
| `failure_reason` | varchar(300) | sim |  |  |
| `processed_at` | datetime | não |  |  |
| `created_at` | datetime | não |  | now |
| `updated_at` | datetime | não |  | now |

Índices: `IDX_payment_transaction_reservation` (reservation_id); `UQ_payment_transaction_reference` (reference) único

Restrições CHECK: `CHK_payment_transaction_amount: "amount_cents" >= 0`; `CHK_payment_transaction_method: "method" IN ('demo_card', 'demo_pix', 'demo_boleto')`

### `permission`

| Coluna | Tipo | Nulo | Chave | Padrão |
|---|---|---|---|---|
| `code` | varchar(80) | não | PK |  |
| `description` | varchar(200) | não |  |  |
| `created_at` | datetime | não |  | now |
| `updated_at` | datetime | não |  | now |

### `point_of_interest`

| Coluna | Tipo | Nulo | Chave | Padrão |
|---|---|---|---|---|
| `id` | varchar | não | PK |  |
| `destination_id` | varchar(36) | não | FK → destination.id (CASCADE) |  |
| `name` | varchar(120) | não |  |  |
| `description` | text | sim |  |  |
| `kind` | varchar(40) | não |  |  |
| `created_at` | datetime | não |  | now |
| `updated_at` | datetime | não |  | now |

Índices: `UQ_point_of_interest_destination_name` (destination_id, name) único

### `promotion`

| Coluna | Tipo | Nulo | Chave | Padrão |
|---|---|---|---|---|
| `id` | varchar | não | PK |  |
| `title` | varchar(120) | não |  |  |
| `subtitle` | varchar(300) | não |  |  |
| `coupon_id` | varchar(36) | sim | FK → coupon.id (SET NULL) |  |
| `season` | varchar(20) | não |  |  |
| `starts_at` | datetime | não |  |  |
| `ends_at` | datetime | não |  |  |
| `active` | boolean | não |  | 1 |
| `created_at` | datetime | não |  | now |
| `updated_at` | datetime | não |  | now |

Índices: `IDX_promotion_active_period` (active, starts_at, ends_at); `UQ_promotion_title` (title) único

Restrições CHECK: `CHK_promotion_period: "ends_at" > "starts_at"`

### `receipt`

| Coluna | Tipo | Nulo | Chave | Padrão |
|---|---|---|---|---|
| `id` | varchar | não | PK |  |
| `reservation_id` | varchar(36) | não | FK → reservation.id (RESTRICT) |  |
| `number` | varchar(30) | não |  |  |
| `issued_at` | datetime | não |  |  |
| `snapshot` | text | não |  |  |
| `created_at` | datetime | não |  | now |
| `updated_at` | datetime | não |  | now |

Índices: `UQ_receipt_number` (number) único; `UQ_receipt_reservation` (reservation_id) único

### `refresh_token`

| Coluna | Tipo | Nulo | Chave | Padrão |
|---|---|---|---|---|
| `id` | varchar | não | PK |  |
| `user_id` | varchar(36) | não | FK → user.id (CASCADE) |  |
| `family_id` | varchar(36) | não |  |  |
| `token_hash` | varchar(64) | não |  |  |
| `expires_at` | datetime | não |  |  |
| `revoked_at` | datetime | sim |  |  |
| `replaced_by` | varchar(36) | sim |  |  |
| `user_agent` | varchar(300) | sim |  |  |
| `created_at` | datetime | não |  | now |
| `updated_at` | datetime | não |  | now |

Índices: `IDX_refresh_token_user` (user_id); `IDX_refresh_token_family` (family_id); `UQ_refresh_token_hash` (token_hash) único

### `region`

| Coluna | Tipo | Nulo | Chave | Padrão |
|---|---|---|---|---|
| `code` | varchar(40) | não | PK |  |
| `name` | varchar(80) | não |  |  |
| `description` | text | não |  |  |
| `outline_path` | text | não |  |  |
| `color` | varchar(9) | não |  |  |
| `sort_order` | integer | não |  | 0 |
| `created_at` | datetime | não |  | now |
| `updated_at` | datetime | não |  | now |

### `reservation`

| Coluna | Tipo | Nulo | Chave | Padrão |
|---|---|---|---|---|
| `id` | varchar | não | PK |  |
| `code` | varchar(12) | não |  |  |
| `user_id` | varchar(36) | não | FK → user.id (RESTRICT) |  |
| `kind` | varchar(20) | não |  |  |
| `accommodation_id` | varchar(36) | sim | FK → accommodation.id (RESTRICT) |  |
| `experience_id` | varchar(36) | sim | FK → experience.id (RESTRICT) |  |
| `status` | varchar(20) | não |  | 'pending_payment' |
| `check_in` | varchar(10) | sim |  |  |
| `check_out` | varchar(10) | sim |  |  |
| `nights` | integer | sim |  |  |
| `guests` | integer | não |  |  |
| `subtotal_cents` | integer | não |  |  |
| `discount_cents` | integer | não |  | 0 |
| `total_cents` | integer | não |  |  |
| `coupon_id` | varchar(36) | sim | FK → coupon.id (SET NULL) |  |
| `cancellation_policy` | varchar(20) | não |  |  |
| `cancellation_reason` | varchar(500) | sim |  |  |
| `refund_cents` | integer | não |  | 0 |
| `expires_at` | datetime | sim |  |  |
| `confirmed_at` | datetime | sim |  |  |
| `completed_at` | datetime | sim |  |  |
| `cancelled_at` | datetime | sim |  |  |
| `idempotency_key` | varchar(64) | não |  |  |
| `created_at` | datetime | não |  | now |
| `updated_at` | datetime | não |  | now |

Índices: `UQ_reservation_user_idempotency` (user_id, idempotency_key) único; `IDX_reservation_user_status` (user_id, status); `IDX_reservation_accommodation_status` (accommodation_id, status); `IDX_reservation_experience_status` (experience_id, status); `IDX_reservation_expires_at` (expires_at); `UQ_reservation_code` (code) único

Restrições CHECK: `CHK_reservation_amounts: "subtotal_cents" >= 0 AND "discount_cents" >= 0 AND "total_cents" >= 0 AND "refund_cents" >= 0 AND "guests" > 0`; `CHK_reservation_cancellation_policy: "cancellation_policy" IN ('flexible', 'moderate', 'strict')`; `CHK_reservation_kind: "kind" IN ('lodging', 'experience')`

### `reservation_item`

| Coluna | Tipo | Nulo | Chave | Padrão |
|---|---|---|---|---|
| `id` | varchar | não | PK |  |
| `reservation_id` | varchar(36) | não | FK → reservation.id (CASCADE) |  |
| `unit_id` | varchar(36) | sim | FK → accommodation_unit.id (RESTRICT) |  |
| `session_id` | varchar(36) | sim | FK → experience_session.id (RESTRICT) |  |
| `label` | varchar(160) | não |  |  |
| `quantity` | integer | não |  |  |
| `unit_price_cents` | integer | não |  |  |
| `nights` | integer | sim |  |  |
| `line_total_cents` | integer | não |  |  |
| `created_at` | datetime | não |  | now |
| `updated_at` | datetime | não |  | now |

Índices: `IDX_reservation_item_reservation` (reservation_id); `IDX_reservation_item_unit` (unit_id); `IDX_reservation_item_session` (session_id)

Restrições CHECK: `CHK_reservation_item_amounts: "quantity" > 0 AND "unit_price_cents" >= 0 AND "line_total_cents" >= 0`

### `review`

| Coluna | Tipo | Nulo | Chave | Padrão |
|---|---|---|---|---|
| `id` | varchar | não | PK |  |
| `reservation_id` | varchar(36) | não | FK → reservation.id (RESTRICT) |  |
| `user_id` | varchar(36) | não | FK → user.id (RESTRICT) |  |
| `accommodation_id` | varchar(36) | sim | FK → accommodation.id (RESTRICT) |  |
| `experience_id` | varchar(36) | sim | FK → experience.id (RESTRICT) |  |
| `rating` | integer | não |  |  |
| `title` | varchar(120) | não |  |  |
| `comment` | text | não |  |  |
| `status` | varchar(20) | não |  | 'published' |
| `partner_reply` | text | sim |  |  |
| `partner_replied_at` | datetime | sim |  |  |
| `created_at` | datetime | não |  | now |
| `updated_at` | datetime | não |  | now |

Índices: `IDX_review_accommodation_status` (accommodation_id, status); `IDX_review_experience_status` (experience_id, status); `IDX_review_user` (user_id); `UQ_review_reservation` (reservation_id) único

Restrições CHECK: `CHK_review_target: ("accommodation_id" IS NOT NULL) + ("experience_id" IS NOT NULL) = 1`; `CHK_review_status: "status" IN ('published', 'hidden')`

### `review_report`

| Coluna | Tipo | Nulo | Chave | Padrão |
|---|---|---|---|---|
| `id` | varchar | não | PK |  |
| `review_id` | varchar(36) | não | FK → review.id (CASCADE) |  |
| `reporter_id` | varchar(36) | não | FK → user.id (CASCADE) |  |
| `reason` | varchar(500) | não |  |  |
| `status` | varchar(20) | não |  | 'open' |
| `resolved_by` | varchar(36) | sim | FK → user.id (SET NULL) |  |
| `resolved_at` | datetime | sim |  |  |
| `resolution_note` | varchar(500) | sim |  |  |
| `created_at` | datetime | não |  | now |
| `updated_at` | datetime | não |  | now |

Índices: `UQ_review_report_reporter` (review_id, reporter_id) único; `IDX_review_report_status` (status)

Restrições CHECK: `CHK_review_report_status: "status" IN ('open', 'resolved', 'dismissed')`

### `role`

| Coluna | Tipo | Nulo | Chave | Padrão |
|---|---|---|---|---|
| `code` | varchar(40) | não | PK |  |
| `name` | varchar(80) | não |  |  |
| `created_at` | datetime | não |  | now |
| `updated_at` | datetime | não |  | now |

Restrições CHECK: `CHK_role_code: "code" IN ('tourist', 'lodging_owner', 'experience_provider', 'admin')`

### `role_permission`

| Coluna | Tipo | Nulo | Chave | Padrão |
|---|---|---|---|---|
| `role_code` | varchar(40) | não | PK, FK → role.code (CASCADE) |  |
| `permission_code` | varchar(80) | não | PK, FK → permission.code (CASCADE) |  |

Índices: `IDX_fce060879a430de0d9b1614b1e` (permission_code); `IDX_3b8fd984edcf7a3fbbeb076db9` (role_code)

### `travel_itinerary`

| Coluna | Tipo | Nulo | Chave | Padrão |
|---|---|---|---|---|
| `id` | varchar | não | PK |  |
| `user_id` | varchar(36) | não | FK → user.id (CASCADE) |  |
| `title` | varchar(120) | não |  |  |
| `destination_id` | varchar(36) | sim | FK → destination.id (SET NULL) |  |
| `start_date` | varchar(10) | sim |  |  |
| `end_date` | varchar(10) | sim |  |  |
| `notes` | text | sim |  |  |
| `visibility` | varchar(20) | não |  | 'private' |
| `slug` | varchar(140) | não |  |  |
| `created_at` | datetime | não |  | now |
| `updated_at` | datetime | não |  | now |

Índices: `IDX_travel_itinerary_user` (user_id); `UQ_travel_itinerary_slug` (slug) único

Restrições CHECK: `CHK_travel_itinerary_period: "start_date" IS NULL OR "end_date" IS NULL OR "end_date" >= "start_date"`

### `user`

| Coluna | Tipo | Nulo | Chave | Padrão |
|---|---|---|---|---|
| `id` | varchar | não | PK |  |
| `email` | varchar(160) | não |  |  |
| `password_hash` | varchar(100) | não |  |  |
| `name` | varchar(120) | não |  |  |
| `phone` | varchar(20) | sim |  |  |
| `status` | varchar(20) | não |  | 'active' |
| `push_topic` | varchar(60) | não |  |  |
| `last_login_at` | datetime | sim |  |  |
| `created_at` | datetime | não |  | now |
| `updated_at` | datetime | não |  | now |
| `deleted_at` | datetime | sim |  |  |

Índices: `UQ_user_push_topic` (push_topic) único; `UQ_user_email` (email) único

Restrições CHECK: `CHK_user_status: "status" IN ('active', 'suspended')`

### `user_interest`

| Coluna | Tipo | Nulo | Chave | Padrão |
|---|---|---|---|---|
| `user_id` | varchar(36) | não | PK, FK → user.id (CASCADE) |  |
| `category_id` | varchar(36) | não | PK, FK → category.id (CASCADE) |  |
| `created_at` | datetime | não |  | now |

Índices: `IDX_user_interest_category` (category_id)

### `user_profile`

| Coluna | Tipo | Nulo | Chave | Padrão |
|---|---|---|---|---|
| `user_id` | varchar(36) | não | PK, FK → user.id (CASCADE) |  |
| `avatar_url` | varchar(300) | sim |  |  |
| `bio` | text | sim |  |  |
| `city` | varchar(120) | sim |  |  |
| `birth_date` | varchar(10) | sim |  |  |
| `marketing_opt_in` | boolean | não |  | 0 |
| `accepted_terms_at` | datetime | sim |  |  |
| `created_at` | datetime | não |  | now |
| `updated_at` | datetime | não |  | now |

### `user_role`

| Coluna | Tipo | Nulo | Chave | Padrão |
|---|---|---|---|---|
| `user_id` | varchar | não | PK, FK → user.id (CASCADE) |  |
| `role_code` | varchar(40) | não | PK, FK → role.code (CASCADE) |  |

Índices: `IDX_f6dbfa469d632e43b13b2fb60a` (role_code); `IDX_d0e5815877f7395a198a4cb0a4` (user_id)
