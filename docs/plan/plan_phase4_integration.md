# Fase 4 — Integração

## Tarefas
1. `lib/http.ts` (Axios com `baseURL: /api/v1`, renovação automática do access token em 401, normalização de erro)
2. TanStack Query por domínio em `features/<domínio>`
3. Sessão no Zustand, `middleware.ts` protegendo `/conta`, `/parceiro`, `/admin`
4. Telas públicas: explorar, destinos, detalhe do destino, hospedagens, detalhe, experiências, detalhe, roteiros públicos, blog, seja parceiro
5. Autenticação: entrar, cadastro, recuperar e redefinir senha
6. Landing passa a ler `/api/v1/public/landing`; ações levam para as rotas reais; newsletter persiste
7. Estados de carregamento, erro, vazio, sem resultados e acesso negado em cada tela

## Critérios de aceite
- [x] Nenhum array estático de negócio no front (`grep` sem resultados em `features`, `app` e `public/landing/scripts`)
- [x] Todos os links internos respondem 200 (varredura automatizada)
- [x] Formulários validam com os schemas do `contracts` e mostram erros por campo
- [x] SEO: `metadata`, Open Graph e `sitemap.xml` nas páginas públicas

## Evidências (09/12/2026)

- `grep` por arrays de destinos, hospedagens, experiências, avaliações, anúncios, parceiros, reservas e artigos em `frontend/src`: sem resultados. Na landing, `catalogData.js` e `journeyData.js` foram removidos e `Viajar.stays` etc. começam vazios e são preenchidos por `GET /api/v1/public/landing`.
- `frontend/e2e/links.spec.ts`: 134 links internos (85 públicos, 21 da conta, 14 do parceiro, 14 do admin), nenhum 404/5xx.
- 30 arquivos com `zodResolver` usando schemas de `@viajar/contracts`; mensagens por campo em pt-BR.
- `generateMetadata` com Open Graph nas páginas de detalhe, `metadataBase` no layout raiz, `sitemap.xml` (61 URLs) e `robots.txt`.
