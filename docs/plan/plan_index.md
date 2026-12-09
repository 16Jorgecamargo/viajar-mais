# Plano de implementação — índice

Cada fase termina com a aplicação executável e com os critérios de aceite verificados por comando ou screenshot. Nenhuma fase é marcada como concluída sem evidência.

| Ordem | Arquivo | Responsável principal | Status |
|---|---|---|---|
| 1 | [plan_phase1_analysis.md](plan_phase1_analysis.md) | Arquiteto | concluída |
| 2 | [plan_phase2_design_system.md](plan_phase2_design_system.md) | UI/UX + Frontend | concluída |
| 3 | [plan_phase3_backend.md](plan_phase3_backend.md) | Backend + Banco | concluída |
| 4 | [plan_phase4_integration.md](plan_phase4_integration.md) | Frontend | concluída |
| 5 | [plan_phase5_reservations.md](plan_phase5_reservations.md) | Backend + Frontend | concluída |
| 6 | [plan_phase6_dashboards.md](plan_phase6_dashboards.md) | Frontend + UI/UX | concluída |
| 7 | [plan_phase7_quality.md](plan_phase7_quality.md) | QA + Segurança | concluída (Lighthouse não medido) |
| 8 | [plan_phase8_delivery.md](plan_phase8_delivery.md) | DevOps | concluída (falta teste do README por outra pessoa) |

Fases 2 e 3 rodam em paralelo depois que `packages/contracts` e as entidades estiverem definidas. As fases 4 a 6 avançam por domínio: cada domínio só entra no front depois de existir na API.

Os papéis da equipe estão em `.claude/skills/viajar-*/SKILL.md`.
