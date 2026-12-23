# Histórico de preços — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax.

**Goal:** guardar 1 preço por loja por dia e mostrar histórico, menor preço e preço normal.
**Spec:** docs/superpowers/specs/2026-12-23-historico-precos-design.md

## Global Constraints
- Dia = data em America/Sao_Paulo (`YYYY-MM-DD`). Janela = 90 dias. Mínimo de dados para gráfico/selos = 7 dias distintos.
- Textos: "Histórico de preços", "Menor preço em 90 dias", "Preço normal", "Menor preço dos últimos 90 dias", "Começamos a acompanhar este jogo em dd/mm."
- Cron: 401 sem/errado `Authorization: Bearer $CRON_SECRET`; 503 sem CRON_SECRET ou sem banco.

## Review Focus
1. Duas gravações no mesmo dia → uma linha (a última vence).
2. Loja que some (sem preço hoje) não apaga o histórico nem conta como mínimo.
3. Jogo grátis (final 0) não vira "menor preço" de um jogo pago — ignorar `free` no histórico.
4. Cron que estoura o tempo → retoma pelos mais antigos no dia seguinte, sem repetir os já coletados hoje.
5. Sem DATABASE_URL → rotas respondem vazio, página não quebra.

### Task 1: Dados — `scripts/conta.sql`, `src/lib/precos/historico.ts` (+ testes PGlite)
`saoPauloDay(d: Date): string`; `watchGame(db, {slug, name, storeIds})`; `recordPrices(db, slug, prices, day)`;
`getHistory(db, slug, today, days=90): { since: string | null; points: HistoryPoint[] }`;
`summarize(points, today): HistorySummary | null` (puro: `{ days, lowest: {final, store, day}, usual, lowestNow }`);
`staleWatches(db, today, limit)`, `markChecked(db, slug, today)`, `touchListed(db)`, `pruneWatches(db, now)`, `unwatchedListSlugs(db, limit)`;
`lowestNowFor(db, slugs, today): string[]`.
### Task 2: Coleta e rotas — `src/lib/precos/coleta.ts` (`collectDaily(db, deps, deadline)` com deps injetáveis), `src/app/api/cron/precos/route.ts`, `vercel.json`, gravação em `/api/precos` com `after`, `src/app/api/precos/historico/route.ts`, `src/app/api/precos/minimos/route.ts` (+ testes).
### Task 3: Interface — `src/components/PriceHistory.tsx` (gráfico SVG, tooltip, tabela acessível), página do jogo, etiqueta na lista de desejos (+ testes). Ler a skill dataviz antes.
### Fechamento — db:migrate, vitest, tsc, eslint, build, olhar no localhost.
