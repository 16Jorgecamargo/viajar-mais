# 5. Mapa de navegação

Rotas em português (o que o usuário vê). Os nomes de arquivos e componentes ficam em inglês.

```mermaid
flowchart TB
  Home["/ · Landing"] --> Explore["/explorar"]
  Home --> Destinations["/destinos"]
  Destinations --> DestinationDetail["/destinos/[slug]"]
  Explore --> Stays["/hospedagens"]
  Explore --> Experiences["/experiencias"]
  Stays --> StayDetail["/hospedagens/[slug]"]
  Experiences --> ExperienceDetail["/experiencias/[slug]"]
  DestinationDetail --> StayDetail
  DestinationDetail --> ExperienceDetail
  StayDetail --> Checkout["/reservar/[reservationId]"]
  ExperienceDetail --> Checkout
  Checkout --> Receipt["/conta/reservas/[code]"]
  Home --> PublicTrips["/roteiros"]
  PublicTrips --> PublicTrip["/roteiros/[slug]"]
  Home --> Blog["/blog"] --> Article["/blog/[slug]"]
  Home --> Partners["/seja-parceiro"]
  Home --> Login["/entrar"]
  Login --> Signup["/cadastro"]
  Login --> Forgot["/recuperar-senha"] --> Reset["/redefinir-senha?token="]

  Login -->|turista| Account["/conta"]
  Login -->|parceiro aprovado| PartnerArea["/parceiro"]
  Login -->|admin| AdminArea["/admin"]
```

## Área pública

| Rota | Tela | Dados |
|---|---|---|
| `/` | Landing preservada + barra promocional, depoimentos, blog e newsletter | `/public/landing` |
| `/explorar` | Busca unificada com abas Hospedagens e Experiências, filtros e mapa de regiões | `/search` |
| `/destinos` | Mapa ilustrado do Paraná + lista por região | `/destinations` |
| `/destinos/[slug]` | Destino: galeria, informações, pontos de interesse, hospedagens e experiências relacionadas | `/destinations/:slug` |
| `/hospedagens` | Busca de hospedagens (destino, período, hóspedes, tipo, preço, avaliação, comodidades) | `/accommodations` |
| `/hospedagens/[slug]` | Detalhe: galeria, acomodações com preço do período, regras, política, avaliações, reservar | `/accommodations/:slug` |
| `/experiencias` | Busca de experiências (destino, data, categoria, preço, avaliação) | `/experiences` |
| `/experiencias/[slug]` | Detalhe: sessões em calendário, vagas, preço por pessoa, avaliações | `/experiences/:slug` |
| `/roteiros`, `/roteiros/[slug]` | Roteiros públicos de outros viajantes | `/itineraries/public` |
| `/blog`, `/blog/[slug]` | Conteúdo editorial | `/articles` |
| `/seja-parceiro` | Explicação e formulário de solicitação (exige login) | `/partners/apply` |
| `/entrar`, `/cadastro`, `/recuperar-senha`, `/redefinir-senha` | Autenticação | `/auth/*` |
| `/reservar/[id]` | Resumo, cupom, pagamento simulado | `/reservations/:id`, `/payments` |

## Área do turista (`/conta`, papel `tourist`)

| Rota | Tela |
|---|---|
| `/conta` | Visão geral: próxima viagem, pontos, notificações recentes, recomendações |
| `/conta/perfil` | Dados pessoais, foto, interesses |
| `/conta/reservas` | Lista com filtro por status |
| `/conta/reservas/[code]` | Detalhe, comprovante imprimível, alterar, cancelar, avaliar |
| `/conta/roteiros`, `/conta/roteiros/[id]` | Planejamentos com dias, itens reordenáveis e resumo |
| `/conta/favoritos` | Hospedagens e experiências salvas |
| `/conta/avaliacoes` | Avaliações feitas e pendentes |
| `/conta/pagamentos` | Histórico de transações simuladas |
| `/conta/fidelidade` | Saldo, extrato, benefícios e resgate |
| `/conta/notificacoes` | Central de notificações |
| `/conta/configuracoes` | Senha, push, newsletter, excluir conta (LGPD) |

## Área do parceiro (`/parceiro`, papéis `lodging_owner` ou `experience_provider`)

| Rota | Tela |
|---|---|
| `/parceiro` | Visão geral: ocupação, reservas, faturamento simulado, avaliações recentes |
| `/parceiro/hospedagens`, `/novo`, `/[id]` | Estabelecimentos (rascunho → enviar para análise) |
| `/parceiro/hospedagens/[id]/acomodacoes` | Tipos de acomodação |
| `/parceiro/experiencias`, `/novo`, `/[id]` | Experiências |
| `/parceiro/experiencias/[id]/sessoes` | Sessões e participantes |
| `/parceiro/disponibilidade` | Calendário de preço e bloqueio por acomodação |
| `/parceiro/reservas` | Reservas recebidas, concluir, participantes |
| `/parceiro/avaliacoes` | Avaliações recebidas e resposta |
| `/parceiro/relatorios` | Relatórios por período |
| `/parceiro/perfil` | Perfil comercial |

## Área administrativa (`/admin`, papel `admin`)

| Rota | Tela |
|---|---|
| `/admin` | Dashboard com os indicadores do Módulo 10 |
| `/admin/usuarios` | Usuários, papéis, suspensão |
| `/admin/parceiros` | Solicitações de parceria: aprovar ou rejeitar |
| `/admin/anuncios` | Moderação de hospedagens e experiências |
| `/admin/destinos`, `/admin/categorias` | Cadastros de referência |
| `/admin/reservas`, `/admin/transacoes` | Consulta operacional |
| `/admin/avaliacoes` | Denúncias e moderação |
| `/admin/conteudo` | Artigos, promoções e cupons |
| `/admin/relatorios` | Relatórios por período |
| `/admin/auditoria` | Registro de atividades |

## Linguagem visual por área

- **Pública:** a mais ilustrada. Cenas de papel recortado no topo das páginas, ondas entre seções, cartões com relevo.
- **Turista:** acolhedora. Cabeçalho com uma cena pequena (araucárias e gralha), conteúdo em superfícies creme lisas.
- **Parceiro:** de trabalho. Faixa ilustrada fina no topo, tabelas e calendários limpos em superfícies claras, acentos em verde-musgo.
- **Admin:** a mais sóbria. Verde-mata com detalhes de papel só nos cabeçalhos e estados vazios.

Os estados vazios, de erro, de carregamento e de acesso negado usam ilustrações próprias (gralha, capivara, trem) em todas as áreas.
