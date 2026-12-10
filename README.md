# Viajar+

Sistema de Reserva de Hospedagens e Turismo, o Tema 5 do trabalho final da disciplina CC6PDSW (UTFPR). O Viajar+ reúne hospedagens e experiências do Paraná, permite reservar com calendário de disponibilidade e oferece painéis para turistas, parceiros e administração.

## Stack

| Camada | Tecnologia |
|---|---|
| Runtime | Node.js 22 LTS |
| Front-end | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, shadcn/ui, TanStack Query, Zustand, Axios |
| Back-end | NestJS 11, TypeORM, SQLite (better-sqlite3), JWT + bcrypt, Swagger |
| Contratos | `@viajar/contracts`: schemas Zod compartilhados entre front e back |
| Testes | Jest, Supertest, Playwright |
| Infra | Docker Compose, Mailpit (e-mail local), ntfy (push local) |

A justificativa completa das versões está em [docs/architecture/03_stack.md](docs/architecture/03_stack.md). A visão geral da arquitetura está em [docs/architecture](docs/architecture/02_architecture.md).

## Como executar com Docker

Requer Docker com Compose v2.

```bash
docker compose up --build -d
```

Abra http://localhost:3000. As migrações e os dados de demonstração são aplicados automaticamente na inicialização do back-end (o seed é idempotente; defina `SEED_ON_START=false` para desligá-lo). Os dados ficam nos volumes `backend_data` e `backend_uploads`. Para parar tudo: `docker compose down` (acrescente `-v` para apagar os volumes).

O cadastro pede a confirmação do e-mail com um código de 6 números; no ambiente local o código chega na caixa do Mailpit. Para desligar essa exigência, defina `EMAIL_VERIFICATION_REQUIRED=false`; com `MAIL_ENABLED=false` nenhum e-mail é enviado e a recuperação de senha fica indisponível. As contas do seed já vêm confirmadas.

No checkout de demonstração, `4242 4242 4242 4242` é aprovado e qualquer cartão válido terminado em `0000` (por exemplo `4242 4242 4242 0000`) é recusado. Use validade futura e qualquer CVV de 3 dígitos.

Para enviar e-mails de verdade em vez de capturá-los no Mailpit, defina `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` e `SMTP_REQUIRE_TLS=true` (por exemplo, Gmail com senha de app em `smtp.gmail.com:587`). Sem essas variáveis, tudo vai para o Mailpit.

As variáveis de ambiente são opcionais; para personalizá-las, copie `.env.example` para `.env`. Sem `JWT_ACCESS_SECRET`, o contêiner gera um segredo aleatório na primeira partida e o guarda no volume `backend_data`. O limite de login (`AUTH_RATE_LIMIT`) é de 30 tentativas por minuto por IP, o bastante para trocar de conta durante uma apresentação.

## Como executar localmente

Requer Node.js 22 e Docker (apenas para Mailpit e ntfy).

```bash
npm install
cp backend/.env.example backend/.env
docker compose -f docker-compose.dev.yml up -d
npm run build:contracts
npm run build -w backend
npm run db:migrate
npm run db:seed
npm run dev:backend
npm run dev:frontend
```

O `backend/.env` traz o `JWT_ACCESS_SECRET` exigido pela API; troque o valor por uma string aleatória longa. O `build` do back-end vem antes do seed porque `db:seed` executa o código compilado em `backend/dist`. Execute `dev:backend` e `dev:frontend` em terminais separados. Se as portas 1025 ou 8025 já estiverem ocupadas na sua máquina, defina `MAILPIT_SMTP_PORT` e `MAILPIT_UI_PORT` antes de subir o compose de desenvolvimento e ajuste `SMTP_PORT` no back-end.

Localmente o Mailpit pode subir em 1026 e 8026 quando 1025 e 8025 estão em uso. Nesse caso, a caixa de entrada fica em http://localhost:8026 e o back-end deve usar `SMTP_PORT=1026`:

```bash
MAILPIT_SMTP_PORT=1026 MAILPIT_UI_PORT=8026 docker compose -f docker-compose.dev.yml up -d
```

## Endereços

| Serviço | URL |
|---|---|
| Aplicação | http://localhost:3000 |
| API | http://localhost:3333/api/v1 |
| Swagger | http://localhost:3333/api/docs |
| Mailpit (caixa de entrada) | http://localhost:8025 |
| ntfy (push) | http://localhost:8080 |

## Credenciais de demonstração

Contas fictícias, criadas pelo seed apenas para desenvolvimento. Não use em ambiente real.

| Perfil | E-mail | Senha |
|---|---|---|
| Administrador | admin@viajar.local | Viajar@2026 |
| Turista | turista@viajar.local | Viajar@2026 |
| Turista (com histórico) | ana.ribeiro@viajar.local | Viajar@2026 |
| Turista (com histórico) | thiago.nakamura@viajar.local | Viajar@2026 |
| Turista (com histórico) | fernanda.kowalski@viajar.local | Viajar@2026 |
| Turista (com histórico) | lucas.bortolini@viajar.local | Viajar@2026 |
| Parceiro de hospedagem | hospedagem@viajar.local | Viajar@2026 |
| Parceiro de experiências | experiencias@viajar.local | Viajar@2026 |
| Parceiro pendente de aprovação | parceiro.pendente@viajar.local | Viajar@2026 |

## Testes

```bash
npm test -w backend
npm run test:e2e -w backend
npm run test:e2e -w frontend
```

Os testes da API (`test:e2e -w backend`) usam um SQLite em memória e não precisam de nada rodando. Os testes do Playwright (`test:e2e -w frontend`) precisam do back-end e do front-end já no ar, com o banco recém-semeado (`npm run db:seed`) e `AUTH_RATE_LIMIT` alto (por exemplo, 1000), porque a suíte faz muitos logins seguidos.

## Estrutura do projeto

```
.
├── backend/              API NestJS (SQLite, JWT, Swagger)
├── frontend/             Next.js (landing preservada e telas da aplicação)
├── packages/contracts/   Schemas Zod e tipos compartilhados
├── docs/                 Requisitos, visão, documentação técnica, API, diagramas, arquitetura e plano
├── docker-compose.yml        Pilha completa (back, front, Mailpit, ntfy)
├── docker-compose.dev.yml    Apenas Mailpit e ntfy para desenvolvimento local
└── .env.example          Variáveis do Compose
```

## Demonstração online (Vercel)

- Site: https://viajar-mais.vercel.app
- API e Swagger: https://viajar-mais-api.vercel.app/api/docs

Modo demonstração: a API roda como função serverless (`backend/src/serverless.ts`, `backend/vercel.json`). O banco SQLite já semeado é gerado no build (`npm run build:vercel -w backend`) e copiado para `/tmp` a cada partida a frio, então os dados criados somem de tempos em tempos. E-mail (Mailpit) e push (ntfy) não existem nesse ambiente, por isso a demonstração liga `MAIL_ENABLED=false`: o cadastro entra direto, sem código, e a recuperação de senha avisa que está indisponível; para a aplicação completa, use o Docker.

Limitações conhecidas do modo demonstração:
- Cada instância da função tem a sua própria cópia do banco em `/tmp`; com tráfego paralelo, uma requisição pode cair em outra instância e não enxergar um cadastro, uma sessão ou uma foto recém-criados.
- Os jobs agendados (expirar reservas sem pagamento a cada minuto, concluir estadias a cada hora) só rodam enquanto a instância está aquecida.
- As contas de demonstração, inclusive a de administrador, ficam visíveis na tela de login. É um ambiente público de demonstração, não de produção.

## Documentação

- [Visão e escopo](docs/vision_and_scope.md)
- [Requisitos](docs/requirements.md)
- [Documentação técnica](docs/technical.md): arquitetura, módulos, regras de negócio, segurança, testes
- [Guia da API](docs/api.md): autenticação, erros, paginação, endpoints e fluxo de reserva com curl
- Diagramas: [casos de uso](docs/diagrams/use_cases.md), [descrição dos casos de uso](docs/diagrams/use_case_descriptions.md), [diagrama de classes](docs/diagrams/class_diagram.md), [diagramas de atividades](docs/diagrams/activity_diagrams.md), [modelo lógico](docs/diagrams/logical_model.md) e o MER em [modelo de dados](docs/architecture/04_data_model.md)
- Arquitetura: [diagnóstico do ambiente](docs/architecture/01_environment_diagnosis.md), [proposta](docs/architecture/02_architecture.md), [stack](docs/architecture/03_stack.md), [modelo de dados](docs/architecture/04_data_model.md), [mapa de navegação](docs/architecture/05_navigation_map.md), [riscos e decisões](docs/architecture/06_risks_and_decisions.md)
- Plano: [índice](docs/plan/plan_index.md) e as fases em [docs/plan](docs/plan)
