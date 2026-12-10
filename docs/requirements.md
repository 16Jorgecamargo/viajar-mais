# SISTEMA DE RESERVAS DE HOSPEDAGENS E TURISMO
### Plataforma integrada de hospedagem, experiências e planejamento de viagens

## 1. APRESENTAÇÃO DO PROJETO

O projeto consiste no desenvolvimento de uma plataforma digital de turismo que conecta viajantes a estabelecimentos de hospedagem e prestadores de serviços turísticos, permitindo pesquisar, comparar, reservar e gerenciar diferentes serviços relacionados a viagens em um único ambiente.

A plataforma funcionará no modelo de marketplace, reunindo hotéis, pousadas, chalés, resorts, casas de temporada e experiências turísticas oferecidas por parceiros locais.

Diferentemente de sistemas tradicionais de reservas, a solução deverá contemplar não apenas a contratação de hospedagens, mas também a possibilidade de planejar atividades e experiências durante a viagem, possibilitando que o usuário encontre diferentes serviços relacionados ao destino escolhido.

O sistema contará com três áreas principais de operação:

- **Área do turista:** destinada à pesquisa de destinos, consulta de serviços, planejamento de viagens, realização de reservas, pagamentos simulados e avaliações.
- **Área dos parceiros:** destinada ao gerenciamento de estabelecimentos, acomodações, experiências, preços, disponibilidade e reservas recebidas.
- **Área administrativa:** destinada ao gerenciamento da plataforma, aprovação de parceiros, moderação de anúncios, acompanhamento de operações e consulta de indicadores.

A proposta é desenvolver uma solução integrada, com navegação intuitiva, controle de acesso por perfil, gerenciamento consistente das reservas e organização das informações.

## 2. OBJETIVOS DO SISTEMA

### 2.1. Objetivo geral

Desenvolver uma plataforma digital que centralize a pesquisa, contratação e administração de hospedagens e experiências turísticas, conectando viajantes a parceiros comerciais e oferecendo ferramentas para o gerenciamento de todo o processo de reserva.

### 2.2. Objetivos específicos

- Facilitar a localização e comparação de hospedagens e atividades turísticas.
- Permitir que parceiros cadastrem e administrem seus serviços.
- Disponibilizar mecanismos de controle de disponibilidade e capacidade.
- Automatizar o processo de criação, confirmação, alteração e cancelamento de reservas.
- Implementar um ambiente de simulação de pagamentos eletrônicos.
- Permitir avaliações de serviços com base em experiências efetivamente contratadas.
- Disponibilizar ferramentas de planejamento e organização de viagens.
- Oferecer aos administradores mecanismos de controle e monitoramento.
- Garantir a integridade das informações e a segurança dos dados cadastrados.

## 3. DELIMITAÇÃO DO ESCOPO

O projeto contemplará o desenvolvimento de uma aplicação web responsiva, com funcionalidades acessíveis por diferentes dispositivos.

### Funcionalidades contempladas

- Cadastro, autenticação e gerenciamento de usuários.
- Controle de perfis e permissões.
- Cadastro e gerenciamento de hospedagens.
- Cadastro e gerenciamento de experiências turísticas.
- Gerenciamento de acomodações e unidades disponíveis.
- Pesquisa por destinos e serviços turísticos.
- Filtros e ordenação dos resultados.
- Consulta de disponibilidade e preços.
- Sistema de reservas.
- Alteração e cancelamento de reservas.
- Simulação de pagamentos.
- Emissão de comprovantes de reserva.
- Histórico de operações.
- Avaliações e comentários.
- Lista de favoritos.
- Planejamento de viagens.
- Sistema de recomendações baseado em preferências.
- Programa simplificado de fidelidade.
- Painel de gerenciamento para parceiros.
- Painel administrativo com indicadores.

### Limitações técnicas e funcionais

Para manter o projeto viável dentro do contexto acadêmico, algumas funcionalidades serão representadas por processos internos da aplicação, sem integração com serviços comerciais externos.

O pagamento será simulado, permitindo demonstrar o fluxo de contratação, confirmação e registro financeiro, sem movimentação real de dinheiro.

As notificações serão geradas e apresentadas em uma central interna da plataforma, sem necessidade de integração com serviços de e-mail, SMS ou WhatsApp.

A localização dos estabelecimentos será informada por dados cadastrados, como cidade, estado e endereço, sem necessidade de integração com serviços externos de mapas ou geolocalização.

Não serão contemplados, nesta versão, serviços de transporte, compra de passagens, seguros de viagem, reservas de restaurantes ou gestão de companhias aéreas.

## 4. PERFIS DE USUÁRIOS

### 4.1. Turista

Usuário interessado em pesquisar destinos, contratar hospedagens e experiências turísticas.

Poderá:
- Criar conta e autenticar-se.
- Gerenciar informações pessoais.
- Consultar destinos e categorias turísticas.
- Pesquisar hospedagens e experiências.
- Aplicar filtros de pesquisa.
- Consultar detalhes, fotografias, preços e disponibilidade.
- Comparar opções pela lista de resultados, ordenada por preço, nota ou popularidade.
- Adicionar serviços aos favoritos.
- Organizar viagens em um planejamento pessoal.
- Realizar reservas.
- Simular pagamentos.
- Consultar comprovantes.
- Solicitar alterações e cancelamentos.
- Consultar histórico de reservas.
- Avaliar serviços contratados.
- Consultar pontos e benefícios de fidelidade.

### 4.2. Proprietário de hospedagem

Usuário responsável pela administração de um ou mais estabelecimentos.

Poderá:
- Cadastrar e editar estabelecimentos.
- Cadastrar diferentes tipos de acomodação.
- Gerenciar fotografias e descrições.
- Configurar comodidades e características.
- Definir preços e políticas de cancelamento.
- Gerenciar disponibilidade por calendário.
- Definir quantidade de unidades disponíveis.
- Consultar reservas recebidas.
- Administrar as reservas recebidas: concluir a estadia ou cancelar com reembolso integral ao turista.
- Consultar histórico de hospedagens.
- Visualizar avaliações.
- Acompanhar indicadores de ocupação e faturamento simulado.

### 4.3. Prestador de experiências turísticas

Usuário responsável por oferecer atividades e serviços relacionados ao turismo.

Poderá:
- Cadastrar experiências turísticas.
- Informar descrição, categoria e localização.
- Adicionar fotografias.
- Definir duração e preço por participante.
- Criar datas e horários disponíveis.
- Configurar capacidade máxima de participantes.
- Gerenciar reservas recebidas.
- Consultar listas de participantes.
- Visualizar avaliações.
- Acompanhar indicadores de contratação.

### 4.4. Administrador

Responsável pelo gerenciamento geral e pela supervisão da plataforma.

Poderá:
- Consultar e gerenciar usuários.
- Aprovar ou rejeitar cadastros de parceiros.
- Suspender estabelecimentos e experiências.
- Gerenciar categorias e destinos.
- Moderar avaliações e comentários.
- Consultar reservas realizadas.
- Consultar registros de pagamentos simulados.
- Gerenciar denúncias de avaliações.
- Consultar indicadores financeiros e operacionais.
- Consultar registros de atividades administrativas.

## 5. MÓDULOS DO SISTEMA

### Módulo 1 — Gestão de usuários e autenticação

Responsável pelo gerenciamento de contas, autenticação e controle de acesso.

Funcionalidades:
- Cadastro de usuários.
- Login e logout.
- Recuperação de senha.
- Edição de perfil.
- Alteração de senha.
- Gerenciamento de permissões.
- Associação de usuários aos respectivos perfis.
- Histórico básico de atividades administrativas (trilha de auditoria).

### Módulo 2 — Catálogo de hospedagens e experiências

Responsável por organizar e disponibilizar os serviços oferecidos pelos parceiros.

Funcionalidades:
- Cadastro de estabelecimentos.
- Cadastro de acomodações.
- Cadastro de experiências turísticas.
- Gerenciamento de imagens.
- Cadastro de categorias.
- Descrições e características dos serviços.
- Localização e informações de contato.
- Políticas de utilização e cancelamento.
- Publicação e desativação de anúncios.

Uma hospedagem deverá possuir informações próprias e poderá conter diferentes acomodações.

Exemplo: um hotel poderá cadastrar quartos individuais, duplos, suítes e acomodações familiares, cada um com capacidade, preço e disponibilidade próprios.

Uma experiência turística deverá possuir capacidade máxima e horários específicos de realização.

### Módulo 3 — Pesquisa e descoberta

Responsável por permitir que os usuários encontrem serviços adequados às suas necessidades.

Funcionalidades:
- Pesquisa por cidade, estado ou destino.
- Pesquisa por nome do estabelecimento.
- Pesquisa de experiências por categoria.
- Filtro por preço mínimo e máximo.
- Filtro por avaliação.
- Filtro por tipo de hospedagem.
- Filtro por quantidade de hóspedes.
- Filtro por período de estadia.
- Filtro por comodidades.
- Ordenação por preço, avaliação e popularidade.
- Exibição de resultados em formato de catálogo.
- Visualização detalhada dos anúncios.

### Módulo 4 — Disponibilidade e tarifas

Responsável pelo controle das unidades de hospedagem e das vagas em experiências.

Funcionalidades:
- Calendário de disponibilidade.
- Configuração de preços por período.
- Cadastro de períodos indisponíveis.
- Gerenciamento de quantidade de acomodações.
- Controle de capacidade.
- Consulta de vagas disponíveis.
- Visualização de ocupação.
- Gerenciamento de horários de atividades.
- Atualização das condições de contratação.

O sistema deverá distinguir dois modelos de disponibilidade:

**Hospedagens:** controle de unidades disponíveis por data de entrada e saída.

**Experiências:** controle de vagas por sessão, data e horário.

### Módulo 5 — Gestão de reservas

Responsável por administrar o ciclo de vida de uma contratação.

Funcionalidades:
- Seleção de hospedagem ou experiência.
- Escolha de datas e horários.
- Definição de hóspedes ou participantes.
- Cálculo automático do valor total.
- Apresentação do resumo da contratação.
- Confirmação da solicitação.
- Consulta de status.
- Alteração de reservas.
- Cancelamento de reservas.
- Histórico de contratações.
- Visualização dos detalhes da reserva.
- Geração de comprovante.

O processo deverá manter os seguintes estados:

- Aguardando pagamento.
- Confirmada.
- Concluída.
- Cancelada.

O sistema deverá impedir reservas que excedam a quantidade de unidades ou vagas disponíveis.

### Módulo 6 — Pagamentos simulados

Responsável por representar o processo financeiro dentro da aplicação.

Funcionalidades:
- Seleção de uma modalidade de pagamento fictícia.
- Simulação de aprovação ou recusa.
- Registro da transação simulada.
- Associação do pagamento à reserva.
- Consulta do histórico financeiro.
- Simulação de estorno e reembolso.
- Atualização automática do status da reserva conforme o resultado.

Não serão armazenados dados reais de cartões ou realizadas transações financeiras.

### Módulo 7 — Avaliações e reputação

Responsável por permitir que os usuários compartilhem suas experiências.

Funcionalidades:
- Avaliação por estrelas.
- Publicação de comentários.
- Consulta de avaliações.
- Exibição da nota média.
- Ordenação de avaliações.
- Denúncia de comentários inadequados.
- Moderação administrativa.

Somente usuários com reservas concluídas poderão avaliar os respectivos serviços.

### Módulo 8 — Favoritos e planejamento de viagens

Este módulo amplia a experiência do turista, indo além da simples realização de reservas.

Funcionalidades:
- Adicionar hospedagens aos favoritos.
- Adicionar experiências aos favoritos.
- Remover itens da lista de favoritos.
- Criar planejamentos de viagens.
- Definir nome e destino da viagem.
- Informar período previsto.
- Associar serviços selecionados a uma viagem.
- Consultar as reservas vinculadas ao planejamento.
- Visualizar um resumo dos serviços contratados.

O planejamento de viagens servirá como um organizador pessoal, permitindo reunir hospedagens e experiências de interesse em um único local.

### Módulo 9 — Recomendações e fidelidade

Responsável por incentivar o engajamento e a utilização recorrente da plataforma.

Funcionalidades:
- Recomendar serviços com base nas categorias de interesse.
- Considerar o histórico de reservas e favoritos.
- Destacar serviços populares.
- Apresentar recomendações de destinos.
- Acumular pontos após reservas concluídas.
- Consultar saldo de pontos.
- Disponibilizar benefícios e descontos fictícios.
- Registrar utilização de benefícios.

O mecanismo de recomendação será baseado em regras e preferências cadastradas, sem necessidade de implementação de inteligência artificial.

### Módulo 10 — Administração e indicadores

Responsável pelo controle operacional da plataforma.

Funcionalidades:
- Painel administrativo.
- Gerenciamento de usuários.
- Aprovação de parceiros.
- Moderação de anúncios.
- Gerenciamento de categorias.
- Consulta de reservas.
- Consulta de transações simuladas.
- Gerenciamento de avaliações denunciadas.
- Consulta de faturamento simulado.
- Relatórios por período.
- Indicadores de utilização.

O painel poderá apresentar:
- Quantidade total de usuários.
- Quantidade de parceiros cadastrados.
- Total de hospedagens publicadas.
- Total de experiências cadastradas.
- Número de reservas realizadas.
- Reservas confirmadas e canceladas.
- Taxa de ocupação das hospedagens.
- Experiências mais contratadas.
- Faturamento simulado.
- Nota média dos estabelecimentos.

## 6. REQUISITOS FUNCIONAIS

Os requisitos funcionais descrevem os comportamentos e serviços que o sistema deverá disponibilizar.

### Gestão de usuários

**RF01:** O sistema deverá permitir o cadastro de usuários com nome, e-mail, telefone e senha.

**RF02:** O sistema deverá permitir autenticação por meio de e-mail e senha.

**RF03:** O sistema deverá permitir a recuperação e alteração de senha.

**RF04:** O sistema deverá permitir a edição dos dados cadastrais.

**RF05:** O sistema deverá controlar o acesso às funcionalidades de acordo com o perfil do usuário.

**RF06:** O sistema deverá permitir que usuários solicitem cadastro como parceiros comerciais.

### Hospedagens e experiências

**RF07:** O sistema deverá permitir que proprietários cadastrem estabelecimentos de hospedagem.

**RF08:** O sistema deverá permitir o cadastro de diferentes acomodações vinculadas a um estabelecimento.

**RF09:** O sistema deverá permitir o cadastro de experiências turísticas por prestadores de serviços.

**RF10:** O sistema deverá permitir adicionar imagens, descrições, categorias, localização e características aos anúncios.

**RF11:** O sistema deverá permitir a edição, desativação e gerenciamento dos serviços cadastrados pelos parceiros.

**RF12:** O sistema deverá permitir que administradores aprovem ou rejeitem anúncios e cadastros comerciais.

### Pesquisa e consulta

**RF13:** O sistema deverá permitir a pesquisa de serviços por destino ou localização.

**RF14:** O sistema deverá disponibilizar filtros por preço, categoria, período, avaliação e características.

**RF15:** O sistema deverá permitir consultar informações detalhadas dos anúncios.

**RF16:** O sistema deverá permitir ordenar os resultados de pesquisa.

**RF17:** O sistema deverá apresentar serviços recomendados conforme as preferências do usuário.

### Disponibilidade e reservas

**RF18:** O sistema deverá permitir o gerenciamento de disponibilidade de acomodações por calendário.

**RF19:** O sistema deverá permitir o gerenciamento de horários e capacidade das experiências.

**RF20:** O sistema deverá validar a disponibilidade antes de registrar uma contratação.

**RF21:** O sistema deverá permitir a realização de reservas de hospedagens e experiências.

**RF22:** O sistema deverá calcular automaticamente o valor total da contratação.

**RF23:** O sistema deverá permitir a consulta do status e histórico das reservas.

**RF24:** O sistema deverá permitir solicitar alterações nas reservas, conforme disponibilidade e regras aplicáveis.

**RF25:** O sistema deverá permitir cancelamentos conforme as políticas estabelecidas.

**RF26:** O sistema deverá disponibilizar aos parceiros o gerenciamento das reservas recebidas.

### Pagamentos e comprovantes

**RF27:** O sistema deverá simular o processamento de pagamentos eletrônicos.

**RF28:** O sistema deverá registrar o status de cada transação simulada.

**RF29:** O sistema deverá atualizar o estado da reserva conforme o resultado do pagamento.

**RF30:** O sistema deverá gerar comprovantes digitais contendo os dados da contratação.

**RF31:** O sistema deverá permitir a consulta do histórico financeiro.

### Avaliações e experiência do usuário

**RF32:** O sistema deverá permitir que turistas avaliem serviços contratados e concluídos.

**RF33:** O sistema deverá permitir comentários associados às avaliações.

**RF34:** O sistema deverá permitir adicionar e remover serviços dos favoritos.

**RF35:** O sistema deverá permitir criar e gerenciar planejamentos de viagens.

**RF36:** O sistema deverá permitir vincular serviços selecionados a um planejamento de viagem.

**RF37:** O sistema deverá disponibilizar uma área de notificações internas.

### Fidelidade e administração

**RF38:** O sistema deverá contabilizar pontos conforme as regras do programa de fidelidade.

**RF39:** O sistema deverá permitir consultar e resgatar benefícios disponíveis.

**RF40:** O sistema deverá disponibilizar um painel administrativo.

**RF41:** O sistema deverá permitir administrar usuários e parceiros.

**RF42:** O sistema deverá permitir moderar anúncios, avaliações e denúncias.

**RF43:** O sistema deverá apresentar indicadores de desempenho da plataforma.

**RF44:** O sistema deverá disponibilizar relatórios de reservas e movimentações financeiras simuladas.

## 7. REGRAS DE NEGÓCIO

**RN01 — Autenticação:** A realização de reservas exigirá que o usuário esteja autenticado.

**RN02 — Autorização:** Cada perfil terá acesso somente às funcionalidades autorizadas.

**RN03 — Aprovação de parceiros:** Estabelecimentos e prestadores deverão ser aprovados antes da publicação de seus anúncios.

**RN04 — Disponibilidade:** Uma reserva somente poderá ser confirmada quando houver disponibilidade para a data e capacidade solicitadas.

**RN05 — Hospedagem:** O cálculo do valor da hospedagem considerará o preço da acomodação por noite multiplicado pela quantidade de noites contratadas.

**RN06 — Experiência turística:** O valor da experiência será calculado com base no preço por participante e na quantidade de participantes.

**RN07 — Integridade:** O sistema deverá impedir que a quantidade de reservas ultrapasse a disponibilidade cadastrada.

**RN08 — Pagamento:** Uma reserva que exige pagamento antecipado somente será confirmada após a aprovação da simulação financeira.

**RN09 — Falha no pagamento:** Quando a simulação resultar em pagamento recusado, a reserva não deverá ser confirmada.

**RN10 — Cancelamento:** O cancelamento deverá respeitar a política informada no momento da contratação.

**RN11 — Alteração:** Alterações de datas, horários ou quantidade de participantes deverão passar por nova validação de disponibilidade, preço e regras do cupom aplicado. Quando a alteração reduzir o valor, a diferença será devolvida conforme a mesma política de cancelamento da RN10.

**RN12 — Preços:** Alterações de preços feitas pelos parceiros não deverão modificar retroativamente o valor de reservas já confirmadas.

**RN13 — Avaliações:** Somente reservas concluídas poderão gerar avaliações.

**RN14 — Fidelidade:** Pontos serão concedidos somente após a conclusão de contratações elegíveis. O saldo vence após 12 meses sem reserva concluída ou resgate; o nível acumulado não muda.

**RN15 — Planejamento:** Incluir um serviço nos favoritos ou em um planejamento não representa uma reserva efetiva.

**RN16 — Auditoria:** Operações administrativas relevantes deverão ser registradas no histórico do sistema.

**RN18 — Confirmação de e-mail:** A conta criada pelo cadastro só poderá entrar depois de confirmar o e-mail com um código de 6 números, válido por 15 minutos, com até 5 tentativas e reenvio limitado a um a cada 60 segundos e cinco por hora.

**RN19 — Cartões:** O número do cartão deverá passar pela verificação de Luhn e a validade não poderá estar no passado. O sistema guardará apenas bandeira, quatro últimos dígitos, validade, titular e apelido; o CVV nunca é enviado ao servidor. Um cartão salvo só pode ser usado pela conta dona.

**RN20 — Limites de cupom:** Um cupom pode ter limite total de usos e limite por pessoa. O código não pode ser alterado depois do primeiro uso.

**RN17 — Comprovantes:** O comprovante gerado representará o registro da reserva na plataforma, não uma nota fiscal ou comprovante bancário real.

## 8. REQUISITOS NÃO FUNCIONAIS

**RNF01 — Segurança:** O sistema deverá utilizar mecanismos seguros de autenticação e armazenamento de senhas.

**RNF02 — Controle de acesso:** O sistema deverá implementar controle de permissões por perfil de usuário.

**RNF03 — Integridade dos dados:** As operações de reserva e atualização de disponibilidade deverão preservar a consistência das informações.

**RNF04 — Usabilidade:** A interface deverá apresentar navegação intuitiva e organização coerente das funcionalidades.

**RNF05 — Responsividade:** A aplicação deverá adaptar-se a diferentes resoluções de tela, incluindo computadores, tablets e smartphones.

**RNF06 — Desempenho:** As operações de pesquisa, consulta e navegação deverão apresentar tempos de resposta adequados.

**RNF07 — Manutenibilidade:** O sistema deverá possuir código organizado, modularizado e documentado.

**RNF08 — Escalabilidade:** A arquitetura deverá permitir a evolução da aplicação e o aumento de usuários e serviços cadastrados.

**RNF09 — Compatibilidade:** O sistema deverá funcionar nos principais navegadores modernos.

**RNF10 — Proteção de dados:** O sistema deverá observar os princípios e requisitos aplicáveis da Lei Geral de Proteção de Dados (LGPD).

**RNF11 — Tratamento de erros:** A aplicação deverá apresentar mensagens compreensíveis para situações de erro, indisponibilidade e inconsistência de informações.

**RNF12 — Acessibilidade:** A interface deverá considerar boas práticas de contraste, identificação de campos, navegação e legibilidade.

## 9. PRINCIPAIS FLUXOS OPERACIONAIS

Para garantir que as funcionalidades estejam integradas, o sistema deverá contemplar os seguintes fluxos:

### Fluxo 1 — Cadastro e publicação de hospedagem

1. O proprietário realiza seu cadastro.
2. Solicita acesso como parceiro.
3. O administrador analisa e aprova o cadastro.
4. O proprietário registra seu estabelecimento.
5. Cadastra as acomodações disponíveis.
6. Configura preços, características e disponibilidade.
7. O administrador aprova o anúncio.
8. A hospedagem passa a aparecer nas pesquisas dos turistas.

### Fluxo 2 — Reserva de hospedagem

1. O turista acessa a plataforma.
2. Pesquisa um destino.
3. Informa as datas de entrada e saída e a quantidade de hóspedes.
4. Consulta os resultados disponíveis.
5. Seleciona uma hospedagem.
6. Escolhe a acomodação.
7. Consulta os detalhes e o valor total.
8. Confirma os dados da reserva.
9. Realiza o pagamento simulado.
10. O sistema registra a transação e confirma a reserva quando aprovada.
11. O usuário recebe uma notificação interna e pode consultar seu comprovante.

### Fluxo 3 — Contratação de experiência turística

1. O turista pesquisa experiências em determinado destino.
2. Seleciona uma atividade.
3. Consulta descrição, duração, preço e avaliações.
4. Escolhe uma data e um horário.
5. Informa a quantidade de participantes.
6. O sistema verifica a capacidade disponível.
7. O turista confirma a contratação.
8. O sistema simula o pagamento.
9. A contratação é registrada e a capacidade disponível é atualizada após a confirmação.

### Fluxo 4 — Cancelamento de reserva

1. O turista acessa seu histórico.
2. Seleciona uma reserva.
3. Consulta as condições de cancelamento.
4. Solicita o cancelamento.
5. O sistema calcula o valor elegível para reembolso, conforme a política.
6. A reserva recebe o status de cancelada.
7. O sistema registra a operação e atualiza a disponibilidade.
8. O reembolso, quando aplicável, é registrado como uma operação simulada.

### Fluxo 5 — Avaliação de serviço

1. O turista acessa o histórico de reservas concluídas.
2. Seleciona o serviço contratado.
3. Informa uma nota e escreve um comentário.
4. O sistema valida a elegibilidade.
5. A avaliação é publicada.
6. A nota média do serviço é atualizada.

## 10. ESTRUTURA CONCEITUAL DOS DADOS

O domínio do sistema deverá considerar, no mínimo, as seguintes entidades:

| Entidade | Responsabilidade |
|---|---|
| Usuário | Armazenar dados de identificação e autenticação |
| Perfil | Definir os papéis e permissões |
| Parceiro | Representar os prestadores e proprietários |
| Hospedagem | Armazenar dados dos estabelecimentos |
| Acomodação | Representar as unidades disponíveis |
| Experiência | Armazenar atividades turísticas |
| Categoria | Classificar hospedagens e experiências |
| Disponibilidade | Controlar datas, horários e capacidades |
| Reserva | Registrar as contratações |
| Pagamento | Registrar as transações simuladas |
| Comprovante | Representar os documentos de confirmação |
| Avaliação | Registrar notas e comentários |
| Favorito | Associar serviços aos usuários |
| Viagem | Representar os planejamentos pessoais |
| Item da viagem | Associar serviços e reservas aos planejamentos |
| Notificação | Registrar avisos internos |
| Pontuação | Controlar pontos e benefícios de fidelidade |
| Denúncia | Registrar ocorrências relacionadas às avaliações |

As entidades deverão possuir relacionamentos compatíveis com as regras de negócio e permitir rastrear as operações realizadas.

## 11. CRITÉRIOS GERAIS DE ACEITAÇÃO

O sistema será considerado funcionalmente adequado ao escopo acadêmico quando for possível demonstrar:

1. Cadastro, autenticação e acesso diferenciado por perfil.
2. Cadastro e aprovação de hospedagens e experiências.
3. Gerenciamento de acomodações, preços e disponibilidade.
4. Pesquisa e filtragem dos serviços cadastrados.
5. Realização de reservas com validação de disponibilidade.
6. Simulação de pagamentos e atualização dos estados das reservas.
7. Consulta, alteração e cancelamento de reservas.
8. Emissão de comprovantes digitais.
9. Publicação e consulta de avaliações.
10. Organização de favoritos e planejamentos de viagem.
11. Gerenciamento de serviços por parceiros.
12. Consulta de indicadores e gerenciamento administrativo.

## 12. ENTREGÁVEIS DO PROJETO ACADÊMICO

A documentação e o desenvolvimento deverão contemplar:

- Documento de visão e escopo do sistema.
- Levantamento e especificação de requisitos.
- Diagrama de casos de uso.
- Descrição dos principais casos de uso.
- Diagrama de classes.
- Diagramas de atividades dos fluxos principais.
- Modelo entidade-relacionamento (MER).
- Modelo lógico do banco de dados.
- Protótipos das interfaces.
- Implementação da aplicação.
- Testes funcionais dos principais processos.
- Documentação técnica do sistema.

## 13. CONSIDERAÇÕES FINAIS

A plataforma proposta deverá oferecer um ambiente integrado para gerenciamento de hospedagens e experiências turísticas, centralizando as principais etapas do planejamento e contratação de serviços.

O diferencial da solução estará na integração entre hospedagem e atividades turísticas, permitindo que o viajante não apenas encontre onde ficar, mas também organize serviços e experiências relacionados ao destino escolhido.

A divisão por perfis permitirá que turistas, parceiros e administradores utilizem ambientes específicos, enquanto os módulos de disponibilidade, reservas, pagamentos simulados e avaliações garantirão a integração dos processos centrais.

O desenvolvimento acadêmico priorizará a implementação dos fluxos essenciais, mantendo funcionalidades complementares, como fidelidade e recomendações, em uma estrutura que permita sua evolução futura.

Dessa forma, o projeto deverá demonstrar a aplicação prática dos conceitos de levantamento de requisitos, modelagem de dados, regras de negócio, arquitetura de software, desenvolvimento de interfaces, controle de acesso e testes de sistemas.
