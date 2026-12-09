# Diagrama de casos de uso

Casos de uso do Viajar+ por ator. O Mermaid não tem notação UML nativa de casos de uso, então cada diagrama usa nós retangulares para os atores e elipses para os casos de uso. Os códigos RF referem-se a [requirements.md](../requirements.md). Os 5 casos de uso principais (UC-01 a UC-05) são detalhados em [use_case_descriptions.md](use_case_descriptions.md).

## Atores

| Ator | Descrição |
|---|---|
| Visitante | Pessoa sem sessão. Navega pela parte pública |
| Turista | Usuário autenticado com o papel `tourist` (todo usuário o possui) |
| Proprietário de hospedagem | Parceiro aprovado com o papel `lodging_owner` |
| Prestador de experiências | Parceiro aprovado com o papel `experience_provider` |
| Administrador | Usuário com o papel `admin` |
| Sistema e agendador | Jobs de expiração e conclusão, envio de e-mail e push |

O proprietário e o prestador herdam tudo o que o turista faz, e o administrador também.

## Visão geral

```mermaid
flowchart LR
  V[Visitante]
  T[Turista]
  P[Proprietário]
  E[Prestador]
  A[Administrador]
  S[Sistema e agendador]

  subgraph Plataforma[Viajar+]
    direction TB
    UC01([Cadastrar-se e autenticar])
    UC02([Pesquisar e consultar anúncios])
    UC03([Reservar e pagar])
    UC04([Cancelar ou alterar reserva])
    UC05([Avaliar serviço])
    UC06([Publicar anúncio])
    UC07([Gerenciar reservas recebidas])
    UC08([Moderar plataforma])
    UC09([Expirar e concluir reservas])
  end

  V --> UC01
  V --> UC02
  T --> UC03
  T --> UC04
  T --> UC05
  P --> UC06
  E --> UC06
  P --> UC07
  E --> UC07
  A --> UC08
  S --> UC09
```

## Visitante

```mermaid
flowchart LR
  V[Visitante]
  V --> a1([Ver landing, destinos, roteiros e blog])
  V --> a2([Pesquisar hospedagens e experiências])
  V --> a3([Filtrar e ordenar resultados])
  V --> a4([Ver detalhes, fotos, preços e avaliações])
  V --> a5([Consultar calendário de disponibilidade])
  V --> a6([Ver recomendações populares])
  V --> a7([Assinar a newsletter])
  V --> a8([Cadastrar-se])
  V --> a9([Entrar])
  V --> a10([Recuperar senha])
  V --> a11([Ver roteiros públicos])
```

## Turista

```mermaid
flowchart LR
  T[Turista]
  T --> t1([Editar perfil e interesses])
  T --> t2([Alterar senha])
  T --> t3([Exportar dados e excluir conta - LGPD])
  T --> t4([Favoritar e desfavoritar])
  T --> t5([Planejar roteiro de viagem])
  T --> t6([Cotar reserva])
  T --> t7([Criar reserva])
  T --> t8([Pagar com simulação])
  T --> t9([Consultar comprovante])
  T --> t10([Consultar histórico e status])
  T --> t11([Alterar reserva])
  T --> t12([Cancelar reserva e ver reembolso])
  T --> t13([Avaliar reserva concluída])
  T --> t14([Denunciar avaliação])
  T --> t15([Consultar pontos e resgatar benefício])
  T --> t16([Ler notificações e ativar push])
  T --> t17([Ver recomendações personalizadas])
  T --> t18([Solicitar cadastro de parceiro])
  t7 -.->|inclui| t6
  t8 -.->|inclui| t7
  t11 -.->|inclui| t6
```

## Proprietário de hospedagem

```mermaid
flowchart LR
  P[Proprietário]
  P --> p1([Gerenciar perfil de parceiro])
  P --> p2([Criar e editar hospedagem])
  P --> p3([Cadastrar acomodações e quantidade])
  P --> p4([Enviar e ordenar fotos])
  P --> p5([Definir comodidades, preços e política de cancelamento])
  P --> p6([Gerenciar calendário: preço e bloqueio por período])
  P --> p7([Enviar anúncio para análise])
  P --> p8([Consultar reservas recebidas])
  P --> p9([Concluir ou cancelar reserva])
  P --> p10([Ver e responder avaliações])
  P --> p11([Ver painel e relatórios de ocupação e faturamento])
  p7 -.->|exige| p3
```

## Prestador de experiências

```mermaid
flowchart LR
  E[Prestador]
  E --> e1([Criar e editar experiência])
  E --> e2([Enviar fotos])
  E --> e3([Definir duração, preço por pessoa e capacidade])
  E --> e4([Criar sessões em lote com data e horário])
  E --> e5([Ajustar ou cancelar sessão])
  E --> e6([Enviar experiência para análise])
  E --> e7([Consultar reservas e lista de participantes])
  E --> e8([Concluir ou cancelar reserva])
  E --> e9([Ver e responder avaliações])
  E --> e10([Ver painel e relatórios de contratação])
```

## Administrador

```mermaid
flowchart LR
  A[Administrador]
  A --> m1([Aprovar ou rejeitar parceiros])
  A --> m2([Aprovar, rejeitar, suspender e reativar anúncios])
  A --> m3([Gerenciar usuários: status e papéis])
  A --> m4([Gerenciar categorias, comodidades, regiões e destinos])
  A --> m5([Moderar avaliações e resolver denúncias])
  A --> m6([Consultar reservas e transações simuladas])
  A --> m7([Ver painel de indicadores])
  A --> m8([Emitir relatórios por período e exportar CSV])
  A --> m9([Gerenciar benefícios e cupons])
  A --> m10([Gerenciar artigos e promoções])
  A --> m11([Consultar trilha de auditoria])
```

## Sistema e agendador

```mermaid
flowchart LR
  S[Sistema e agendador]
  S --> s1([Expirar reservas sem pagamento a cada minuto])
  S --> s2([Concluir reservas cujo período terminou a cada hora])
  S --> s3([Conceder pontos de fidelidade ao concluir])
  S --> s4([Gerar notificação interna])
  S --> s5([Enviar e-mail pelo Mailpit])
  S --> s6([Publicar push no ntfy])
  S --> s7([Gravar auditoria de operações administrativas])
  s1 -.->|dispara| s4
  s2 -.->|dispara| s3
  s4 -.->|dispara| s5
  s4 -.->|dispara| s6
```
