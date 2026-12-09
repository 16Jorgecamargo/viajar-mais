# 6. Riscos técnicos e ambiguidades

## Riscos

| # | Risco | Impacto | Mitigação |
|---|---|---|---|
| R1 | Prazo da disciplina (10/12/2026 08:20) muito menor que o escopo total | Alto | Fases entregáveis. Fluxos dos critérios de aceitação primeiro (seção 11 do requisito). Cada fase termina executável |
| R2 | Overbooking com reservas simultâneas | Alto | Contador com atualização condicional atômica dentro de transação (D4); teste de concorrência com 20 requisições paralelas |
| R3 | `nestjs-zod` não suporta NestJS 12 | Médio | Fixar NestJS 11 (verificado no npm) |
| R4 | Regressão visual ao integrar a landing com a API | Alto | A landing não é reescrita: só a fonte dos dados muda. Comparação por screenshot antes e depois |
| R5 | Telas internas com cara de template SaaS | Alto | Skill `viajar-uiux`, tokens próprios, componentes `art/`, revisão visual por screenshot em cada tela |
| R6 | SQLite com escrita concorrente | Médio | WAL + `busy_timeout`; uma conexão de escrita; operações críticas curtas |
| R7 | Cookies de sessão entre portas diferentes | Médio | Proxy de mesma origem no Next (D2) |
| R8 | Agentes em paralelo editando os mesmos arquivos | Médio | Cada agente recebe diretórios exclusivos; `packages/contracts` e entidades são definidos antes do paralelismo |
| R9 | Push do navegador exige permissão do usuário e contexto seguro | Baixo | `localhost` conta como seguro; a central interna é sempre a fonte oficial |
| R10 | Seeds grandes (399 municípios) deixando a subida lenta | Baixo | Seed idempotente, executado uma vez; inserções em lote |

## Ambiguidades e decisões tomadas

| # | Ambiguidade | Decisão | Justificativa |
|---|---|---|---|
| A1 | O requisito exclui e-mail, mas o usuário pediu Mailpit | Toda notificação da central interna também é espelhada por e-mail no Mailpit local (incluindo recuperação de senha, reservas e newsletter) e por push no ntfy; a central interna continua sendo a fonte oficial | O requisito exclui serviços comerciais externos. O Mailpit roda na máquina. RF03 exige recuperar a senha |
| A2 | Prompt pede depoimentos, mas a landing rejeitou depoimentos inventados | Depoimentos vêm de avaliações reais do banco (nota ≥ 4, publicadas) | Nada inventado no front; os seeds geram avaliações de reservas concluídas de demonstração |
| A3 | Blog não está no documento de requisitos | Entidade `Article` simples, só o admin escreve | Prompt pede "Conteúdo e blog" na landing; o custo é baixo |
| A4 | Newsletter sem envio comercial | `NewsletterSubscription` com confirmação via Mailpit | Formulário persiste dado real (regra do prompt) |
| A5 | "Fornecedor de experiências" e "prestador" | Mesmo papel: `experience_provider` | Sinônimos nos dois documentos |
| A6 | Um usuário pode ser turista e parceiro? | Sim. Todo usuário tem `tourist`; parceiros ganham o segundo papel após aprovação | Fluxo 1: o proprietário se cadastra e depois pede acesso |
| A7 | RN08 fala em "reserva que exige pagamento antecipado" | Todas as reservas exigem pagamento simulado antecipado | Simplifica o fluxo e cumpre RN08/RN09 |
| A8 | "Proprietário aprova solicitações conforme regras" | Reserva confirma automaticamente ao pagar; o parceiro pode cancelar com reembolso integral ao turista e concluir estadias | Evita um quinto estado fora dos quatro definidos no Módulo 5 |
| A9 | Conclusão da reserva | Job diário marca `completed` quando a data final passa; o parceiro pode concluir antes para fins de demonstração | Permite demonstrar avaliação e pontos sem esperar dias |
| A10 | Recomendações "pelo perfil" | Pontuação por regras: interesses cadastrados, categorias de favoritos e reservas, região já visitada, popularidade e nota | Sem IA, como o requisito permite |
| A11 | Cupons e promoções | Implementados (`Coupon`, `Promotion`) porque alimentam a barra promocional e os benefícios de fidelidade | Item 4.1 do prompt e Módulo 9 |
| A12 | Pagamento "eletrônico" no PDF do professor | Simulado, com métodos demonstrativos e regra determinística: cartão terminado em 0000 é recusado | Requisito do grupo e item 4.8 do prompt; demonstração reproduzível |
| A13 | LGPD (RNF10) | Consentimento no cadastro, exportação dos dados do usuário em JSON e exclusão lógica com anonimização | Requisito mínimo demonstrável |
| A14 | Alteração (RN11) de reserva já paga e diferença de valor | A alteração libera o estoque antigo e reserva o novo na mesma transação, com as tarifas atuais. O valor pago é a soma das cobranças aprovadas menos os reembolsos. Se o novo total passa do valor pago, a reserva volta para `pending_payment` com novo prazo de 15 minutos e o pagamento cobra só a diferença; se fica abaixo, o sistema registra um reembolso automático da diferença e a reserva continua `confirmed`. Só vale para reservas `pending_payment` ou `confirmed`, do mesmo tipo e do mesmo anúncio, antes do início. O cupom original é reaplicado sobre o novo subtotal sem nova validação. Se a diferença não for paga no prazo, o job de expiração cancela a reserva e reembolsa o que já tinha sido pago. O cancelamento aplica a política congelada ao valor pago. O comprovante é reemitido com o mesmo número e `reissued: true` | Mantém os quatro estados do Módulo 5 sem criar um estado de "cobrança extra"; o preço das reservas confirmadas nunca muda sem uma ação do turista (RN12) |
| A15 | O better-sqlite3 usa uma conexão única no TypeORM: uma escrita de outra requisição cairia dentro de uma transação aberta e seria desfeita com ela | Trava global de escrita reentrante (`backend/src/common/database/write-lock.ts`, com `AsyncLocalStorage`): toda requisição que altera dados, as rotas GET da newsletter que gravam e os jobs agendados rodam um de cada vez; leituras continuam paralelas | O SQLite já serializa escritas, então não há perda de vazão relevante; elimina a classe inteira de bug sem depender de cada módulo lembrar de usar um helper. Verificado: 16 suítes e2e (122 testes na época; 127 após o acabamento), incluindo 20 reservas simultâneas para 3 unidades |
