# Fase 6 — Painéis

## Tarefas
1. Turista: visão geral, perfil com foto, reservas, detalhe, roteiros, favoritos, avaliações, pagamentos, fidelidade, notificações, configurações (senha, push, LGPD)
2. Parceiro: visão geral com indicadores, hospedagens e acomodações, experiências e sessões, calendário de disponibilidade, reservas recebidas, participantes, avaliações com resposta, relatórios, perfil comercial
3. Admin: dashboard (indicadores do Módulo 10), usuários, parceiros, anúncios, destinos, categorias, reservas, transações, avaliações denunciadas, conteúdo, relatórios, auditoria

## Critérios de aceite
- [x] Parceiro A não vê nem edita recursos do parceiro B (teste e2e)
- [x] Fluxo 1 (cadastro e publicação de hospedagem) executado de ponta a ponta
- [x] Toda ação administrativa gera `AuditLog`
- [x] Gráficos e tabelas com estados vazios ilustrados

## Evidências (09/12/2026)

- `lodging.e2e-spec.ts` "hides the resource from another partner with 404", `dashboard.e2e-spec.ts` "shows partner B zeros for partner A data", `reservations.e2e-spec.ts` "hides reservations from other tourists and other partners (404)".
- Fluxo 1: `partner.spec.ts` (rascunho, acomodação, foto, envio para análise) + `admin.spec.ts` (aprovação) e `lodging.e2e-spec.ts` (aprovação com notificação e auditoria).
- Revisão de segurança: 43 de 43 mutações administrativas com `@Audited` (`docs/quality_report.md`).
- Estados vazios ilustrados conferidos nas capturas `w2-partner-*` e do admin.
