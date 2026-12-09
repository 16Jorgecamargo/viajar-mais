# Fase 3 — Backend e banco

## Tarefas
1. NestJS 11 em `backend/` com nestjs-zod, Swagger em `/api/docs`, prefixo `/api/v1`, helmet, cookie-parser, throttler, nestjs-pino, terminus em `/api/v1/health`
2. Env validado com Zod; `.env.example`
3. TypeORM + better-sqlite3, WAL, `foreign_keys=ON`; entidades de `04_data_model.md`; migration inicial gerada; `synchronize: false`
4. Seeds idempotentes: papéis e permissões, 11 regiões, municípios com destino publicado para as 27 cidades ilustradas, categorias, comodidades, hospedagens e experiências da landing com fotos, disponibilidade de 365 dias, sessões de 90 dias, usuários de demonstração (admin, dois parceiros, turista), reservas concluídas com avaliações, benefícios, cupons, promoções e artigos
5. Common: filtro global de exceções, paginação, guards (JWT, Roles, ownership), decorators, AuditInterceptor
6. Módulos: auth, users, partners, geo, catalog, lodging, experiences, search, favorites, itineraries, reviews, loyalty, recommendations, notifications (central + Mailpit + ntfy), content, media, admin, audit
7. Testes unitários dos services e e2e por módulo com banco em memória

## Critérios de aceite
- [x] `npm run build -w backend` e `npm test -w backend` passam (onda 1: 9 testes unitários; `test:e2e` com 18 testes)
- [x] `npm run migration:run` e `npm run seed` funcionam do zero e são idempotentes (seed executado duas vezes com as mesmas contagens)
- [x] Swagger lista todas as rotas com schemas gerados do Zod (150 caminhos em `/api/docs-json`, conferido em 09/12)
- [x] Rotas protegidas: 401 sem sessão, 403 com papel errado, 404 em recurso de outro parceiro (cobertos por e2e em auth, partners, lodging, experiences, reservations, dashboard)
- [x] `/api/v1/health` responde com banco ok

## Evidência final (09/12/2026)
- `nest build` ok; `tsc --noEmit` sem erros
- Unitários: 9 suítes, 84 testes passando
- E2E: 16 suítes, 122 testes passando, incluindo 20 reservas simultâneas para 3 unidades (3 sucessos, 17 × 409)
- Banco novo: migração + seed duas vezes sem erro; rotas públicas 200 no servidor real
