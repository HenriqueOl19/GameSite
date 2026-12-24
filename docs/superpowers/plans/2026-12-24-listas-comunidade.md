# Listas da comunidade — plano

> Execução inline. Spec: docs/superpowers/specs/2026-12-24-listas-comunidade-design.md

### Task 1: banco e dados
`scripts/conta.sql` (tabelas e índices), `src/lib/listas/dados.ts`: `createList`, `updateList`, `deleteList`, `getList(db, id, viewer)`, `browseLists(db, {tab, page})`, `listsWithGame(db, slug)`, `listsOfUser(db, userId, viewer)`, `likedLists`, `setLike`, `reportList`, `listHiddenLists`, `restoreList`, `adminDeleteList`, `countUserLists`. Testes com PGlite.

### Task 2: validação e rotas
`src/lib/listas/validar.ts` (`parseListInput`, slug do título), moderação com título+descrição+comentários. Rotas `/api/listas` (GET por jogo/autor/minhas; POST criar), `/api/listas/[id]` (GET para editar, PUT, DELETE), `/curtir`, `/denunciar`; admin. `revalidatePath`. Testes.

### Task 3: páginas públicas
`/listas` e `/listas/[id]` no servidor, botões no cliente, OG image, sitemap, menu. Testes.

### Task 4: editor
`/listas/nova`, `/listas/[id]/editar` com busca (`/api/busca`), setas, comentários, numerada, visibilidade. Testes.

### Task 5: jogo, perfil e admin
"Aparece nas listas", seção no perfil, aba no /admin. Testes.

### Final
vitest, tsc, eslint, build; migração; conferir na tela.
