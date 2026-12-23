# Rodada 2 — Comunidade Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Votos "Útil", "resposta que resolveu" e perfil público `/u/<handle>`.

**Architecture:** Três tabelas/colunas novas em `scripts/conta.sql`; funções de dados testadas com PGlite; rotas finas com `withUser`/`optionalUser`; UI client-side como no fórum.

**Tech Stack:** Next.js 16.5, React 19, pg/PGlite, Vitest + Testing Library.

**Spec:** docs/superpowers/specs/2026-12-23-rodada-2-comunidade-design.md

## Global Constraints
- Nome público sempre por `shortName`; nunca e-mail.
- Coluna de criação da conta no Neon: `"user"."createdAt"` (timestamp). Testes PGlite criam `"user"(id, name, image, "createdAt" timestamptz default now())`.
- Handle: `${slugify(shortName(name)) || "jogador"}-${userId.slice(0, 8).toLowerCase()}`; busca por `lower(left(id, 8)) = code`.
- Mensagens: "Útil", "Resolveu", "Resolvido", "Desmarcar", "Meu perfil", "Mostrar minha lista no perfil público", "Ainda não participou da comunidade.", "Perfil não encontrado".

## Review Focus
1. Votar duas vezes rápido (duplo clique) → um voto só (PK impede duplicata; toggle idempotente por estado desejado).
2. Resposta marcada que depois é escondida por denúncias → tópico deixa de aparecer "Resolvido".
3. Perfil de quem desligou a lista → nenhum jogo nem contagem no JSON da API (não só escondido na UI).
4. Código de handle com maiúsculas/caracteres estranhos na URL → 404 limpo, sem 500.
5. Excluir a conta → votos da pessoa somem (cascade) e o perfil dá 404.

---

### Task 1: Dados (SQL + bibliotecas)
**Files:** Modify `scripts/conta.sql`, `scripts/db-migrate.mjs` (mensagem), `src/lib/avaliacoes/dados.ts`, `src/lib/forum/dados.ts`. Create `src/lib/comunidade/handle.ts`, `src/lib/comunidade/util.ts`, `src/lib/comunidade/perfil.ts`. Tests: `src/lib/comunidade/__tests__/{handle,util,perfil}.test.ts`, additions to avaliacoes/forum dados tests.

**Interfaces (produces):**
- SQL: `helpful_votes(kind text check in ('review','reply'), target_id bigint, user_id text references "user" on delete cascade, created_at, primary key(kind,target_id,user_id))` + index `(kind, target_id)`; `alter table forum_topics add column if not exists solution_reply_id bigint references forum_replies(id) on delete set null`; `profile_settings(user_id text primary key references "user" on delete cascade, show_list boolean not null default false)`.
- `profileHandle(name: string | null, userId: string): string`, `handleCode(handle: string): string | null` (último segmento, `/^[a-z0-9]{1,8}$/`, senão null).
- `setHelpful(db, userId, kind: "review"|"reply", id: number, on: boolean): Promise<{ count: number; voted: boolean } | "own" | "missing">`.
- `Review` ganha `helpful: number; votedByMe: boolean; authorHandle: string`. `listReviews(db, slug, viewerId, offset = 0)` ordena `helpful desc, id desc`; `next` = offset seguinte ou null.
- `Reply` ganha `helpful`, `votedByMe`, `authorHandle`, `solution: boolean`. `TopicSummary` ganha `solved: boolean`, `authorHandle: string | null`. `Topic` ganha `solutionId: number | null`.
- `setSolution(db, userId, topicId, replyId: number | null): Promise<"ok" | "forbidden" | "missing">`.
- `getProfile(db, code: string): Promise<Profile | null>`; `Profile = { handle, name, image, memberSince: number, reviews: ProfileReview[], topics: ProfileTopic[], list: { counts: Record<"zerei"|"jogando"|"desejo"|"quero", number>; finished: { slug; name; coverUrl }[] } | null }`.
- `getShowList(db, userId): Promise<boolean>`, `setShowList(db, userId, on: boolean): Promise<void>`.

- [ ] Testes (falham primeiro): voto/desfazer/duplicado/próprio/escondido; ordem por úteis; solução (autor, outro usuário = forbidden, resposta de outro tópico = missing, escondida → `solved=false`, desmarcar); perfil (inexistente = null, lista null quando desligada, contagens e zerados quando ligada, só itens visíveis, tópico apagado fora); handle.
- [ ] Implementar; testes passam. Commit `feat(comunidade): dados de votos, solução e perfil`.

### Task 2: Rotas
**Files:** Create `src/app/api/util/route.ts` (POST `{tipo, id, on}` → `{count, voted}`; 403 própria, 404), `src/app/api/forum/solucao/route.ts` (POST `{topico, resposta|null}` → 204; 403/404), `src/app/api/perfil/route.ts` (GET `?u=handle` → Profile ou 404), `src/app/api/perfil/config/route.ts` (GET/PUT `{showList}`, `withUser`). Modify `src/app/api/avaliacoes/route.ts` (`?desde=`), `src/app/api/forum/topico/route.ts` (GET inclui `solution: Reply | null`), `src/app/api/conta/route.ts` (`user.handle`). Tests: `src/app/api/comunidade/__tests__/rotas.test.ts` + ajustes nos existentes.
- [ ] Testes (falham primeiro), implementar, passar. Commit `feat(comunidade): rotas de útil, solução e perfil`.

### Task 3: Interface
**Files:** Create `src/components/HelpfulButton.tsx`, `src/components/AuthorName.tsx` (link `/u/<handle>` ou texto), `src/components/perfil/ProfileView.tsx`, `src/app/u/[handle]/page.tsx` (noindex, revalidate como o fórum), `src/lib/browser/comunidade.ts`. Modify `GameReviews.tsx`, `src/lib/browser/avaliacoes.ts`, `src/lib/browser/forum.ts`, `ForumTopic.tsx`, `TopicRow.tsx`, `ContaPanel.tsx`, `AccountButton.tsx`, `src/lib/browser/conta.ts` (`handle`), `src/app/privacidade/page.tsx`. Tests: `src/components/__tests__/Comunidade.test.tsx` + ajustes.
- [ ] Testes (falham primeiro): botão Útil alterna e mostra número, some no próprio; selo Resolvido; autor marca/desmarca; perfil mostra abas, lista só quando vem, 404; toggle em /conta chama PUT.
- [ ] Implementar; passar. Commit `feat(comunidade): botão Útil, resolveu e perfil público`.

### Fechamento
- `npm run db:migrate` (cria tabelas no Neon), vitest, tsc, eslint, build; olhar o perfil e um tópico resolvido no localhost.
