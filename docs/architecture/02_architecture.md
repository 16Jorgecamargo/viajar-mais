# 2. Proposta de arquitetura

## Visão geral

Monorepo com npm workspaces e três pacotes:

- `frontend` – Next.js (App Router), que serve a landing preservada e todas as telas novas.
- `backend` – API REST em NestJS, com SQLite via TypeORM.
- `packages/contracts` – schemas Zod e tipos compartilhados. É a única fonte da verdade para a validação dos formulários, a validação da API e o Swagger.

```mermaid
flowchart LR
  Browser((Navegador))
  subgraph Frontend[frontend · Next.js :3000]
    Landing[Landing preservada<br/>/landing/index.html]
    AppRoutes[App Router<br/>público · turista · parceiro · admin]
    Proxy[rewrite /api/* → backend]
  end
  subgraph Backend[backend · NestJS :3333]
    API[REST /api/v1]
    Docs[Swagger /api/docs]
    Jobs[Agendador<br/>expiração e conclusão]
  end
  DB[(SQLite<br/>data/viajar.sqlite)]
  Mail[Mailpit<br/>SMTP 1025 · UI 8025]
  Push[ntfy<br/>:8080]
  Contracts[[packages/contracts<br/>Zod]]

  Browser --> Landing
  Browser --> AppRoutes
  Landing -->|fetch /api/v1/public| Proxy
  AppRoutes -->|Axios + TanStack Query| Proxy
  Proxy --> API
  API --> DB
  Jobs --> DB
  API -->|Nodemailer| Mail
  API -->|HTTP publish| Push
  Browser -->|EventSource por tópico| Push
  Contracts -.-> AppRoutes
  Contracts -.-> API
```

## Decisões principais

### D1. A landing atual é preservada e servida pelo Next.js

A landing tem cerca de 15 mil linhas de HTML, CSS e JS com motion, som e WebGL ajustados em várias rodadas com o usuário. Reescrever tudo em React custaria muito tempo e traria risco de regressão visual. A regra 2 do prompt manda não destruir implementações funcionais.

- Ela vai para `frontend/public/landing/`, e um rewrite do Next serve `/` com `landing/index.html`.
- Os arrays fixos (`catalogData.js`, `journeyData.js`) são substituídos por `fetch('/api/v1/public/...')`. Se a API falhar, a seção mostra um estado de erro, nunca dado inventado.
- As ações da landing (buscar, reservar, favoritar, planejar, ser parceiro, newsletter) levam para as rotas do Next ou chamam a API.
- As seções que faltam (barra promocional, depoimentos de avaliações reais, blog e newsletter) entram no HTML da landing, no mesmo estilo.

### D2. Proxy de mesma origem

O Next reescreve `/api/*` para o backend. Com isso:

- os cookies `httpOnly` de sessão ficam na mesma origem, então não é preciso configurar CORS com credenciais;
- o `proxy.ts` do Next (nome do antigo middleware no Next 16) consegue ler o cookie e redirecionar rotas protegidas, como pede o enunciado do Front-end.

### D3. Sessão com JWT em cookies httpOnly

- Access token JWT de 15 minutos no cookie `vj_access`.
- Refresh token opaco de 7 dias no cookie `vj_refresh`, guardado no banco só como hash e trocado a cada uso (rotação).
- Cookies `SameSite=Lax` e `Secure` em produção. A API só aceita `application/json`, exceto no upload, o que bloqueia CSRF por formulário simples.

### D4. Concorrência sem overbooking

O controle não depende de "ler e depois gravar". A disponibilidade é uma linha por data e por tipo de acomodação, ou um contador por sessão de experiência. A reserva incrementa o contador com uma atualização condicional atômica:

```sql
UPDATE availability SET reserved_units = reserved_units + :qty
WHERE unit_id = :id AND date = :d AND closed = 0 AND reserved_units + :qty <= total_units
```

Se o número de linhas afetadas for menor que o número de noites, a transação inteira é desfeita. O SQLite serializa as escritas, e o contador nunca ultrapassa o total. Reservas duplicadas são barradas por uma `idempotencyKey` única por usuário.

### D5. Reserva com prazo de pagamento

- A reserva nasce em `pending_payment` e segura o estoque por 15 minutos.
- Um job (`@nestjs/schedule`) libera reservas expiradas e marca como `completed` as que já passaram da data. A conclusão concede os pontos de fidelidade.

### D6. Valores em centavos e preço congelado

- Todo valor monetário é inteiro em centavos.
- `ReservationItem` guarda o preço unitário e a política de cancelamento do momento da contratação (RN10 e RN12).

### D7. Notificações em três canais, com uma fonte oficial

1. `Notification` no banco é a central interna e a fonte oficial (RF37).
2. Mailpit recebe os e-mails transacionais: recuperação de senha, confirmação de reserva e newsletter. Ele é local e não é um serviço comercial, por isso não fere o item 5 do prompt.
3. O ntfy recebe um push por usuário num tópico aleatório e secreto (`vj-<token>`). O navegador assina via EventSource e exibe a notificação nativa.

### D8. Dados compartilhados

`packages/contracts` é compilado para CommonJS (`dist/`). O NestJS consome via `nestjs-zod` (`createZodDto`), e o Next usa os mesmos schemas no `zodResolver`.

## Diagrama de módulos do backend

```mermaid
flowchart TB
  App[AppModule]
  App --> Config[ConfigModule<br/>env validado com Zod]
  App --> Database[DatabaseModule<br/>TypeORM + migrations]
  App --> Logger[LoggerModule<br/>nestjs-pino]
  App --> Health[HealthModule<br/>terminus]
  App --> Auth[AuthModule]
  App --> Users[UsersModule]
  App --> Partners[PartnersModule]
  App --> Geo[GeoModule<br/>regiões · destinos · POIs]
  App --> Catalog[CatalogModule<br/>categorias · comodidades]
  App --> Lodging[LodgingModule<br/>hospedagens · acomodações · disponibilidade]
  App --> Experiences[ExperiencesModule<br/>experiências · sessões]
  App --> Search[SearchModule]
  App --> Reservations[ReservationsModule]
  App --> Payments[PaymentsModule]
  App --> Reviews[ReviewsModule<br/>avaliações · denúncias]
  App --> Favorites[FavoritesModule]
  App --> Itineraries[ItinerariesModule]
  App --> Loyalty[LoyaltyModule<br/>pontos · benefícios · cupons]
  App --> Recommendations[RecommendationsModule]
  App --> Notifications[NotificationsModule<br/>central · Mailpit · ntfy]
  App --> Content[ContentModule<br/>artigos · newsletter · promoções]
  App --> Media[MediaModule<br/>Multer]
  App --> Admin[AdminModule<br/>dashboards · relatórios]
  App --> Audit[AuditModule]

  Reservations --> Lodging
  Reservations --> Experiences
  Reservations --> Payments
  Reservations --> Notifications
  Reservations --> Loyalty
  Reviews --> Reservations
  Itineraries --> Reservations
  Admin --> Audit
```

Cada módulo segue `controller → service → repository`, com:

- `*.controller.ts` – rotas e DTOs (`createZodDto`), sem regra de negócio.
- `*.service.ts` – regras de negócio e transações.
- `*.repository.ts` – consultas TypeORM encapsuladas, sem lógica de negócio.
- `entities/` – entidades TypeORM.

Componentes transversais em `src/common/`:

- `AllExceptionsFilter`, que padroniza os erros como `{ error: { code, message, details } }`;
- `AuditInterceptor`, ativado pelo decorator `@Audited('acao')`;
- `JwtAuthGuard` (401), `RolesGuard` (403) e `OwnershipGuard` (recurso de outro parceiro dá 404);
- decorators `@CurrentUser()`, `@Public()` e `@Roles()`;
- helper de paginação `{ data, meta: { page, pageSize, total, totalPages } }`.

## Estrutura de diretórios

```
Trabalho final web/
├── package.json                 workspaces + scripts raiz
├── docker-compose.yml           frontend, backend, mailpit, ntfy
├── docker-compose.dev.yml       sobrescritas de desenvolvimento
├── .env.example
├── README.md
├── docs/
│   ├── requirements.md
│   ├── prompt.md
│   ├── architecture/            esta análise
│   ├── plan/                    plano por fase
│   └── api.md                   guia da API (o Swagger é a referência viva)
├── packages/contracts/
│   └── src/{common,auth,users,geo,lodging,experiences,reservations,...}.ts
├── backend/
│   ├── src/
│   │   ├── main.ts · app.module.ts
│   │   ├── config/              env.schema.ts · configuration.ts
│   │   ├── common/              filters · guards · interceptors · decorators · pagination
│   │   ├── database/            data-source.ts · migrations/ · seeds/
│   │   └── modules/<domínio>/   controller · service · repository · entities · *.spec.ts
│   ├── test/                    e2e com Supertest
│   ├── uploads/                 imagens enviadas (volume Docker)
│   └── data/                    viajar.sqlite (volume Docker)
└── frontend/
    ├── public/landing/          landing preservada + assets
    ├── src/
    │   ├── app/
    │   │   ├── (public)/        explorar · destinos · hospedagens · experiencias · roteiros
    │   │   ├── (auth)/          entrar · cadastro · recuperar-senha · redefinir-senha
    │   │   ├── conta/           área do turista
    │   │   ├── parceiro/        área do parceiro
    │   │   └── admin/           área administrativa
    │   ├── components/
    │   │   ├── ui/              biblioteca própria sobre shadcn/ui
    │   │   ├── art/             ilustrações, texturas, ondas e cenas animadas
    │   │   └── <domínio>/       componentes de negócio
    │   ├── features/<domínio>/  hooks TanStack Query + chamadas Axios
    │   ├── lib/                 http.ts · query-client.ts · format.ts
    │   ├── stores/              session.ts · notifications.ts (Zustand)
    │   └── proxy.ts             proteção de rotas por cookie (middleware do Next 16)
    └── e2e/                     Playwright
```

As URLs públicas ficam em português, porque são o que o usuário vê. Arquivos, variáveis e funções ficam em inglês, como manda o CLAUDE.md.
