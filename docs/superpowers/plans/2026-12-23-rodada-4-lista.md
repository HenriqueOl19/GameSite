# Rodada 4 (lista) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax.

**Goal:** Ordem do backlog, recomendações, filtro de jogos curtos e retrospectiva do ano.
**Spec:** docs/superpowers/specs/2026-12-23-rodada-4-lista-design.md

## Global Constraints
- pt-BR na interface; `scripts/conta.sql` só com `if not exists`.
- Tempo para zerar = `normally` do IGDB, em segundos; exibido com `formatHours`.
- Nada quebra sem tempo para zerar (jogo sem dado fica sem rótulo e vai para o fim em "Mais curtos primeiro").

## Review Focus
- Jogos salvos antes desta rodada (sem `position`/`finishedAt`) aparecem na ordem e na retrospectiva.
- Subir o primeiro / descer o último não faz nada; posições iguais não travam a troca.
- Sair de "Zerei" tira o jogo da retrospectiva.
- Filtro de duração junto com Game Pass (duas listas de ids) funciona.
- Lista com menos de 3 jogos não chama a rota de recomendações.

### Task 1: Datas e posição na lista (navegador e conta)
Files: `src/lib/browser/lista.ts`, `src/lib/browser/nuvem.ts`, `src/lib/conta/itens.ts`, `src/lib/conta/dados.ts`, `scripts/conta.sql`; testes em `src/lib/browser/__tests__/lista.test.ts`, `src/lib/conta/__tests__/dados.test.ts`.
Produces: `ListItem.finishedAt?`, `ListItem.position?`, `backlogOrder(items)`, `moveInBacklog(slug, dir: -1 | 1)`.

### Task 2: Tempo para zerar e filtro de duração
Files: `src/lib/catalog/catalog.ts` (`getTemposParaZerar`, `idFiltersWhere`), `src/lib/catalog/filtros.ts` (`maxHours`, `duracao`), `src/app/api/tempos/route.ts`, `src/components/SearchFiltersForm.tsx`, `src/components/StyleFilters.tsx`, `src/lib/catalog/filtrosEstilo.ts`, `src/lib/catalog/home.ts` + `src/app/page.tsx` (fileira "Curtinhos e bem avaliados"); testes.

### Task 3: Ordem do backlog na Minha lista
Files: `src/lib/browser/tempos.ts` (`useTimesToBeat(ids)`), `src/components/MyList.tsx` (seletor, ↑ ↓, "Próximo", "~12 h"); testes em `MyList.test.tsx`.

### Task 4: Recomendações
Files: `src/lib/catalog/catalog.ts` (`getRecomendados(taste, exclude)`), `src/app/api/recomendacoes/route.ts`, `src/components/Recommendations.tsx` na Minha lista; testes.

### Task 5: Retrospectiva
Files: `src/lib/browser/retrospectiva.ts` (`buildRecap(items, year, times)`), `src/app/minha-lista/retrospectiva/page.tsx`, `src/components/Recap.tsx`, link na Minha lista; testes.

### Final
- [ ] vitest, tsc, eslint, build; `npm run db:migrate`.
