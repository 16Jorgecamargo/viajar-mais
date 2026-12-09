# Fase 7 — Testes e qualidade

## Tarefas
1. Cobertura unitária das regras RN01–RN17
2. E2E da API com Supertest: autenticação, autorização (401/403/404), reservas, pagamentos, avaliações
3. Playwright: fluxos 1 a 5 em desktop e mobile
4. Segurança: revisão de autorização por recurso, rate limit de login, cabeçalhos, upload (tipo e tamanho), sanitização de texto livre
5. Acessibilidade: rótulos, foco visível, navegação por teclado, contraste
6. Performance: índices conferidos com `EXPLAIN QUERY PLAN`, imagens otimizadas, paginação

## Critérios de aceite
- [x] Todos os testes passam, com a saída real registrada no relatório (`docs/quality_report.md` §1: unitários 84/84, API e2e 127/127, Playwright 25 passed / 0 failed em 09/12/2026)
- [x] Nenhuma falha de autorização encontrada na revisão (190 rotas revisadas, `docs/quality_report.md` §2; achados de endurecimento B1–B4 seguem pendentes no backend)
- [ ] Lighthouse acessibilidade ≥ 90 nas páginas públicas principais (não medido; verificação manual de teclado, rótulos, contraste e 375 px em `docs/quality_report.md` §4)
