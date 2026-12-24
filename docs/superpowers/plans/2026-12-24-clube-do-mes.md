# Clube do jogo do mês — plano

> Execução inline. Spec: docs/superpowers/specs/2026-12-24-clube-do-mes-design.md

1. `src/lib/clube/datas.ts` (mês/dia/semana em Brasília, limites do mês) e `escolha.ts` (candidatos determinísticos por mês, estilos variados). Testes.
2. SQL + `src/lib/clube/dados.ts`: `ensureClub`, `getClubPage`, `joinClub`, `getMyClub`, `castVote`, `voteResults`, `clubHistory`, `replaceCandidate`; tópicos semanais no fórum (etiqueta `clube`, autor "Clube SavePoint"); avisos `clube`. Testes PGlite.
3. Rotas `/api/clube/eu`, `/api/clube/entrar`, `/api/clube/voto`, `/api/clube/historico`, `/api/admin/clube`. Testes.
4. Página `/clube` (connection()), `ClubActions` (entrar/votar/%), menu, sitemap, aba no /admin. Testes.
5. Selos "Membro do clube" e "Clube fiel" no motor, conquistas e perfil. Testes.
Final: vitest, tsc, eslint, build; migração com aprovação.
