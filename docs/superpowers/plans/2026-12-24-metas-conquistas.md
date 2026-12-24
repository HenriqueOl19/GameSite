# Metas e conquistas — plano

> Execução inline. Spec: docs/superpowers/specs/2026-12-24-metas-conquistas-design.md

### Task 1: motor
`src/lib/conquistas/motor.ts`: `finishedTime`, `streak(items, now)`, `goalProgress(items, year, target, now)`, `CHALLENGES` + `challengeFor(year, month)` + `challengeDone(ch, items, times, year, month)`, `challengesDone(items, times, now)`, `gameBadges(items, {times, now, goals, maxListLikes})`. Testes.

### Task 2: meta guardada
`src/lib/browser/metas.ts` (store + `useGoals`, `setGoal`, sync com a conta), `user_goals` e `show_goal`, rota `/api/conta/metas`. Testes.

### Task 3: página
`/minha-lista/conquistas`, `Conquistas.tsx` (meta, sequência, desafio, selos), botão na Minha lista. Testes.

### Task 4: aviso de selo novo
`BadgeToast` no layout, `gamesite:selos-vistos`. Testes.

### Task 5: perfil
Selos de jogo no perfil (lista à mostra), meta se `show_goal`. Testes.

### Final
vitest, tsc, eslint, build; migração; conferir na tela.
