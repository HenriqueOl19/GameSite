# Avaliações da Steam — Plano

> Execução: direto (inline). **Spec:** `docs/superpowers/specs/2026-12-21-avaliacoes-steam-design.md`

## Review Focus
1. URL da Steam sem appid ou de outro domínio → sem seção.
2. Resposta da Steam com campos faltando/HTML/BBCode → nada quebra, sem tags na tela.
3. Steam fora do ar ou lenta → página de notas aparece normalmente.
4. 0 avaliações em pt-BR → sem seção.

### Task 1: Seção de avaliações da Steam
**Arquivos:** criar `src/lib/steam/reviews.ts` (`steamAppId`, `mapSteamReviews`, `getSteamReviews`), `src/components/SteamReviews.tsx` (async + `SteamReviewsList`); modificar `src/app/jogo/[slug]/notas/page.tsx`. Testes: `src/lib/steam/__tests__/reviews.test.ts`, `src/components/__tests__/SteamReviewsList.test.tsx`, `src/app/jogo/__tests__/notas.test.tsx`.
- [ ] Testes que falham → rodar (FALHA) → implementar → `npx vitest run`, `tsc`, `eslint` (PASSA) → commit `"feat(notas): avaliações de jogadores da Steam"`.
