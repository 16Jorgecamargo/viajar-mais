# Relatório de qualidade — Fase 7

Data: 09/12/2026. Ambiente: backend `nest start --watch` em :3333 e Next dev em :3000, compartilhados com outro agente que alterava `backend/src` durante a sessão (o backend reiniciou algumas vezes por causa do watch). Todos os números abaixo vêm de execuções reais desta sessão.

## 1. Resultados dos testes

| Suíte | Comando | Resultado |
|---|---|---|
| Unitários (Jest) | `cd backend && npx jest` | `Test Suites: 9 passed, 9 total` · `Tests: 84 passed, 84 total` (8,1 s) |
| API e2e (Jest + Supertest, SQLite em memória) | `cd backend && npx jest --config test/jest-e2e.json --runInBand` | `Test Suites: 16 passed, 16 total` · `Tests: 127 passed, 127 total` (22,1 s). Uma execução anterior desta sessão deu 122/122: o outro agente acrescentou testes no meio do caminho. |
| Navegador (Playwright, desktop 1440 e mobile 375) | `cd frontend && npx playwright test` | Execução final: `25 passed, 9 skipped (2.5m)`, 0 falhas. Os 9 skips são de propósito: `links.spec.ts` (4) e `security.spec.ts` (5) rodam só em desktop porque checam servidor e rotas, iguais nas duas larguras. A execução completa anterior deu `23 passed, 1 failed, 8 skipped (4.6m)`; a falha revelou o bug F6, corrigido. |

### 1.1 Execução inicial do Playwright e investigação

Primeira execução (4 specs originais): `2 failed, 10 passed (1.6m)`.

- `[desktop] partner.spec.ts` parou em "Não foi possível conectar. Tente novamente." ao enviar para análise, e a foto recém-enviada aparecia quebrada.
- `[mobile] auth-and-account.spec.ts` ficou no skeleton de `/conta/perfil` com o cabeçalho mostrando "Entrar" (sessão perdida).

Causa: o backend em :3333 estava fora do ar no momento (`curl` → conexão recusada; voltou com `GET /api/v1/health` 200 segundos depois), reiniciado pelo `--watch` por causa das edições do outro agente. Não é bug do produto. Com o backend de volta, os dois specs passaram em desktop e mobile: `6 passed (27.1s)`. O upload servido por `/uploads/accommodations/<uuid>.png` respondeu 200 `image/png` pelo proxy do Next.

### 1.2 Specs novos desta fase

| Spec | O que cobre | Resultado isolado |
|---|---|---|
| `frontend/e2e/links.spec.ts` | Varre os `<a href>` internos de `/`, `/explorar`, `/destinos`, um destino, uma hospedagem, uma experiência, `/blog`, `/roteiros`, `/seja-parceiro`, e com sessão `/conta` (turista), `/parceiro` (hospedagem), `/admin` (admin). Cada link é requisitado e reprovado se der 404, 5xx ou a página de "não encontrado" do Next. | `4 passed (29.8s)`: 85 links públicos, 21 da conta, 14 do parceiro, 14 do admin, nenhum quebrado |
| `frontend/e2e/security.spec.ts` | Redirecionamento aberto via `?next=` (6 variações hostis e 1 válida), login durante uma renovação de sessão lenta (F6), flags dos cookies `vj_access`/`vj_refresh`, 401 sem sessão, 403 de turista em rotas de admin/parceiro, 404 para reserva alheia/inexistente, cabeçalhos de proteção no Next e na API | `4 passed (9.4s)`; depois do teste de F6, `5 passed` em desktop junto com `auth-and-account` (`9 passed (57.5s)`) |
| `frontend/e2e/reviews-and-planning.spec.ts` | Fluxo 5 de ponta a ponta com dados próprios (reserva para hoje criada pela API, paga via Pix, concluída pelo parceiro, avaliada na interface, conferida no anúncio, 409 para segunda avaliação), busca com filtro de nota na URL, favorito (sem gerar reserva, RN15) e novo roteiro pelo diálogo | `4 passed (13.1s)` |

## 2. Revisão de autorização

Leitura de todos os 38 controllers em `backend/src/modules/**` e dos services/repositories que eles chamam. Guards globais (`backend/src/app.module.ts:76-78`): `ThrottlerGuard`, `JwtAuthGuard` (sessão exigida por padrão) e `RolesGuard`.

| Grupo | Rotas | Proteção | Observações |
|---|---:|---|---|
| Públicas (`@Public`) | 32 | nenhuma | Catálogo, destinos, regiões, hospedagens, experiências, busca, artigos, promoções ativas, landing, avaliações publicadas, benefícios, roteiros públicos, recomendações, health, newsletter e as rotas de `auth` (register, login, refresh, logout, forgot, reset). Nenhuma expõe dado privado. |
| Turista autenticado | 46 | sessão | Reservas, pagamentos, comprovante, favoritos, roteiros, notificações, fidelidade, perfil e LGPD. Toda consulta é filtrada por `userId` (`findOwned`, `listOwned`, `notification.userId`); recurso alheio → 404. |
| Parceiro | 46 | `ApprovedPartnerGuard` (catálogo) ou `@Roles('lodging_owner','experience_provider')` | Hospedagem, acomodação, calendário, fotos, sessões e participantes sempre buscados por `partner.id` (`findOwned`, `findOwnedUnit`, `findSession(experienceId, …)`, `findPhoto(listingId, …)`). Reservas do parceiro: `findPartnerOwned`. Resposta a avaliação: confere o dono do anúncio. |
| Admin | 66 | `@Roles('admin')` na classe (ou no método em `payments.controller.ts:43`) | 43 de 43 mutações administrativas têm `@Audited` (RN16). Admin não consegue suspender a si mesmo nem remover o próprio papel (`admin-users.service.ts:64,78`). |
| **Total** | **190** | | |

Outros pontos conferidos:

- Atribuição em massa: os schemas Zod de entrada (`packages/contracts/src/*.ts`) não aceitam `status`, `partnerId`, `userId` nem `ratingAvg`, e nenhum usa `.passthrough()`/`.loose()`, então campos extras são descartados.
- Upload: `ImageUpload` e avatar aceitam só JPEG/PNG/WebP, 5 MB, 1 arquivo; `ImageStorageService.validate` confere a assinatura binária contra o MIME, grava com nome UUID e flag `wx`; a remoção só aceita caminhos `/uploads/(accommodations|experiences|destinations)/…`.
- CSV: `escapeCsvField` neutraliza `= + @ \t \r` e todo texto iniciado por `-` que não seja número ou moeda (achado B2, corrigido).
- Markdown dos artigos: renderizador próprio que monta elementos React (sem `dangerouslySetInnerHTML`, sem HTML bruto); links só `/…`, `http(s)://` e `mailto:`.
- Cookies: `httpOnly`, `sameSite: 'lax'`, `path: '/'`, `secure` por variável (`session-cookies.service.ts:27`), confirmados no navegador pelo `security.spec.ts`.
- Cabeçalhos da API via helmet (CSP, HSTS, nosniff, X-Frame-Options), conferidos com `curl -I`.

Conclusão: nenhuma falha de acesso a recurso de outro usuário ou de outro parceiro foi encontrada. Os achados de segurança abaixo são de endurecimento (redirect, cabeçalhos, rate limit, CSV). O achado F6 é de robustez da sessão.

## 3. Achados

| # | Severidade | Status | Local | Descrição | Correção |
|---|---|---|---|---|---|
| F1 | média | corrigido | `frontend/src/lib/roles.ts:21` | Redirecionamento aberto após o login. `safeNextPath` aceitava `"/\t/evil.example"`: o navegador remove o TAB e `new URL("/\t/evil.example/conta", origem)` resolve para `http://evil.example/conta`. | Rejeita caracteres de controle e `\`, resolve com `new URL` contra uma origem fixa e só devolve o caminho se a origem continuar a mesma. Coberto por `security.spec.ts`. |
| F2 | média | corrigido | `frontend/next.config.ts:12` | Páginas do Next (inclusive `/conta`, `/parceiro`, `/admin`) não enviavam nenhum cabeçalho de proteção, então podiam ser carregadas em iframe (clickjacking). | `headers()` com `Content-Security-Policy: frame-ancestors 'self'; base-uri 'self'; object-src 'none'; form-action 'self'`, `X-Frame-Options: SAMEORIGIN`, `nosniff`, `Referrer-Policy` e `Permissions-Policy`. Coberto por `security.spec.ts`. |
| F3 | baixa | corrigido | `frontend/src/components/blog/markdown.tsx:59`, `frontend/src/features/admin-content/components/markdown-preview.tsx:68` | Link de markdown `"/\evil.example"` passava no filtro (começa com `/` e não com `//`) e o navegador trata `/\` como `//`. Exige conta de admin para explorar. | Rejeita `\` e caracteres de controle no href. |
| F4 | baixa | corrigido | `frontend/src/components/ui/calendar.tsx:3` | O calendário (react-day-picker 9) usava o locale do date-fns, que não traz rótulos: leitores de tela ouviam "Today, quarta-feira…" em inglês. | Usa `ptBR` de `react-day-picker/locale`. Agora o rótulo é "Hoje, quarta-feira, 9 de dezembro de 2026", com "Ir para o mês anterior" e "Ir para o próximo mês". |
| F5 | baixa | corrigido | `frontend/public/landing.html:144` | O controle de volume da landing não tinha nome acessível: o `<label>` que o envolve também contém um `<output>`, que é rotulável e "pega" o rótulo. | `aria-label="Volume"` no `input[type=range]`. |
| F6 | alta | corrigido | `frontend/src/lib/http.ts:18-46`, `frontend/src/features/auth/api.ts:18,23` | Corrida que apagava a sessão logo após o login. Visitante anônimo abre `/entrar` → `GET /auth/me` 401 → o interceptor dispara `POST /auth/refresh` (sem cookie). Se o login termina antes da resposta do refresh, essa resposta 401 traz `Set-Cookie` limpando `vj_access`/`vj_refresh` e o usuário volta para `/entrar` sem mensagem. Achado no trace da falha `[mobile] auth-and-account › parceria` na 2ª execução completa (login 200, refresh 401 logo depois, `/admin/parceiros` → 307 para `/entrar`). | `startSession()` espera o refresh em andamento antes de enviar login/cadastro, e um 401 que chega durante o login reaproveita o resultado do login em vez de abrir outro refresh. Teste determinístico em `security.spec.ts` (atrasa a resposta do refresh em 2 s): **falha sem a correção** (`Expected: true, Received: false` no cookie) e passa com ela. |
| B4 | média | corrigido | `backend/src/modules/auth/auth.controller.ts:62-70` | `POST /auth/refresh` limpa os cookies em qualquer falha, mesmo quando a requisição não trouxe `vj_refresh`. É o que torna a corrida F6 destrutiva, e outro cliente (outra aba, app) poderia sofrer o mesmo. | Só limpar quando havia token: `if (refreshTokenOf(request)) this.sessionCookies.clear(response);`. |
| B1 | média | corrigido | `backend/src/configure-app.ts:13` | `trust proxy` aceita só `loopback`. No `docker-compose.yml` o Next chama `http://backend:3333`, então o backend vê o IP do container do frontend e ignora o `X-Forwarded-For`: todos os visitantes passam a dividir o mesmo balde do throttler. Em produção (5 tentativas/min no login) um único atacante bloqueia o login de todos. Conclusão tirada da configuração, sem teste em Docker. | `app.set('trust proxy', ['loopback', 'uniquelocal'])`, ou uma variável `TRUST_PROXY` com a sub-rede da rede do compose. |
| B2 | baixa | corrigido | `backend/src/modules/admin/reporting/csv.ts:41` | `neutralizeFormula` deixa passar `-` seguido de dígito para manter valores como `-12,00`, mas texto livre como `-1+1` ou `-2+3+cmd\|' /C calc'!A0` (nome de hóspede, título de anúncio) chega ao Excel como fórmula. | Neutralizar todo texto que comece com `-`, exceto quando casar exatamente com número/moeda: `/^-\d{1,3}(\.\d{3})*(,\d+)?$/`. Outra opção é marcar as colunas monetárias como numéricas no `CsvColumn`. |
| B3 | baixa | corrigido | `backend/src/modules/auth/auth.controller.ts:39-40` | `POST /auth/register` não tem `@Throttle(authThrottle)` e fica só no limite global de 300/min por IP, o que permite criar contas em massa. | Adicionar `@Throttle(authThrottle)` (ou um limite próprio, por exemplo 10/min). |
| O1 | informativo | — | rotas dinâmicas públicas | Slug inexistente (`/destinos/nao-existe`) responde HTTP 200 com a página "não encontrada" para navegadores comuns, porque os metadados chegam por streaming. Para robôs (`Googlebot`) a resposta é 404. É o comportamento esperado do Next 16, sem impacto de SEO. O `links.spec.ts` detecta os dois casos. | — |
| O2 | informativo | — | `frontend/src/features/auth/components/login-form.tsx:66` | "Esqueci minha senha" fica no rótulo da senha, então a ordem de Tab é e-mail → "Esqueci minha senha" → senha. É um padrão comum e intencional, mantido. | — |

## 4. Acessibilidade e responsividade

Verificado com Playwright MCP (navegador isolado) nesta sessão.

**Teclado e foco**
- Cabeçalho público (`/explorar`, 1440 px): o primeiro Tab leva a "Ir para o conteúdo", depois logo, Explorar, Destinos, Hospedagens, Experiências, Roteiros, Blog, Seja parceiro, Criar conta e Entrar, todos com anel de foco visível. As regiões do mapa são focáveis e o foco aparece como traço petróleo (`focus-visible:[stroke:#0f5a66]`).
- Login: campos com `<label>` ("E-mail*", "Senha*"), `autocomplete` correto. Ao enviar vazio, `aria-invalid="true"` + `aria-describedby` apontando para "Informe um e-mail válido" / "Informe sua senha", e o foco vai para o primeiro campo inválido.
- Painel de reserva (`/hospedagens/chale-da-geada`): escolha de acomodação como `radio`, botão "Entrada e saída", steppers "Diminuir/Aumentar hóspedes", todos com foco visível. O calendário abre com foco no dia de hoje, as setas movem entre os dias, Escape fecha e o foco volta para "Entrada e saída".
- Diálogos: no menu mobile (375 px), Enter abre `role=dialog` com foco em "Fechar", 15 Tabs ficam presos dentro dele, Escape fecha e o foco volta para "Abrir menu". No diálogo "Novo roteiro" (`/conta/roteiros`), o foco entra no diálogo, Escape fecha e o foco volta para "Novo roteiro".

**Rótulos**: varredura de campos sem rótulo e botões sem nome em `/`, `/explorar`, `/hospedagens`, `/cadastro`, uma hospedagem, `/blog`, `/conta/perfil`, `/conta/reservas`, `/parceiro/hospedagens/novo`, `/parceiro/disponibilidade`, `/admin/usuarios` e `/admin/relatorios`. Único problema: o volume da landing (F5, corrigido). Checkbox, switch e radio do Radix estão rotulados por `<label for>`. Todas as páginas têm um único `h1` e `lang="pt-BR"`.

**Contraste** (cálculo WCAG com os tokens de `globals.css`): ink-muted sobre creme 6,20 e 5,60; petróleo sobre creme 7,14; terracota-700 sobre creme 6,03; branco sobre musgo-600 5,08, terracota-600 4,78 e petróleo 7,85. O branco sobre laranja-500 daria 3,02, mas essa combinação não aparece em texto no código.

**Estouro horizontal em 375 px** (`scrollWidth > clientWidth`): nenhum em 26 rotas. Públicas: `/`, `/explorar`, `/destinos`, `/destinos/foz-do-iguacu`, `/hospedagens`, `/hospedagens/chale-da-geada`, `/experiencias`, `/experiencias/rafting-no-iguacu`, `/blog`, `/roteiros`, `/seja-parceiro`, `/entrar`, `/cadastro`. Com sessão: `/conta`, `/conta/reservas`, `/conta/favoritos`, `/conta/roteiros`, `/parceiro`, `/parceiro/hospedagens`, `/parceiro/reservas`, `/parceiro/disponibilidade`, `/admin`, `/admin/usuarios`, `/admin/reservas`, `/admin/relatorios`, `/admin/auditoria`.

**Lighthouse**: não executado (exigiria baixar o pacote, o que esta fase não permite). O critério "≥ 90" segue sem evidência.

## 5. Critérios gerais de aceitação (requisitos, seção 11)

| # | Critério | Como demonstrar | Verificado nesta sessão |
|---|---|---|---|
| 1 | Cadastro, autenticação e acesso por perfil | `/cadastro`, `/entrar` → `/conta`; turista em `/admin` vai para `/acesso-negado`; API devolve 401/403 | Sim: `auth-and-account.spec.ts` (login, perfil, saída), `security.spec.ts` (401/403), `auth.e2e-spec.ts` |
| 2 | Cadastro e aprovação de hospedagens e experiências | Parceiro cria rascunho em `/parceiro/hospedagens/novo` e envia para análise; admin aprova em `/admin/anuncios` | Sim: `partner.spec.ts` + `admin.spec.ts` (aprovação e registro na auditoria); `lodging`/`experiences.e2e-spec.ts` |
| 3 | Acomodações, preços e disponibilidade | `/parceiro/hospedagens/:id/acomodacoes`, `/parceiro/disponibilidade`, sessões em `/parceiro/experiencias/:id/sessoes` | Parcial no navegador (acomodação com diária e unidades em `partner.spec.ts`); calendário e sessões em `lodging.e2e-spec.ts` e `experiences.e2e-spec.ts` |
| 4 | Pesquisa e filtragem | `/explorar`, `/hospedagens?nota=4`, filtros por região, datas e hóspedes | Sim: filtro de nota refletido na URL (`reviews-and-planning.spec.ts`); `search.e2e-spec.ts` |
| 5 | Reserva com validação de disponibilidade | Painel de reserva → `/reservar/VJ-…` | Sim: `booking.spec.ts` (fluxos 2 e 3); concorrência de 20 pedidos para 3 unidades em `reservations.e2e-spec.ts` |
| 6 | Pagamento simulado e estados da reserva | `/reservar/VJ-…`: cartão recusado, depois aprovado | Sim: `booking.spec.ts` (recusa e aprovação), `payments.e2e-spec.ts` |
| 7 | Consulta, alteração e cancelamento | `/conta/reservas/VJ-…`: prévia de cancelamento e "Alterar reserva" | Cancelamento com prévia no navegador (`booking.spec.ts`); a alteração está coberta pela API (`reservations.e2e-spec.ts`, RN11/RN12), não pelo navegador |
| 8 | Comprovantes digitais | `/conta/reservas/VJ-…` → comprovante | Sim: `booking.spec.ts` confere "Comprovante de reserva" e "não é nota fiscal" (RN17) |
| 9 | Publicação e consulta de avaliações | `/conta/avaliacoes` → "Avaliar agora" → avaliação aparece no anúncio | Sim: `reviews-and-planning.spec.ts` (Fluxo 5), `reviews.e2e-spec.ts` (RN13, média, moderação) |
| 10 | Favoritos e planejamento | Coração no anúncio → `/conta/favoritos`; "Novo roteiro" em `/conta/roteiros` | Sim: `reviews-and-planning.spec.ts`; `favorites`/`itineraries.e2e-spec.ts` |
| 11 | Gestão de serviços pelo parceiro | `/parceiro/*`: anúncios, fotos, reservas, avaliações, relatórios | Sim para anúncio, acomodação e foto (`partner.spec.ts`) e varredura de links de `/parceiro`; o resto pela API (`dashboard.e2e-spec.ts`, conclusão e cancelamento pelo parceiro em `reservations.e2e-spec.ts`) |
| 12 | Indicadores e gestão administrativa | `/admin` (painel), `/admin/relatorios` (CSV), `/admin/auditoria`, `/admin/usuarios` | Sim: `admin.spec.ts` (painel, moderação, auditoria), `admin.e2e-spec.ts` |

## 6. Arquivos alterados nesta fase

- `frontend/src/lib/http.ts`, `frontend/src/features/auth/api.ts` (F6)
- `frontend/src/lib/roles.ts` (F1)
- `frontend/next.config.ts` (F2)
- `frontend/src/components/blog/markdown.tsx`, `frontend/src/features/admin-content/components/markdown-preview.tsx` (F3)
- `frontend/src/components/ui/calendar.tsx` (F4)
- `frontend/public/landing.html` (F5)
- `frontend/e2e/links.spec.ts`, `frontend/e2e/security.spec.ts`, `frontend/e2e/reviews-and-planning.spec.ts` (novos)

`npx tsc --noEmit -p frontend/tsconfig.json` terminou sem erros depois das alterações. O `next build` fica a cargo do coordenador.

## Rodada final do coordenador (09/12/2026)

- B1–B4 corrigidos em `backend/src/configure-app.ts` (`trust proxy` com `loopback` e `uniquelocal`), `backend/src/modules/auth/auth.controller.ts` (refresh só limpa cookies quando havia token; `@Throttle(authThrottle)` no cadastro) e `backend/src/modules/admin/reporting/csv.ts` (neutralização de `-` não numérico, com casos novos em `reporting.spec.ts`).
- Backend depois das correções: unitários `84 passed, 84 total`; e2e `127 passed, 127 total`.
- `npm run build -w frontend` e `npm run lint -w frontend` sem erros.
- Playwright no banco recém-semeado: `24 passed, 1 failed, 9 skipped (5.4m)`. A falha (`booking › Fluxo 3`, desktop) foi o botão "Reservar" ainda desabilitado enquanto o servidor de desenvolvimento recém-reiniciado compilava as rotas no primeiro acesso; a cotação direta na API respondeu `available: true` e a repetição do spec deu `4 passed (15.6s)`.
- Estouro horizontal em 768 px: nenhum em 11 rotas públicas.
- `docker compose up --build` do zero: quatro serviços `healthy`, seed automático, login e e-mail verificados.
- Animação da gralha nas telas do app (`frontend/src/components/art/gralha-flight.tsx`): o pivô da asa estava em `64.45% 25.4%` por ignorar o deslocamento `y=-170` do SVG da landing; corrigido para `64.45% 52.12%` com a mesma rotação de eixo (20°) da landing.

## Teste de todos os botões (09/12/2026, noite)

Três frentes clicaram em cada botão, link, diálogo e menu em 1440 e 375 px, uma por área. Cada frente deixou um spec de regressão: `frontend/e2e/buttons-public-tourist.spec.ts`, `frontend/e2e/buttons-partner.spec.ts` e `frontend/e2e/buttons-admin.spec.ts`. Em nenhum clique o usuário ou a área mudaram sem querer: sino, menu lateral e menu do avatar mantêm a área atual.

Corrigido no frontend:
- busca da landing com parâmetros que `/explorar` não lia;
- detalhes de hospedagem e experiência com quartos já removidos (cache de 30 s);
- botão de fechar do menu móvel coberto pelo conteúdo;
- diálogo de confirmação que reenviava o formulário de fora (artigo salvo de novo ao excluir);
- toasts cobrindo os botões dos diálogos no celular;
- definir a capa sem arrastar;
- mensagens de validação em inglês;
- destaque de destino em rascunho;
- várias mensagens e nomes acessíveis.

Corrigido no backend:
- `common/database/write-lock.ts`: uma requisição de escrita que nunca terminava segurava a trava global e todo POST seguinte esperava indefinidamente. A trava por requisição agora tem limite de 30 s e registra método e URL quando o limite é atingido (`write-lock.spec.ts`).
- O parceiro pode editar a resposta de uma avaliação; antes recebia 409.
- O parceiro é avisado quando uma reserva é paga e quando o viajante cancela uma reserva confirmada.
- Apagar a foto que era capa de um destino troca a capa pela próxima foto ou a remove.
- O link da notificação de parceria recusada aponta para `/seja-parceiro`.

Resultado: backend com unitários `87 passed, 87 total` e e2e `128 passed, 128 total`; frontend com `tsc` e `eslint` sem erros.
