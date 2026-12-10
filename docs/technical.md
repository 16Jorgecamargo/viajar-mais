# Documentação técnica do Viajar+

Este documento descreve como o Viajar+ está construído: arquitetura, módulos do back-end, front-end, regras de negócio e onde elas vivem no código, segurança, notificações, jobs, testes e decisões. Os números e nomes foram conferidos no código-fonte. Para o contrato exato das rotas, a referência viva é o Swagger em `http://localhost:3333/api/docs`; o guia de uso está em [api.md](api.md).

## 1. Visão geral

O Viajar+ é um marketplace de hospedagens e experiências turísticas do Paraná. Turistas pesquisam, reservam, pagam (simulação) e avaliam. Parceiros (proprietários de hospedagem e prestadores de experiências) administram anúncios, preços, disponibilidade e reservas. A administração aprova parceiros e anúncios, modera avaliações e acompanha indicadores.

| Item | Valor |
|---|---|
| Estrutura | Monorepo com npm workspaces: `frontend`, `backend`, `packages/contracts` |
| Front-end | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, TanStack Query, Zustand, Axios |
| Back-end | NestJS 11, TypeORM, SQLite (better-sqlite3), JWT, bcrypt, Swagger, nestjs-pino |
| Contratos | `@viajar/contracts`: schemas Zod, enums e tipos compartilhados |
| Infra local | Docker Compose com Mailpit (e-mail) e ntfy (push) |
| Fuso da plataforma | `America/Sao_Paulo` (`reservation-rules.ts`) |
| Dinheiro | Inteiro em centavos (`*Cents`) |

Documentos relacionados: [visão e escopo](vision_and_scope.md), [requisitos](requirements.md), [guia da API](api.md), [diagramas](diagrams/use_cases.md).

## 2. Arquitetura

A arquitetura completa está em [architecture/02_architecture.md](architecture/02_architecture.md), com o diagnóstico do ambiente em [01](architecture/01_environment_diagnosis.md), a stack em [03](architecture/03_stack.md), o modelo de dados em [04](architecture/04_data_model.md), o mapa de navegação em [05](architecture/05_navigation_map.md) e os riscos e decisões em [06](architecture/06_risks_and_decisions.md).

```mermaid
flowchart LR
  Browser((Navegador))
  subgraph Frontend[Next.js :3000]
    Landing[Landing preservada]
    Pages[App Router]
    Proxy[proxy.ts e rewrites]
  end
  subgraph Backend[NestJS :3333]
    API[REST /api/v1]
    Jobs[Jobs agendados]
    Lock[Trava global de escrita]
  end
  DB[(SQLite)]
  Mail[Mailpit]
  Push[ntfy]
  Browser --> Landing
  Browser --> Pages
  Pages --> Proxy
  Landing --> Proxy
  Proxy -->|/api e /uploads| API
  API --> Lock --> DB
  Jobs --> Lock
  API --> Mail
  API --> Push
  Browser -->|EventSource| Push
```

Camadas do back-end: `controller` (rotas e DTOs, sem regra) → `service` (regras e transações) → `repository` (consultas TypeORM, sem regra). Os DTOs vêm de `@viajar/contracts` via `nestjs-zod` e o mesmo schema valida os formulários do front.

Componentes transversais em `backend/src/common/`:

| Componente | Arquivo | Função |
|---|---|---|
| `AllExceptionsFilter` | `errors/all-exceptions.filter.ts` | Padroniza erros em `{ error: { code, message, details } }` |
| `DomainException` | `errors/domain.exception.ts` | Erro de negócio com código estável (`ErrorCode` do contrato) |
| `RolesGuard` | `guards/roles.guard.ts` | Aplica `@Roles(...)`; 401 sem sessão, 403 sem papel |
| `@Public()`, `@Roles()`, `@CurrentUser()`, `@Audited()` | `decorators/` | Metadados e acesso ao usuário autenticado |
| `paginate` | `pagination/paginate.ts` | Resposta `{ data, meta }` |
| `write-lock` | `database/write-lock.ts` | Trava global de escrita (decisão A15) |
| `cookies` | `http/cookies.ts` | Nomes dos cookies `vj_access` e `vj_refresh` |

Guards globais registrados em `app.module.ts`: `ThrottlerGuard`, `JwtAuthGuard` e `RolesGuard`. Também são globais o `ZodValidationPipe`, o `ZodSerializerInterceptor`, o `AuditInterceptor` e o `AllExceptionsFilter`.

## 3. Módulos do back-end

Todos ficam em `backend/src/modules/<domínio>`. A tabela de endpoints completa está em [api.md](api.md).

**auth.** Cadastro com consentimento, login, logout, renovação de sessão, `me`, recuperação e redefinição de senha e troca de senha. Emite o JWT de acesso (15 minutos) e o refresh token opaco (7 dias) em cookies `httpOnly`, guarda só o hash do refresh e faz rotação por família: reusar um token revogado derruba a família inteira. As rotas de login, recuperação e cadastro têm limite de requisições (`AUTH_RATE_LIMIT`). O envio do e-mail de recuperação usa o Mailpit. O cadastro exige confirmação de e-mail por código de 6 números (`/auth/verify-email`, `/auth/resend-verification`): o código fica guardado como HMAC, vale 15 minutos, aceita 5 tentativas e só pode ser reenviado a cada 60 segundos, até cinco por hora; o login de conta não confirmada responde 403 `EMAIL_NOT_VERIFIED`. `EMAIL_VERIFICATION_REQUIRED=false` desliga a exigência e `MAIL_ENABLED=false` desliga o envio de e-mails (a recuperação de senha passa a responder 503 `MAIL_DISABLED`); a demonstração serverless usa `MAIL_ENABLED=false`. Implementa RN01, RN02, RN18 e RNF01.

**users.** Perfil, avatar (upload validado), interesses (base das recomendações), exportação dos dados em JSON (`GET /users/me/export`) e exclusão da conta com anonimização (`DELETE /users/me`). Atende RF01, RF04 e RNF10 (LGPD).

**partners.** `POST /partners/apply` cria o pedido de parceria e `GET /partners/me` mostra o estado. A administração aprova ou rejeita em `/admin/partners/*`; a aprovação concede o papel `lodging_owner` ou `experience_provider` na mesma transação e notifica o usuário. Implementa RN03 e Fluxo 1 (etapas 2 e 3).

**catalog.** Categorias e comodidades (leitura pública, CRUD de admin) e o acesso de parceiro aprovado (`partner-access.ts`), que devolve 403 `PARTNER_NOT_APPROVED` quando o perfil não está aprovado e 404 para recurso de outro parceiro. Implementa RN02 e RN03.

**geo.** Regiões, destinos (401: 399 municípios mais 2 recortes), pontos de interesse e fotos. Só destinos `published` aparecem na página pública. A administração publica, destaca e edita.

**lodging.** Hospedagens, acomodações (tipos vendáveis com quantidade de unidades) e calendário de disponibilidade. O parceiro cria o rascunho, cadastra acomodações (gera 365 linhas de `availability`), ajusta preço e bloqueio por período e envia para análise; a administração aprova, rejeita, suspende ou reativa. Busca com filtros e preço calculado pelo período. Implementa RN03, RN05, RN07 (modelo de estoque), RF07, RF08, RF18.

**experiences.** Experiências e sessões (data, horário e vagas). O cadastro em lote de sessões usa o fuso de São Paulo e ignora horários repetidos ou passados. Moderação igual à de hospedagens. Implementa RN03, RN06, RF09, RF19.

**search.** Busca unificada (`/search`) e listagem administrativa de anúncios (`/admin/listings`). Filtros por destino, categoria, preço, avaliação, período, hóspedes e comodidades; ordenação por relevância, preço, avaliação e popularidade (RF13 a RF16).

**reservations.** Núcleo do negócio. `quote` calcula o valor sem reservar; `create` valida disponibilidade e reserva o estoque com `UPDATE` condicional atômico dentro de transação, com `idempotencyKey` única por usuário (repetir a chave devolve a reserva existente com 200); `change` revalida preço, disponibilidade e regras do cupom (RN11), devolve a diferença de uma redução conforme a política de cancelamento e mantém o prazo de pagamento original de uma reserva ainda não paga; um parceiro não pode cotar nem reservar o próprio anúncio (`OWN_LISTING`); `cancel` aplica a política congelada (RN10) e `cancellation-preview` mostra o reembolso antes. O parceiro conclui ou cancela reservas recebidas (`/partner/reservations`), a administração consulta (`/admin/reservations`). Os jobs ficam em `reservations.jobs.ts`. Implementa RN04, RN05, RN06, RN07, RN10, RN11, RN12, RF20 a RF26.

**payments.** Simulação de pagamento (`demo_card`, `demo_pix`, `demo_boleto`). O cartão é validado por Luhn e pela validade no front e no back (mesmo schema Zod em `packages/contracts/src/cards.ts`); o CVV só é conferido no formulário e nunca chega à API. A transação guarda bandeira e quatro últimos dígitos. Cartões salvos (`/users/me/cards`) guardam só bandeira, final, validade, titular, apelido e uma impressão HMAC para evitar duplicados, com no máximo cinco por conta. Cartão terminado em `0000` é sempre recusado (use `4242 4242 4242 0000`; `4242 4242 4242 4242` é aprovado). Aprovação confirma a reserva e emite o comprovante; recusa mantém a reserva em `pending_payment`. Registra cobranças e reembolsos, histórico do turista (`/payments`) e transações para a administração (`/admin/transactions`). O comprovante (`/reservations/{code}/receipt`) guarda um snapshot imutável e traz o aviso de que não é nota fiscal. Implementa RN08, RN09, RN17, RF27 a RF31.

**reviews.** Avaliação de 1 a 5 com comentário, uma por reserva concluída, resposta do parceiro, denúncia (botão Denunciar na lista pública) e moderação de denúncias. O parceiro não avalia o próprio anúncio. Recalcula `rating_avg` e `rating_count` do anúncio na mesma transação. Implementa RN13, RF32, RF33, RF42.

**favorites.** Favoritos de hospedagens e experiências (`/favorites`, `/favorites/ids`). Não cria reserva (RN15, RF34).

**itineraries.** Roteiros do turista em dias e itens (hospedagem, experiência ou nota), com vínculo opcional a reservas existentes e visibilidade pública por `slug` (`/itineraries/public`). Implementa RN15, RF35, RF36.

**loyalty.** Conta de pontos, extrato, benefícios, resgate (gera cupom pessoal) e cupons. Pontos são concedidos na conclusão da reserva (1 ponto a cada R$ 10 pagos). Como uma reserva concluída não pode mais ser cancelada, os pontos concedidos são definitivos. Faixas: `semente` (0), `pinhao` (500) e `araucaria` (1.500); a faixa multiplica os pontos ganhos (1×, 1,25× e 1,5×). O uso de um cupom é reservado quando a reserva é criada e devolvido se ela for cancelada ou expirar, para que um cupom de uso único não sirva a duas reservas. Cupons podem ter limite por pessoa (`maxUsesPerUser`) e o código fica bloqueado depois do primeiro uso. A administração gerencia benefícios e cupons e acompanha os resultados de cada cupom (`/admin/coupons/analytics`: reservas, pagas, desconto concedido, receita bruta, reembolsos, receita líquida e conversão, com filtro de período). O saldo de pontos vence após 12 meses sem reserva concluída ou resgate (job diário às 3h, transação `expire` e notificação); o nível não muda. Implementa RN14, RN20, RF38, RF39.

**recommendations.** Ranking por regras: interesses cadastrados, categorias de favoritos e reservas, região visitada, popularidade e nota. Rota pública que personaliza quando há sessão (RF17).

**notifications.** Central interna (fonte oficial), e-mail por Mailpit e push por ntfy. Veja a seção 8. Implementa RF37.

**content.** Artigos do blog, promoções (barra promocional e temporadas), newsletter com confirmação por e-mail e a rota `GET /public/landing` que alimenta a landing. Há cache da resposta da landing. Atende o prompt (conteúdo e newsletter).

**media.** Armazenamento de imagens enviadas (`image-storage.service.ts`) e o interceptor de upload. Veja a seção 7.

**admin.** Painel de indicadores, relatórios por período com exportação CSV, gestão de usuários (status e papéis) e consulta da trilha de auditoria. Implementa RN16, RF40 a RF44.

**partner-dashboard.** Perfil do parceiro, painel e relatórios de ocupação, faturamento simulado e contratações, filtrados pelo próprio parceiro (RF26 e indicadores do perfil 4.2 e 4.3).

**audit.** `AuditInterceptor` gravando `AuditLog` para toda rota anotada com `@Audited('acao', 'entidade')`. São 43 ações anotadas, como `partner.approve`, `accommodation.suspend`, `user.status_change` e `review_report.resolve`. Implementa RN16.

**health.** `GET /health` com verificação do banco (Terminus), isento de limite de requisições.

## 4. Front-end

Next.js App Router em `frontend/src`. As URLs são em português e os arquivos em inglês.

| Área | Rotas | Acesso |
|---|---|---|
| Landing | `/` (servida de `public/landing` por rewrite) | Público |
| Pública | `/explorar`, `/destinos`, `/destinos/[slug]`, `/hospedagens`, `/hospedagens/[slug]`, `/experiencias`, `/experiencias/[slug]`, `/roteiros`, `/roteiros/[slug]`, `/blog`, `/blog/[slug]`, `/seja-parceiro`, `/newsletter/confirmar`, `/newsletter/cancelar`, `/acesso-negado` | Público |
| Reserva | `/reservar/[code]` (checkout e pagamento) | Autenticado |
| Autenticação | `/entrar`, `/cadastro`, `/recuperar-senha`, `/redefinir-senha` | Público |
| Turista | `/conta`, `/conta/reservas`, `/conta/reservas/[code]`, `/conta/roteiros`, `/conta/roteiros/[id]`, `/conta/favoritos`, `/conta/avaliacoes`, `/conta/pagamentos`, `/conta/fidelidade`, `/conta/notificacoes`, `/conta/perfil`, `/conta/configuracoes` | Sessão |
| Parceiro | `/parceiro`, `/parceiro/hospedagens` (+ `novo`, `[id]`, `[id]/acomodacoes`), `/parceiro/experiencias` (+ `novo`, `[id]`, `[id]/sessoes`), `/parceiro/disponibilidade`, `/parceiro/reservas`, `/parceiro/avaliacoes`, `/parceiro/relatorios`, `/parceiro/perfil` | Sessão e papel de parceiro |
| Administração | `/admin`, `/admin/parceiros`, `/admin/anuncios`, `/admin/destinos` (+ `[id]`), `/admin/categorias`, `/admin/conteudo` (+ `artigos/novo`, `artigos/[id]`), `/admin/avaliacoes`, `/admin/reservas`, `/admin/transacoes`, `/admin/usuarios`, `/admin/relatorios`, `/admin/auditoria` | Papel `admin` |
| Interno | `/styleguide` | Desenvolvimento |

A navegação de cada área está em `components/shell/nav-config.ts` (`publicNav`, `accountNav` e os menus de parceiro e admin, com filtro por papel).

### Padrões de código

- `features/<domínio>/`: `api.ts` (Axios), `hooks.ts` (TanStack Query) e `keys.ts` (chaves de cache). Há 35 pastas, de `auth` a `admin-users`. Componentes nunca chamam Axios diretamente.
- `components/ui/`: biblioteca própria sobre shadcn/ui (botões, campos, tabela de dados, diálogo, calendário, estados vazio, erro e proibido, paginação, tabs, toaster).
- `components/art/`: ilustrações, superfícies de papel, ondas, carimbo, cabeçalhos ilustrados e a gralha animada.
- `components/motion/`: `reveal`, `page-transition`, `animated-list` e `hover-lift`, com respeito a `prefers-reduced-motion`.
- `components/<domínio>/`: componentes de negócio (booking, catalog, lodging, partner, admin e outros).
- `lib/`: `http.ts` (Axios com renovação automática de sessão), `api-error.ts`, `form-errors.ts`, `format.ts`, `query-client.tsx`, `use-query-state.ts` (filtros na URL).
- `stores/`: Zustand para sessão (`session.ts`) e notificações (`notifications.ts`).

### Sessão e proxy

O Next reescreve `/api/*` e `/uploads/*` para o back-end (`next.config.ts`, variável `API_INTERNAL_URL`), então os cookies `httpOnly` ficam na mesma origem e não há CORS com credenciais. O arquivo `src/proxy.ts` (convenção do Next 16 para o antigo `middleware.ts`) protege `/conta`, `/parceiro` e `/admin`: sem cookie de acesso nem de refresh redireciona para `/entrar?next=...`, e `/admin` sem o papel `admin` vai para `/acesso-negado`. A decisão de verdade é sempre do back-end; o proxy só evita telas inúteis. O `http.ts` renova a sessão uma única vez em paralelo quando recebe 401 e repete a requisição. O parâmetro `?next=` só aceita caminhos internos (coberto pelo teste `security.spec.ts`). O Next também envia cabeçalhos de proteção (CSP restritiva de frames, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`).

### Push (ntfy)

Cada usuário tem um `push_topic` aleatório e secreto (`vj-<token>`), devolvido no `me`. Em `/conta/configuracoes` o turista ativa as notificações do navegador; o front pede a permissão, grava a preferência em `localStorage` e assina o tópico por `EventSource` no ntfy, exibindo a notificação nativa (`features/notifications/push.ts`). A central interna continua sendo a fonte oficial.

## 5. Regras de negócio e onde estão no código

Caminhos relativos a `backend/src/modules`, salvo indicação.

| Regra | Implementação |
|---|---|
| RN01 Autenticação para reservar | `auth/guards/jwt-auth.guard.ts` (guard global; as rotas de `reservations` não são `@Public`); `frontend/src/proxy.ts` |
| RN02 Autorização por perfil | `common/guards/roles.guard.ts` e `@Roles(...)` nos controllers; `catalog/partner-access.ts` (tipo de parceiro e posse); `frontend/src/proxy.ts` |
| RN03 Aprovação de parceiros e anúncios | `partners/partners.service.ts` (`approve`, `reject`); `catalog/partner-access.ts` (`PARTNER_NOT_APPROVED`); `lodging/accommodation-moderation.service.ts` e `experiences/experience-moderation.service.ts`; filtros de visibilidade pública nos repositórios de busca |
| RN04 Disponibilidade para confirmar | `reservations/reservations.service.ts` (`create`, `change`) e `reservations/reservations.repository.ts` (atualização condicional) |
| RN05 Hospedagem: diária x noites | `lodging/stay-pricing.ts` (`quoteUnitStay`) e `reservations/reservation-rules.ts` (`buildLodgingLines`, `MAX_NIGHTS`) |
| RN06 Experiência: preço x participantes | `reservations/reservation-rules.ts` (`buildExperienceLine`); `experiences/session-planning.ts` (`seatsLeft`) |
| RN07 Integridade da disponibilidade | `reservations/reservations.repository.ts` (`reserved_units + :quantity <= total_units`, `reserved_seats`); `CHECK` das tabelas `availability` e `experience_session`; `common/database/write-lock.ts` |
| RN08 Confirmação só após pagamento aprovado | `payments/payments.service.ts` (`pay`) |
| RN09 Pagamento recusado não confirma | `payments/payments.service.ts` (código `PAYMENT_DECLINED`; reserva continua `pending_payment`) |
| RN10 Cancelamento pela política | `reservations/reservation-rules.ts` (`refundDecision`, `policyDescriptions`); `reservations/reservations.service.ts` (`cancel`, `cancellationPreview`) |
| RN11 Alteração com nova validação | `reservations/reservations.service.ts` (`change`); decisão A14 |
| RN12 Preço congelado | `reservation_item.unit_price_cents` e `reservation.cancellation_policy` copiados na criação; `reservations/reservations.service.ts` |
| RN13 Avaliação só de reserva concluída | `reviews/reviews.service.ts` (`create`, código `REVIEW_NOT_ALLOWED`); índice único por reserva |
| RN14 Pontos só após conclusão | `loyalty/loyalty.service.ts` (`earnForReservation`), `loyalty/loyalty-rules.ts` (`pointsForPaid`), chamado em `reservations/reservations.service.ts`; índice único (`reservation_id`, `type`) |
| RN15 Favorito e roteiro não reservam | `favorites/favorites.service.ts`, `itineraries/itineraries.service.ts` (`reservation_id` só vincula reserva existente) |
| RN16 Auditoria | `common/decorators/audited.decorator.ts`, `audit/audit.interceptor.ts`, `audit/audit.service.ts`; consulta em `admin/admin-audit.service.ts` |
| RN17 Comprovante não é nota fiscal | `payments/receipt-issuer.ts` e `RECEIPT_DISCLAIMER` em `reservations/reservation-rules.ts` |

Máquina de estados da reserva: `pending_payment` → `confirmed` → `completed`, com `cancelled` a partir dos dois primeiros. Políticas de cancelamento: `flexible` (100% até 24 h antes), `moderate` (100% até 5 dias, 50% depois), `strict` (50% até 7 dias, 0 depois). Detalhes e diagrama em [architecture/04_data_model.md](architecture/04_data_model.md).

## 6. Segurança

| Tema | Como funciona | Onde |
|---|---|---|
| Sessão | JWT de acesso (15 min, `vj_access`) e refresh opaco (7 dias, `vj_refresh`), ambos `httpOnly` e `SameSite=Lax`; `Secure` com `COOKIE_SECURE=true` | `auth/session-cookies.service.ts` |
| Refresh rotativo | O refresh é guardado como hash, trocado a cada uso e agrupado em família; reuso de token revogado revoga a família | `auth/auth.service.ts`, `auth.repository.ts` |
| Senhas | bcrypt com `BCRYPT_ROUNDS` (12 por padrão) | `auth/password-hasher.service.ts` |
| Guards | `JwtAuthGuard` (401), `RolesGuard` (403), `ApprovedPartnerGuard` (403 `PARTNER_NOT_APPROVED`) | `auth/guards`, `common/guards`, `catalog/partner-access.ts` |
| Posse | Recurso de outro usuário ou parceiro responde 404 para não vazar a existência; reservas só são lidas pelo dono, pelo parceiro do anúncio ou pelo admin | services de cada módulo |
| Trava global de escrita (A15) | O better-sqlite3 usa uma conexão única; sem a trava, uma escrita de outra requisição cairia dentro de uma transação aberta. O middleware enfileira toda requisição que escreve (e as rotas GET da newsletter que gravam) e os jobs, com `AsyncLocalStorage` para reentrância; leituras seguem em paralelo | `common/database/write-lock.ts`, `configure-app.ts` |
| Overbooking | Atualização condicional atômica, `CHECK reserved <= total` e `idempotencyKey` | `reservations.repository.ts`, migration |
| Upload | Só JPEG, PNG e WebP, até 5 MB, tipo real detectado pelos bytes e igual ao `mimetype`, nome gerado por UUID, pasta fixa, remoção só de caminhos `/uploads/...` conhecidos; arquivos servidos com `nosniff` e CSP `default-src 'none'` | `media/image-storage.service.ts`, `users/image-upload.ts`, `configure-app.ts` |
| Limite de requisições | 300 por minuto por IP no padrão; `AUTH_RATE_LIMIT` por minuto (5 no `.env.example`) em login, cadastro, recuperação de senha e newsletter; resposta 429 `RATE_LIMITED` | `app.module.ts`, `auth/auth-rate-limit.ts` |
| Cabeçalhos | Helmet no back-end; cabeçalhos de proteção no Next | `configure-app.ts`, `frontend/next.config.ts` |
| CSRF | Cookies `SameSite=Lax`, API só aceita JSON (exceto upload) e proxy de mesma origem | decisão D3 |
| Validação | Todo corpo, query e parâmetro passa por Zod; mensagens em português | `ZodValidationPipe`, `config/zod-locale.ts` |
| Segredos | `JWT_ACCESS_SECRET` com mínimo de 32 caracteres, validado na subida | `config/env.schema.ts` |
| LGPD (A13) | Consentimento registrado no cadastro (`accepted_terms_at`), exportação dos dados (`GET /users/me/export`), exclusão com anonimização (`DELETE /users/me`), opt-in de marketing separado | `users/users.service.ts` |
| Pagamento | Nenhum dado real de cartão: só método demonstrativo, titular e quatro últimos dígitos informados na simulação | `payments/` |
| Auditoria | Operações administrativas gravam ator, ação, entidade, carga útil e IP | `audit/` |

Nota de ambiente: o `.env` local do back-end usa `AUTH_RATE_LIMIT=100` para não atrapalhar demonstrações e testes; o `.env.example` traz o valor de produção, 5.

## 7. Upload de imagens

Avatar (`POST /users/me/avatar`) e fotos de anúncios e destinos passam por `ImageStorageService`: valida tamanho e assinatura do arquivo, grava em `UPLOADS_DIR/<pasta>/<uuid>.<ext>` e devolve a URL `/uploads/<pasta>/<arquivo>`. O Next faz o proxy de `/uploads`. Em Docker o diretório é o volume `backend_uploads`.

## 8. Notificações

Três canais, com uma fonte oficial (decisão D7):

1. Central interna: tabela `notification`, rotas `/notifications` (lista paginada, contagem de não lidas, marcar como lida, marcar todas), tela `/conta/notificacoes` e contador na barra. Tipos: `reservation_created`, `reservation_confirmed`, `payment_declined`, `reservation_cancelled`, `reservation_changed`, `reservation_completed`, `reservation_expired`, `review_received`, `review_reported`, `partner_approved`, `partner_rejected`, `listing_approved`, `listing_rejected`, `loyalty_points`, `benefit_redeemed` e `system`.
2. E-mail pelo Mailpit (`channels/mail.service.ts`, Nodemailer): recuperação de senha, confirmação da newsletter e uma cópia de toda notificação criada pela central (exceto contas anonimizadas). Caixa de entrada em `http://localhost:8025`. O envio é em segundo plano e uma falha só é registrada em log.
3. Push pelo ntfy (`channels/push.service.ts`): publicação HTTP no tópico secreto do usuário. Falha de entrega não quebra a operação.

Se as portas 1025 e 8025 estiverem ocupadas na máquina, o Mailpit pode subir em 1026 e 8026 com `MAILPIT_SMTP_PORT` e `MAILPIT_UI_PORT` e o back-end deve usar `SMTP_PORT` igual.

## 9. Jobs agendados

Definidos em `reservations/reservations.jobs.ts` com `@nestjs/schedule`, ambos dentro da trava de escrita:

| Job | Frequência | Efeito |
|---|---|---|
| `reservations-expire-pending` | A cada minuto | Cancela reservas `pending_payment` com prazo de 15 minutos vencido, libera o estoque, reembolsa o que já foi pago numa alteração (A14) e notifica |
| `reservations-complete-finished` | A cada hora e uma vez na subida | Marca como `completed` as reservas confirmadas cuja data final passou, concede os pontos de fidelidade e notifica |

O parceiro também pode concluir uma reserva antes do prazo, para demonstrar avaliação e pontos (decisão A9).

## 10. Testes

| Suíte | Comando | Resultado verificado em 09/12/2026 |
|---|---|---|
| Unitários (Jest) | `npm test -w backend` | 9 suítes, 84 testes, todos passando |
| Integração e e2e (Jest + Supertest) | `npm run test:e2e -w backend` | 16 suítes, 127 testes, todos passando (`--runInBand`) |
| Ponta a ponta (Playwright) | `npm run test:e2e -w frontend` | 6 arquivos, 14 testes (não executados na geração deste documento) |

**Unitários** cobrem regras puras: regras de reserva e cancelamento (`reservation-rules.spec.ts`), precificação de estadia (`stay-pricing.spec.ts`), busca de hospedagens (`accommodation-search.spec.ts`), planejamento de sessões (`session-planning.spec.ts`), dias de roteiro (`itinerary-days.spec.ts`), pontuação de recomendações (`recommendation-scoring.spec.ts`), regras de fidelidade (`loyalty-rules.spec.ts`), relatórios (`reporting.spec.ts`) e o serviço de autenticação (`auth.service.spec.ts`).

**e2e do back-end** sobem o aplicativo Nest completo com SQLite isolado e cobrem: `auth`, `partners`, `catalog`, `lodging`, `experiences`, `search`, `reservations` (inclui 20 reservas simultâneas para 3 unidades), `payments`, `reviews`, `favorites`, `itineraries`, `loyalty`, `recommendations`, `content`, `dashboard` e `admin`.

**Playwright** (`frontend/e2e`), requer front e back no ar e dados do seed:

| Arquivo | Testes |
|---|---|
| `auth-and-account.spec.ts` | Login, edição de perfil, notificações e saída; solicitação de parceria e aprovação pelo admin |
| `booking.spec.ts` | Fluxo 2 (hospedagem com recusa, aprovação e comprovante) e Fluxo 4 (cancelamento com prévia); Fluxo 3 (experiência por sessão com Pix) |
| `partner.spec.ts` | Rascunho, acomodação, foto e envio para análise |
| `admin.spec.ts` | Painel, moderação de anúncio pendente e registro na auditoria |
| `links.spec.ts` | Integridade dos links internos das áreas pública, do turista, do parceiro e do admin (4 testes) |
| `security.spec.ts` | `?next=` externo ignorado, cookies `httpOnly` e `SameSite=Lax`, rotas protegidas por sessão e papel, cabeçalhos de proteção (4 testes) |

## 11. Decisões e riscos

As decisões D1 a D8 estão em [architecture/02_architecture.md](architecture/02_architecture.md) e as ambiguidades A1 a A15 e os riscos R1 a R10 em [architecture/06_risks_and_decisions.md](architecture/06_risks_and_decisions.md). As principais: landing preservada e servida pelo Next (D1), proxy de mesma origem (D2), sessão em cookies `httpOnly` (D3), estoque sem overbooking (D4), reserva com prazo de pagamento (D5), preço congelado (D6), notificações em três canais (D7) e trava global de escrita (A15).
