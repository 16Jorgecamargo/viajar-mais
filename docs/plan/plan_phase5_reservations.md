# Fase 5 — Reservas e regras críticas

## Tarefas
1. Cotação: `POST /reservations/quote` (hospedagem: unidade, entrada, saída, hóspedes; experiência: sessão, participantes)
2. Criação com idempotência e reserva de estoque condicional (D4); expiração em 15 min
3. Pagamento simulado (aprovado, recusado com cartão final 0000), estorno, comprovante com snapshot
4. Alteração com revalidação (RN11) e cancelamento por política (RN10)
5. Conclusão (job + ação do parceiro), pontos (RN14), avaliação (RN13)
6. Notificações em cada transição (central, e-mail no Mailpit, push no ntfy)
7. Roteiros com dias e itens reordenáveis; vincular reserva existente
8. Front: fluxo de reserva em etapas com feedback animado, página de pagamento, comprovante imprimível

## Critérios de aceite
- [x] Teste de concorrência: 20 reservas simultâneas para 3 unidades resultam em exatamente 3 sucessos
- [x] Repetir a mesma `idempotencyKey` devolve a mesma reserva
- [x] Preço alterado pelo parceiro não muda reserva confirmada
- [x] Fluxos 2, 3, 4 e 5 do documento de requisitos executados de ponta a ponta no navegador

## Evidências (09/12/2026)

- `backend/test/reservations.e2e-spec.ts`: "never oversells: 20 parallel reservations for 3 units give exactly 3 successes", "returns the same reservation for a repeated idempotency key", "change re-prices with current tariffs while the confirmed price stays frozen (RN11/RN12)". Suíte e2e: 127/127.
- Playwright: `booking.spec.ts` (Fluxos 2, 3 e 4) e `reviews-and-planning.spec.ts` (Fluxo 5), desktop e mobile, aprovados.
