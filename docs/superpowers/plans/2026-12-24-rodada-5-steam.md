# Rodada 5 (Steam) — plano

> Execução inline, como nas rodadas anteriores. Spec: docs/superpowers/specs/2026-12-24-rodada-5-steam-design.md

**Global:** chave `STEAM_API_KEY` nunca no código, nunca impressa. Textos em pt-BR.

### Task 1: dados — `steamMinutes`
`ListItem.steamMinutes?` (inteiro ≥ 0) em `src/lib/browser/lista.ts` (parse), nuvem, `ContaItem`/`parseContaItem`, `getDados`/`saveItemDb`/`mergeDados` (coluna `steam_minutes`; no merge, `steam_minutes = coalesce(excluded.steam_minutes, list_items.steam_minutes)`), `scripts/conta.sql`. `saveToList` preserva `steamMinutes`. Nova `importToList(entries: {game, status, minutes}[])`: novos entram com a seção; existentes só atualizam as horas; `cloud.saveMany(items)` → POST `/api/conta/sincronizar`. Testes.

### Task 2: Steam no servidor
`src/lib/steam/biblioteca.ts`: `parseSteamProfile(input) → {steamid}|{vanity}|null`, `resolveSteamId`, `getOwnedGames` (erros tipados: `private`, `notFound`). `getJogosPorSteamIds(appIds)` em `catalog.ts` (external_games em lotes de 500, depois games). Rota `src/app/api/steam/biblioteca/route.ts`. Testes com fetch/IGDB simulados.

### Task 3: janela "Importar da Steam"
`src/components/SteamImport.tsx`, grupos e seções sugeridas (`suggestStatus(minutes, recent)`), botão na Minha lista (com e sem jogos), "42 h na Steam" nos itens. Testes.

### Task 4: retrospectiva com horas reais
`buildRecap`: jogo com `steamMinutes > 0` soma as horas reais; os outros, o tempo médio. `steamCount` para o texto. Testes.

### Final
vitest, tsc, eslint, build; `npm run db:migrate`; conferir na tela.
