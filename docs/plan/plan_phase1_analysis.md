# Fase 1 — Análise e arquitetura

## Entregas
- Diagnóstico do ambiente: `docs/architecture/01_environment_diagnosis.md`
- Arquitetura, diagrama de módulos e estrutura de diretórios: `02_architecture.md`
- Stack e justificativa: `03_stack.md`
- Modelagem do banco e ERD: `04_data_model.md`
- Mapa de navegação: `05_navigation_map.md`
- Riscos e ambiguidades: `06_risks_and_decisions.md`
- Skills da equipe: `.claude/skills/viajar-*`
- Monorepo inicializado (workspaces, `packages/contracts`, esqueleto do backend e do frontend)

## Critérios de aceite
- [x] Todos os documentos acima existem e citam os requisitos (RF/RN/RNF) que atendem
- [x] `npm install` na raiz conclui sem erro
- [x] `npm run build -w @viajar/contracts` gera `dist/`
- [x] Git inicializado com `.gitignore` cobrindo `node_modules`, `.env`, `data/`, `uploads/`, `.playwright-mcp/`
