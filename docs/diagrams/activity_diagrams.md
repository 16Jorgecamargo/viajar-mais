# Diagramas de atividades dos fluxos principais

Um diagrama por fluxo operacional do requisito (seção 9 de [requirements.md](../requirements.md)). Os nomes entre parênteses são as rotas da API ([api.md](../api.md)).

## Fluxo 1 Cadastro e publicação de hospedagem

```mermaid
flowchart TD
  start([Início]) --> reg[Proprietário se cadastra]
  reg --> apply[Solicita acesso como parceiro]
  apply --> review{Administrador analisa o pedido}
  review -->|Rejeita| rejP[Pedido rejeitado com motivo e usuário notificado]
  rejP --> endRej([Fim])
  review -->|Aprova| roleOk[Sistema concede o papel de parceiro, audita e notifica]
  roleOk --> create[Proprietário cria o estabelecimento em rascunho]
  create --> units[Cadastra acomodações com capacidade, diária e quantidade]
  units --> gen[Sistema gera 365 dias de disponibilidade]
  gen --> cfg[Configura fotos, comodidades, política, preços e bloqueios]
  cfg --> hasUnit{Há ao menos uma acomodação ativa?}
  hasUnit -->|Não| units
  hasUnit -->|Sim| submit[Envia para análise: pending_review]
  submit --> mod{Administrador modera o anúncio}
  mod -->|Rejeita| rejL[Anúncio rejeitado com motivo]
  rejL --> fix[Proprietário corrige]
  fix --> submit
  mod -->|Aprova| pub[Status published e proprietário notificado]
  pub --> visible[Hospedagem aparece nas pesquisas]
  visible --> endOk([Fim])
```

## Fluxo 2 Reserva de hospedagem

```mermaid
flowchart TD
  start([Início]) --> search[Turista pesquisa destino, datas e hóspedes]
  search --> results[Consulta resultados com preço do período]
  results --> pick[Seleciona hospedagem e acomodação]
  pick --> quote[Consulta calendário e cotação]
  quote --> avail{Há unidades livres em todas as noites?}
  avail -->|Não| change[Escolhe outras datas ou acomodação]
  change --> quote
  avail -->|Sim| login{Está autenticado?}
  login -->|Não| signin[Entra ou se cadastra]
  signin --> confirm
  login -->|Sim| confirm[Confirma os dados da reserva]
  confirm --> create[Sistema reserva o estoque de forma atômica com idempotencyKey]
  create --> race{Estoque ainda disponível?}
  race -->|Não| conflict[Erro RESERVATION_UNAVAILABLE]
  conflict --> change
  race -->|Sim| pending[Reserva pending_payment com prazo de 15 minutos]
  pending --> pay[Turista paga com método demonstrativo]
  pay --> result{Simulação aprovada?}
  result -->|Recusada| declined[Transação declined e notificação]
  declined --> deadline{Prazo ainda vigente?}
  deadline -->|Sim| pay
  deadline -->|Não| expire[Job cancela e libera o estoque]
  expire --> endExp([Fim])
  result -->|Aprovada| ok[Registra transação e confirma a reserva]
  ok --> receipt[Emite comprovante e notifica o turista]
  receipt --> endOk([Fim])
```

## Fluxo 3 Contratação de experiência turística

```mermaid
flowchart TD
  start([Início]) --> search[Turista pesquisa experiências por destino]
  search --> pick[Seleciona atividade]
  pick --> detail[Consulta descrição, duração, preço e avaliações]
  detail --> session[Escolhe data e horário da sessão]
  session --> people[Informa quantidade de participantes]
  people --> cap{Há vagas suficientes na sessão?}
  cap -->|Não| other[Escolhe outra sessão ou menos participantes]
  other --> session
  cap -->|Sim| confirm[Confirma a contratação]
  confirm --> hold[Sistema reserva as vagas de forma atômica]
  hold --> race{Vagas ainda disponíveis?}
  race -->|Não| conflict[Erro de disponibilidade]
  conflict --> other
  race -->|Sim| pending[Reserva pending_payment com prazo de 15 minutos]
  pending --> pay[Simula o pagamento]
  pay --> result{Aprovado?}
  result -->|Não| retry{Prazo vigente?}
  retry -->|Sim| pay
  retry -->|Não| expire[Job cancela e devolve as vagas]
  expire --> endExp([Fim])
  result -->|Sim| ok[Confirma a reserva e emite comprovante]
  ok --> notify[Notifica turista e prestador vê a contratação]
  notify --> endOk([Fim])
```

## Fluxo 4 Cancelamento de reserva

```mermaid
flowchart TD
  start([Início]) --> hist[Turista acessa o histórico de reservas]
  hist --> select[Seleciona uma reserva]
  select --> state{Status é pending_payment ou confirmed?}
  state -->|Não| denied[Erro RESERVATION_INVALID_STATE]
  denied --> endDen([Fim])
  state -->|Sim| preview[Consulta a prévia: política, valor pago e reembolso]
  preview --> decide{Deseja cancelar?}
  decide -->|Não| endKeep([Fim])
  decide -->|Sim| request[Solicita o cancelamento com motivo]
  request --> calc[Sistema calcula o reembolso pela política congelada]
  calc --> paid{Houve cobrança aprovada?}
  paid -->|Não| zero[Reembolso zero]
  paid -->|Sim| refund[Registra transação refund simulada]
  zero --> cancel
  refund --> cancel[Reserva cancelled e estoque devolvido]
  cancel --> points{Pontos já concedidos?}
  points -->|Sim| reverse[Estorna os pontos]
  points -->|Não| notify
  reverse --> notify[Notifica o turista]
  notify --> endOk([Fim])
```

## Fluxo 5 Avaliação de serviço

```mermaid
flowchart TD
  start([Início]) --> hist[Turista abre as reservas concluídas]
  hist --> pending[Vê as reservas pendentes de avaliação]
  pending --> select[Seleciona o serviço contratado]
  select --> form[Informa nota de 1 a 5, título e comentário]
  form --> valid{Reserva é do usuário, concluída e sem avaliação?}
  valid -->|Não| rej[Erro REVIEW_NOT_ALLOWED ou REVIEW_ALREADY_EXISTS]
  rej --> endRej([Fim])
  valid -->|Sim| publish[Avaliação publicada]
  publish --> avg[Recalcula nota média e contagem do anúncio na mesma transação]
  avg --> notify[Notifica o parceiro]
  notify --> reply{Parceiro responde ou alguém denuncia?}
  reply -->|Resposta| partnerReply[Resposta do parceiro exibida]
  reply -->|Denúncia| report[Administrador resolve a denúncia]
  report --> hide{Oculta a avaliação?}
  hide -->|Sim| recompute[Avaliação hidden e nota média recalculada]
  hide -->|Não| keep[Denúncia dispensada]
  reply -->|Nada| endOk([Fim])
  partnerReply --> endOk
  recompute --> endOk
  keep --> endOk
```
