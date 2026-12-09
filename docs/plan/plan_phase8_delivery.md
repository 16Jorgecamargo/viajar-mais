# Fase 8 — Entrega

## Tarefas
1. Dockerfiles multi-stage para backend e frontend; `docker-compose.yml` com frontend, backend, Mailpit e ntfy, health checks e volumes
2. `.env.example` na raiz, no backend e no frontend
3. README: requisitos, subir com Docker, subir sem Docker, credenciais de demonstração, URLs (app, Swagger, Mailpit, ntfy), testes
4. `docs/api.md`, `docs/technical.md` (arquitetura, decisões, módulos, regras)
5. Git inicializado e pronto para o GitHub

## Critérios de aceite
- [x] `docker compose up --build` sobe tudo do zero e `/api/v1/health` fica saudável
- [x] Login com cada credencial de demonstração funciona
- [ ] README seguido do zero por outra pessoa leva à aplicação rodando

## Evidências (09/12/2026)

- `docker compose down -v && docker compose up --build -d` (projeto isolado, portas alternativas): backend, frontend, mailpit e ntfy `healthy`; migrações e seed automáticos; páginas públicas e `/api/docs` 200; login do turista, reservas `VJ-DEMO*`, e-mail de recuperação no Mailpit e imagens servidas pelo frontend.
- Correções feitas para isso: `.dockerignore` não exclui mais `src/database/seeds/data` e exclui relatórios do Playwright; ntfy configurado por variáveis (bind mount falhava em volume externo); `SEED_ON_START`.
- Login 200 para admin, turista, hospedagem, experiencias, parceiro.pendente, ana.ribeiro, thiago.nakamura, fernanda.kowalski e lucas.bortolini (@viajar.local, senha Viajar@2026).
- Pendente: README seguido do zero por outra pessoa.
