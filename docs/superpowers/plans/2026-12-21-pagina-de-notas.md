# Página de notas — Plano

> Execução: direto (inline). **Spec:** `docs/superpowers/specs/2026-12-21-pagina-de-notas-design.md`

## Restrições globais
- Sem dependências novas; pt-BR; links externos `https:`, `target="_blank"`, `rel="noopener noreferrer"`, nome terminando em "(abre em nova aba)".
- Cores de nota = `ratingTone` (≥ 75, 50–74, < 50).

## Review Focus
1. Jogo sem nenhuma nota → página não quebra, mostra a mensagem.
2. Só uma das notas → sem frase de comparação, o outro medidor diz "Ainda sem nota".
3. Mesmo jogo na franquia e no estúdio → aparece uma vez no gráfico.
4. Jogo sem Steam → link de jogadores vai ao Metacritic.
5. Nome com acentos/espaços → URLs de busca codificadas.

---

### Task 1: Página de notas

**Arquivos:** criar `src/lib/catalog/notas.ts`, `src/components/ScoreGauge.tsx`, `src/components/RatingComparison.tsx`, `src/app/jogo/[slug]/notas/page.tsx`; modificar `src/components/RatingPills.tsx`, `src/app/jogo/[slug]/page.tsx`. Testes: `src/lib/catalog/__tests__/notas.test.ts`, `src/components/__tests__/RatingComparison.test.tsx`, `src/app/jogo/__tests__/notas.test.tsx`, `src/components/__tests__/RatingPills.test.tsx`.

**Interfaces:** `ratingVerdict(score: number): string`; `ratingGap(r: Ratings): string | null`; `comparisonRows(game: GameDetail): ComparisonRow[]` com `ComparisonRow = { id; slug; name; rating: number; current: boolean }`; `reviewLinks(game: GameDetail): { label: string; url: string }[]`; `<RatingPills ratings href? />`.

- [ ] Passo 1: testes que falham (vereditos nos limites 90/75/50; diferença ≤ 5 / crítica / jogadores; gráfico dedup + ordem + limite 10 + atual marcado; links Steam/Metacritic/OpenCritic com nome codificado; página: h1, medidores, 404, sem notas; pílulas viram link).
- [ ] Passo 2: rodar — FALHA.
- [ ] Passo 3: implementar.
- [ ] Passo 4: `npx vitest run`, `npx tsc --noEmit`, `npx eslint src` — PASSA.
- [ ] Passo 5: commit `"feat(jogo): página de notas"`.
