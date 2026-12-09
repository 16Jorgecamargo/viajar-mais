# Fase 2 — Design system e frontend base

## Tarefas
1. Next.js 16 em `frontend/` com TypeScript estrito, Tailwind 4, ESLint
2. Mover a landing para `frontend/public/landing/` e servir `/` por rewrite; conferir por screenshot que nada mudou
3. Tokens: paleta oficial (verde-mata `#0a3a2c`, verde-musgo `#4f7a1f`, laranja `#e8741e`, terracota `#c9470c`, creme `#fbe6c8`, azul-petróleo `#0f5a66`), tipografia Source Serif 4 + Fira Sans Condensed, escala de espaçamento, raios, sombras de papel, texturas
4. Biblioteca `components/ui` sobre shadcn/ui, restilizada: Button, Input, Select, Checkbox, DatePicker de intervalo, Dialog, Sheet, Tabs, Badge, Toast, Skeleton, Pagination, Table, Stepper, Rating, EmptyState, ErrorState, Forbidden
5. Componentes `components/art`: PaperSurface, PaperWave, IllustratedHeader, SceneLayer (parallax leve), GralhaLoader, Stamp, Postmark
6. Layouts: PublicShell (header e footer no estilo da landing), AccountShell, PartnerShell, AdminShell, com navegação responsiva
7. Motion: transição entre páginas, entrada de seções, hover de cartões, abertura de modais e menus, respeitando `prefers-reduced-motion`
8. Página `/_styleguide` só em desenvolvimento para revisar os componentes

## Critérios de aceite
- [x] `npm run build -w frontend` sem erros de tipo
- [x] Landing em `/` idêntica à anterior (screenshot comparado)
- [x] Styleguide mostra todos os componentes nos estados padrão, hover, foco, desabilitado, carregando e erro
- [x] Contraste AA verificado nos pares de cor do texto
- [x] Layouts funcionam em 375, 768 e 1440 px

## Evidências (09/12/2026)

- `npm run build -w frontend`: compilado, TypeScript sem erros, 66 rotas geradas; `npm run lint -w frontend` sem avisos.
- Landing: capturas antes/depois em 1440 e 375 px (`.playwright-mcp/w2-landing-before-*` e `w2-landing-after-*`); herói, gralha, ondas, som e mapa sem regressão. As seções novas (promoção, depoimentos, blog, newsletter, rodapé) são acréscimos pedidos no prompt.
- Styleguide em `/styleguide` com seções de componentes, arte e estados.
- Contraste: pares de texto da paleta com razão mínima 4,78:1 (`docs/quality_report.md`).
- Estouro horizontal: nenhum em 26 rotas a 375 px (QA) e em 11 rotas públicas a 768 px (scrollWidth ≤ innerWidth); 1440 px nas capturas de cada área.
