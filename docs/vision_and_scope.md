# Documento de visão e escopo do Viajar+

Projeto da disciplina CC6PDSW (UTFPR), Tema 5: Sistema de Reserva de Hospedagens e Turismo. Este documento resume a visão do produto e delimita o escopo. O detalhamento dos requisitos está em [requirements.md](requirements.md) e a solução técnica em [technical.md](technical.md).

## 1. Contexto e problema

Quem planeja uma viagem ao Paraná costuma procurar hospedagem em um lugar, passeios em outro e organizar tudo em anotações soltas. Os pequenos estabelecimentos e guias locais, por sua vez, têm pouca visibilidade e controlam calendário, preço e reservas de forma manual, o que gera conflito de datas, overbooking e retrabalho.

O problema que o Viajar+ resolve é a falta de um ambiente único em que o viajante pesquise, compare pela lista de resultados, reserve e organize hospedagens e experiências de um destino, e em que parceiros locais administrem seus serviços e reservas com consistência, sob a supervisão de uma administração.

## 2. Visão do produto

O Viajar+ é um marketplace web e responsivo de hospedagens (hotéis, pousadas, chalés, resorts, casas de temporada) e experiências turísticas oferecidas por parceiros locais, centrado no Paraná. O diferencial é integrar hospedagem e atividades do mesmo destino, com planejamento de roteiros, avaliações de quem realmente contratou, recomendações por regras e um programa simples de fidelidade.

Há três áreas de operação: a área do turista, a área dos parceiros e a área administrativa, além da parte pública (landing, destinos, roteiros e blog).

## 3. Objetivos

**Objetivo geral.** Centralizar a pesquisa, a contratação e a administração de hospedagens e experiências, conectando viajantes a parceiros e gerenciando todo o ciclo da reserva.

**Objetivos específicos.**

- Facilitar a localização e a comparação de hospedagens e atividades.
- Permitir que parceiros cadastrem e administrem seus serviços.
- Controlar disponibilidade e capacidade sem overbooking.
- Automatizar criação, confirmação, alteração e cancelamento de reservas.
- Simular pagamentos eletrônicos, estornos e reembolsos.
- Permitir avaliações baseadas em experiências efetivamente contratadas.
- Oferecer favoritos e planejamento de viagens.
- Dar à administração controle, moderação e indicadores.
- Garantir integridade e segurança dos dados, em conformidade com a LGPD.

## 4. Atores

| Ator | Papel no sistema |
|---|---|
| Visitante | Navega, pesquisa e consulta anúncios sem conta; pode se cadastrar |
| Turista | Reserva, paga (simulação), cancela, avalia, favorita, monta roteiros e acumula pontos |
| Proprietário de hospedagem | Cadastra estabelecimentos e acomodações, define preços e calendário, acompanha reservas e indicadores |
| Prestador de experiências | Cadastra experiências e sessões, define capacidade e preço por participante, acompanha contratações |
| Administrador | Aprova parceiros e anúncios, modera avaliações, gerencia usuários e catálogos, consulta indicadores e auditoria |
| Sistema e agendador | Expira reservas sem pagamento, conclui estadias, concede pontos e envia notificações |

Os casos de uso por ator estão em [diagrams/use_cases.md](diagrams/use_cases.md).

## 5. Escopo

### 5.1. Incluído

- Cadastro, autenticação, recuperação de senha e perfis com permissões (turista, proprietário, prestador, administrador).
- Solicitação e aprovação de parceiros.
- Catálogo de hospedagens com acomodações e de experiências com sessões, com fotos, comodidades, categorias e políticas de cancelamento.
- Publicação com moderação: rascunho, análise, aprovação, rejeição, suspensão.
- Geografia do Paraná: regiões, destinos (municípios) e pontos de interesse.
- Pesquisa, filtros (preço, avaliação, tipo, hóspedes, período, comodidades) e ordenação.
- Calendário de disponibilidade e preços por período; vagas por sessão.
- Reservas com cálculo automático, cupons, alteração e cancelamento com reembolso pela política.
- Pagamento simulado, histórico financeiro e comprovante digital.
- Avaliações, respostas do parceiro, denúncias e moderação.
- Favoritos e planejamento de viagens (roteiros por dia, públicos ou privados).
- Recomendações baseadas em regras e programa de fidelidade com benefícios e cupons.
- Central de notificações internas, com e-mail local (Mailpit) e push local (ntfy).
- Painéis de parceiro e administrativo com indicadores, relatórios por período e exportação CSV.
- Trilha de auditoria de operações administrativas.
- Conteúdo (blog, promoções, newsletter) e landing page integrada à API.
- LGPD: consentimento, exportação de dados e exclusão com anonimização.
- Documentação, testes automatizados e execução com Docker Compose.

### 5.2. Excluído

- Pagamento real e armazenamento de dados de cartão (o pagamento é uma simulação).
- Serviços comerciais externos de e-mail, SMS, WhatsApp, mapas ou geolocalização. O e-mail usa o Mailpit local e a localização usa só dados cadastrados.
- Transporte, passagens aéreas, seguros de viagem e reservas de restaurantes.
- Emissão de nota fiscal: o comprovante registra a reserva na plataforma e não tem valor fiscal (RN17).
- Inteligência artificial nas recomendações.
- Aplicativo móvel nativo.
- Operação em produção, com cobrança real, SLA e suporte.

## 6. Premissas

- Os parceiros e os dados de demonstração são fictícios, criados por um seed, e as contas de demonstração não devem ser usadas fora do desenvolvimento.
- Todo usuário é turista; parceiros ganham um segundo papel após a aprovação (decisão A6).
- Toda reserva exige pagamento simulado antecipado (A7); confirma ao pagar e expira em 15 minutos sem pagamento.
- O fuso da plataforma é `America/Sao_Paulo` e os valores são em reais, armazenados em centavos.
- O avaliador usa navegador moderno com JavaScript; o push depende da permissão do usuário e de contexto seguro (`localhost` conta como seguro).
- Existe Docker com Compose v2 e Node.js 22 no ambiente de execução.

## 7. Restrições

- Prazo da disciplina: entrega em 10/12/2026 às 08:20, o que levou à entrega em fases e à priorização dos fluxos dos critérios de aceitação (risco R1).
- Stack definida: Next.js, NestJS, TypeORM e SQLite, com contratos Zod compartilhados.
- SQLite com uma conexão de escrita: exige a trava global de escrita (A15) e limita a escala horizontal.
- Sem integrações comerciais externas (limitação do requisito).
- Código sem comentários, com nomes em inglês e textos de interface em português do Brasil.
- Landing page preservada, trocando apenas a origem dos dados e os destinos dos links.

## 8. Requisitos não funcionais de referência

Segurança (RNF01, RNF02), integridade dos dados (RNF03), usabilidade e responsividade (RNF04, RNF05), desempenho (RNF06), manutenibilidade (RNF07), escalabilidade (RNF08), compatibilidade (RNF09), LGPD (RNF10), tratamento de erros (RNF11) e acessibilidade (RNF12). A forma como cada um é atendido está em [technical.md](technical.md), seções 6 a 10.

## 9. Critérios de sucesso

O sistema é considerado adequado quando é possível demonstrar, de ponta a ponta, os 12 critérios gerais de aceitação do requisito (seção 11):

1. Cadastro, autenticação e acesso diferenciado por perfil.
2. Cadastro e aprovação de hospedagens e experiências.
3. Gerenciamento de acomodações, preços e disponibilidade.
4. Pesquisa e filtragem dos serviços.
5. Reservas com validação de disponibilidade.
6. Pagamento simulado e atualização dos estados da reserva.
7. Consulta, alteração e cancelamento de reservas.
8. Comprovantes digitais.
9. Publicação e consulta de avaliações.
10. Favoritos e planejamentos de viagem.
11. Gerenciamento de serviços por parceiros.
12. Indicadores e gerenciamento administrativo.

Critérios mensuráveis adicionais, verificáveis nos testes automatizados: nenhuma reserva ultrapassa a disponibilidade, mesmo com 20 requisições simultâneas disputando 3 unidades; a suíte do back-end passa por inteiro (84 testes unitários e 127 de integração em 09/12/2026); os fluxos 2, 3 e 4 passam nos testes de ponta a ponta do Playwright; páginas internas não apontam para rotas inexistentes; rotas protegidas exigem sessão e papel.

## 10. Entregáveis

| Entregável | Onde |
|---|---|
| Visão e escopo | este documento |
| Requisitos | [requirements.md](requirements.md) |
| Casos de uso e descrições | [diagrams/use_cases.md](diagrams/use_cases.md), [diagrams/use_case_descriptions.md](diagrams/use_case_descriptions.md) |
| Diagrama de classes | [diagrams/class_diagram.md](diagrams/class_diagram.md) |
| Diagramas de atividades | [diagrams/activity_diagrams.md](diagrams/activity_diagrams.md) |
| MER | [architecture/04_data_model.md](architecture/04_data_model.md) |
| Modelo lógico | [diagrams/logical_model.md](diagrams/logical_model.md) |
| Protótipos das interfaces | Aplicação em execução e mapa de navegação em [architecture/05_navigation_map.md](architecture/05_navigation_map.md) |
| Implementação | `backend/`, `frontend/`, `packages/contracts/` |
| Testes | [technical.md](technical.md), seção 10 |
| Documentação técnica e da API | [technical.md](technical.md), [api.md](api.md) |

## 11. Riscos principais

Prazo curto, overbooking, concorrência de escrita no SQLite, regressão visual da landing e telas com aparência genérica. A lista completa, com mitigações, está em [architecture/06_risks_and_decisions.md](architecture/06_risks_and_decisions.md).
