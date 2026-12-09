# 3. Stack definitiva e justificativa

A stack segue o que a disciplina CC6PDSW ensinou (React e Next.js nas aulas 06–11, NestJS, TypeORM, JWT e bcrypt nas aulas 12–17) e os pedidos do grupo (Swagger automático via Zod, e-mail e push locais).

## Versões fixadas

O `nestjs-zod` 5 só aceita `@nestjs/common` ^10 ou ^11. Por isso o backend usa a linha 11 do NestJS, e não a 12.

| Camada | Pacote | Versão | Motivo |
|---|---|---|---|
| Runtime | Node.js | 22 LTS | Disponível na máquina e na imagem Docker |
| Front | next | 16 | App Router (aulas 09–11) |
| Front | react / react-dom | 19 | Aulas 06–07 |
| Front | typescript | 5 | Tarefas pedem TSX |
| Front | tailwindcss | 4 | Aula 03 |
| Front | shadcn/ui (Radix) | CLI 4 | Material de apoio do Front; base da biblioteca própria |
| Front | motion | 12 | Motion design pedido no prompt |
| Front | react-hook-form + @hookform/resolvers | 7 / 5 | Aula 08 |
| Front | zod | 4 | Aula 08 |
| Front | @tanstack/react-query | 5 | Cache, loading e erro dos dados remotos |
| Front | axios | 1 | Aula 10 (instância com interceptors) |
| Front | zustand | 5 | Aula 11 (sessão e notificações) |
| Front | lucide-react | 1 | Ícones |
| Back | @nestjs/core, common, platform-express | 11.2 | Aulas 12–17 |
| Back | nestjs-zod | 5 | DTO e OpenAPI a partir de Zod |
| Back | @nestjs/swagger | 11 | Swagger em `/api/docs` |
| Back | typeorm + @nestjs/typeorm | 0.3.31 / 11 | Aulas 15–16 |
| Back | better-sqlite3 | 12 | Driver SQLite síncrono, sem servidor |
| Back | @nestjs/jwt + bcrypt | 11 / 6 | Aula 17 |
| Back | @nestjs/config | 4 | Env validado com Zod |
| Back | nestjs-pino + pino-http | 4 | Logs estruturados em JSON |
| Back | @nestjs/terminus | 11 | Health checks |
| Back | @nestjs/schedule | 6 | Expirar reservas e concluir estadias |
| Back | @nestjs/throttler | 6 | Limite de tentativas no login (segurança) |
| Back | helmet + cookie-parser | 8 / 1 | Cabeçalhos seguros e cookies |
| Back | multer | 2 | Upload local |
| Back | nodemailer | 7 | SMTP para o Mailpit |
| Testes | jest + ts-jest | 29 | Unitário e integração (padrão do `nest new`) |
| Testes | supertest | 7 | API de ponta a ponta |
| Testes | @playwright/test | 1.x | Fluxos de ponta a ponta no navegador (Fase 7) |
| Infra | Docker + Compose | 29 / 5 | Execução reproduzível |
| Infra | axllent/mailpit | latest | SMTP local com caixa de entrada web |
| Infra | binwiederhier/ntfy | latest | Push local |

## O que foi deliberadamente deixado de fora

- **Prisma e Drizzle:** a disciplina ensina TypeORM.
- **Redux:** Zustand e TanStack Query cobrem o estado.
- **Redis e filas:** o volume acadêmico não justifica. O agendador do Nest basta.
- **Serviços externos de mapa, pagamento, e-mail ou SMS:** fora do escopo, item 5 do prompt.
- **class-validator:** substituído por Zod, que gera Swagger e valida o front com os mesmos schemas. O enunciado do Back-end usava class-validator; a troca é justificada pela autodocumentação.

## Playwright

Playwright é a única ferramenta fora do que a aula ensinou e fora do modelo de stack do grupo. A Fase 7 pede testes de ponta a ponta, e nem Jest nem Supertest testam o navegador.

## Dependências de apoio da biblioteca de componentes

`radix-ui` (primitivos acessíveis usados pelo shadcn/ui), `class-variance-authority`, `clsx`, `tailwind-merge`, `sonner` (toasts), `react-day-picker` + `date-fns` (calendários em pt-BR), `recharts` (gráficos dos painéis) e `@dnd-kit` (reordenar itens do roteiro). Todas são as dependências que o próprio shadcn/ui usa para esses componentes.
