# Descrição dos principais casos de uso

Os cinco casos de uso abaixo correspondem aos Fluxos 1 a 5 do requisito ([requirements.md](../requirements.md), seção 9). O mapeamento com as rotas está em [api.md](../api.md) e com as regras em [technical.md](../technical.md).

## UC-01 Cadastro e publicação de hospedagem (Fluxo 1)

| Campo | Descrição |
|---|---|
| Atores | Proprietário (principal), Administrador, Sistema |
| Objetivo | Colocar uma hospedagem nas pesquisas dos turistas |
| Regras | RN02, RN03, RN16 |
| Pré-condições | O proprietário ainda não tem pedido de parceria em andamento. O administrador está autenticado |
| Pós-condições | A hospedagem tem `status = published`, o parceiro está `approved` e as ações ficam na auditoria |

**Fluxo principal**

1. O proprietário cria a conta (`POST /auth/register`) e entra.
2. Solicita acesso como parceiro de hospedagem (`POST /partners/apply`) com nome fantasia, documento, telefone e descrição. O pedido fica `pending`.
3. O administrador abre a fila de parceiros e aprova o pedido (`POST /admin/partners/{id}/approve`).
4. O sistema concede o papel `lodging_owner`, registra a auditoria e notifica o proprietário (`partner_approved`).
5. O proprietário cria o estabelecimento em rascunho (`POST /partner/accommodations`).
6. Cadastra as acomodações com capacidade, diária e quantidade; o sistema gera 365 dias de disponibilidade.
7. Configura comodidades, fotos, política de cancelamento, preços por período e bloqueios.
8. Envia o anúncio para análise (`POST /partner/accommodations/{id}/submit`); o status passa a `pending_review`.
9. O administrador aprova o anúncio (`POST /admin/accommodations/{id}/approve`); o status passa a `published` e o proprietário é notificado (`listing_approved`).
10. A hospedagem aparece em `/accommodations` e na busca.

**Fluxos alternativos**

- 3a. O administrador rejeita o pedido de parceria com um motivo: status `rejected`, notificação `partner_rejected`; o usuário continua turista.
- 5a. Parceiro ainda não aprovado tenta cadastrar: 403 `PARTNER_NOT_APPROVED`.
- 8a. Hospedagem sem acomodação ativa não pode ser enviada para análise.
- 9a. O administrador rejeita o anúncio com motivo: status `rejected`, notificação `listing_rejected`; o proprietário corrige e reenvia.
- 10a. O administrador suspende um anúncio publicado (`suspend`): ele some da busca e pode ser reativado (`reinstate`).

## UC-02 Reserva de hospedagem (Fluxo 2)

| Campo | Descrição |
|---|---|
| Atores | Turista (principal), Sistema |
| Objetivo | Reservar e pagar uma acomodação para um período |
| Regras | RN01, RN04, RN05, RN07, RN08, RN09, RN12, RN17 |
| Pré-condições | Turista autenticado. Hospedagem publicada, com unidades livres em todas as noites |
| Pós-condições | Reserva `confirmed`, estoque decrementado, transação aprovada registrada, comprovante emitido, notificação criada |

**Fluxo principal**

1. O turista pesquisa um destino com datas e número de hóspedes (`GET /accommodations`).
2. Compara os resultados, abre uma hospedagem e escolhe a acomodação.
3. Consulta o calendário (`GET /accommodations/{slug}/availability`) e o valor total (`POST /reservations/quote`).
4. Confirma os dados. O sistema cria a reserva (`POST /reservations` com `idempotencyKey`), reserva o estoque de forma atômica e congela preço e política de cancelamento. Status `pending_payment`, prazo de 15 minutos.
5. O turista escolhe o método de pagamento demonstrativo e paga (`POST /reservations/{code}/pay`).
6. O sistema aprova a simulação, registra a transação, muda a reserva para `confirmed` e emite o comprovante.
7. O turista recebe a notificação interna (e e-mail e push) e consulta o comprovante (`GET /reservations/{code}/receipt`).

**Fluxos alternativos**

- 3a. Não há unidades livres em alguma noite: a cotação indica indisponibilidade.
- 4a. Duas pessoas disputam a última unidade: a atualização condicional falha para uma delas e a API responde 409 `RESERVATION_UNAVAILABLE`; nada é reservado.
- 4b. A mesma `idempotencyKey` é reenviada (clique duplo): a API devolve a reserva existente com 200.
- 4c. Cupom inválido: 422 `COUPON_INVALID`.
- 5a. Número de cartão que não passa na verificação de Luhn ou validade vencida: o formulário e a API respondem 400 com o campo destacado.
- 6a. Pagamento recusado (cartão final `0000`): 422 `PAYMENT_DECLINED`, notificação `payment_declined`, a reserva continua `pending_payment` e o turista pode tentar de novo dentro do prazo.
- 6b. O prazo vence sem pagamento aprovado: o job cancela a reserva, libera o estoque e notifica (`reservation_expired`).
- 1a. Visitante sem sessão tenta reservar: 401 e redirecionamento para `/entrar`.

## UC-03 Contratação de experiência turística (Fluxo 3)

| Campo | Descrição |
|---|---|
| Atores | Turista (principal), Prestador, Sistema |
| Objetivo | Contratar uma sessão de experiência para um número de participantes |
| Regras | RN01, RN04, RN06, RN07, RN08, RN09 |
| Pré-condições | Turista autenticado. Experiência publicada com sessão aberta e vagas |
| Pós-condições | Reserva `confirmed`, `reserved_seats` incrementado, pagamento e comprovante registrados |

**Fluxo principal**

1. O turista pesquisa experiências por destino e categoria (`GET /experiences`).
2. Seleciona uma atividade e consulta descrição, duração, preço e avaliações.
3. Escolhe uma sessão com data e horário e informa a quantidade de participantes.
4. O sistema verifica as vagas na cotação (`POST /reservations/quote` com `kind: experience`).
5. O turista confirma; o sistema cria a reserva (`pending_payment`) e reserva as vagas de forma atômica.
6. O turista paga (`POST /reservations/{code}/pay`), por exemplo com `demo_pix`.
7. O sistema aprova, confirma a reserva, registra a transação e emite o comprovante. As vagas ficam consumidas.
8. O prestador vê a contratação em `/partner/reservations` e a lista de participantes.

**Fluxos alternativos**

- 4a. Participantes acima das vagas: a cotação indica indisponibilidade e a criação responde erro de capacidade.
- 6a. Pagamento recusado: a reserva permanece pendente até o prazo de 15 minutos.
- 6b. Prazo vencido: o job cancela e devolve as vagas.
- 8a. O prestador cancela a contratação: o turista recebe reembolso integral.

## UC-04 Cancelamento de reserva (Fluxo 4)

| Campo | Descrição |
|---|---|
| Atores | Turista (principal), Sistema; Parceiro em caso de cancelamento pelo parceiro |
| Objetivo | Cancelar uma reserva e receber o reembolso devido |
| Regras | RN10, RN12 |
| Pré-condições | Reserva do próprio turista em `pending_payment` ou `confirmed` |
| Pós-condições | Reserva `cancelled`, estoque devolvido, reembolso simulado registrado quando houve cobrança, uso do cupom devolvido |

**Fluxo principal**

1. O turista abre o histórico (`GET /reservations`) e seleciona a reserva.
2. Consulta as condições de cancelamento (`GET /reservations/{code}/cancellation-preview`): política, valor pago, percentual e valor de reembolso.
3. Solicita o cancelamento (`POST /reservations/{code}/cancel`) com um motivo.
4. O sistema calcula o reembolso pela política congelada na contratação, em transação.
5. A reserva passa a `cancelled`, o estoque é devolvido e a operação é registrada.
6. O reembolso, quando há valor, entra como transação `refund` simulada e o turista é notificado (`reservation_cancelled`).

**Fluxos alternativos**

- 2a. Reserva `pending_payment`: nada foi pago, então o reembolso é zero e a explicação informa isso.
- 3a. Reserva já cancelada ou concluída: 409 `RESERVATION_INVALID_STATE`.
- 4a. Política `strict` a menos de 7 dias do início: reembolso zero. `moderate` a menos de 5 dias do início: 50%. `flexible` a menos de 24 horas: zero.
- 3b. Em vez de cancelar, o turista altera datas ou participantes (`PATCH /reservations/{code}/change`, RN11): o sistema revalida disponibilidade, preço e regras do cupom; cobra a diferença ou devolve o valor menor conforme a política de cancelamento.

## UC-05 Avaliação de serviço (Fluxo 5)

| Campo | Descrição |
|---|---|
| Atores | Turista (principal), Parceiro, Administrador |
| Objetivo | Publicar nota e comentário de um serviço realmente contratado |
| Regras | RN13, RN14 |
| Pré-condições | Reserva do turista em `completed` e ainda sem avaliação |
| Pós-condições | Avaliação `published`, nota média e contagem do anúncio atualizadas |

**Fluxo principal**

1. O turista abre as reservas concluídas e vê as pendentes de avaliação (`GET /reviews/pending`).
2. Seleciona a reserva e informa nota de 1 a 5, título e comentário.
3. O sistema valida a elegibilidade: reserva do próprio usuário, concluída, sem avaliação anterior.
4. A avaliação é publicada (`POST /reviews`).
5. Na mesma transação, o sistema recalcula `rating_avg` e `rating_count` do anúncio e notifica o parceiro (`review_received`).
6. O anúncio exibe a nova nota média e a avaliação aparece na lista pública.

**Fluxos alternativos**

- 3a. Reserva não concluída ou de outro usuário: 422 `REVIEW_NOT_ALLOWED`.
- 3b. Reserva já avaliada: 409 `REVIEW_ALREADY_EXISTS`.
- 6a. O parceiro responde à avaliação (`/partner/reviews`).
- 6b. Outro usuário denuncia a avaliação; o administrador resolve a denúncia, podendo ocultar a avaliação (`/admin/review-reports`), e a nota média é recalculada.
