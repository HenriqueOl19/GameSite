# Rodada 3 (avisos, seguir, calendário) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Sininho de avisos no site (preço-alvo, respostas, lançamentos, novos tópicos), botão Seguir e calendário de lançamentos com "Me avise".

**Architecture:** Avisos ficam na tabela `notifications`, criados pelas rotas do fórum (na hora) e pela tarefa diária `/api/cron/precos` (preço-alvo e lançamentos, depois da coleta). O navegador lê `/api/avisos`. Seguir grava em `game_follows`, confirmando o jogo no IGDB.

**Tech Stack:** Next.js 16 App Router, React 19, Tailwind 4, pg/Neon, PGlite + Vitest + Testing Library.

**Spec:** docs/superpowers/specs/2026-12-23-rodada-3-avisos-design.md

## Global Constraints

- Textos da interface em pt-BR; identificadores podem ser em inglês.
- `scripts/conta.sql` só com `if not exists`; tudo com `on delete cascade` no usuário.
- Falha ao criar aviso nunca quebra a ação que o causou (try/catch silencioso).
- Uma chave `dedupe_key` por aviso, `unique(user_id, dedupe_key)`, inserção com `on conflict do nothing`.
- Avisos com mais de 90 dias são apagados pela tarefa diária; a lista do sininho traz 20, a página `/avisos` até 100.
- Nada de segredos no código; IGDB só para uso não comercial.

## Review Focus

- Quem responde ao próprio tópico / marca a própria resposta não recebe aviso.
- Preço-alvo não repete aviso todo dia enquanto o preço segue abaixo do alvo; volta a avisar depois de subir e cair.
- Dia sem preço gravado não muda o estado do preço-alvo.
- Lançamento com precisão de mês/trimestre não gera aviso; tarefa que falhou um dia ainda avisa no dia seguinte (janela de 2 dias) sem duplicar.
- Seguir um slug inexistente devolve 404 e não grava nada.

---

### Task 1: Tabelas e funções de avisos e de seguir

**Files:**
- Modify: `scripts/conta.sql`, `scripts/db-migrate.mjs` (mensagem)
- Create: `src/lib/avisos/dados.ts`, `src/lib/avisos/seguir.ts`
- Test: `src/lib/avisos/__tests__/dados.test.ts`, `src/lib/avisos/__tests__/seguir.test.ts`

**Interfaces — Produces:**
- `type NoticeKind = "alvo" | "resposta" | "solucao" | "topico" | "lancamento"`
- `type NoticeInput = { kind: NoticeKind; key: string; text: string; href: string; image?: string | null }`
- `type Notice = { id: number; kind: NoticeKind; text: string; href: string; image: string | null; createdAt: number; read: boolean }`
- `notify(db, userId, n: NoticeInput): Promise<void>`
- `notifyMany(db, userIds: string[], n: NoticeInput): Promise<void>`
- `listNotices(db, userId, limit): Promise<{ items: Notice[]; unread: number }>`
- `markRead(db, userId, id?: number): Promise<void>` (sem id: todos)
- `pruneNotices(db): Promise<number>` (90 dias)
- `follow(db, userId, g: { slug; name; coverUrl: string | null }): Promise<void>`, `unfollow(db, userId, slug)`, `listFollows(db, userId): Promise<{ slug; name; coverUrl }[]>`, `followerIds(db, slug, exceptUserId?): Promise<string[]>`

- [ ] Testes: dedupe (mesma chave 2× → 1 aviso), `unread` conta só não lidos, `markRead` com e sem id, ordem do mais novo, `pruneNotices` apaga > 90 dias, `followerIds` exclui o autor, cascade ao apagar usuário.
- [ ] Rodar e ver falhar; implementar; ver passar; commit `feat(avisos): tabelas e funções de avisos e de seguir`.

### Task 2: Avisos do fórum

**Files:**
- Create: `src/lib/avisos/eventos.ts`
- Modify: `src/app/api/forum/route.ts` (POST), `src/app/api/forum/respostas/route.ts` (POST), `src/app/api/forum/solucao/route.ts`
- Test: `src/lib/avisos/__tests__/eventos.test.ts`

**Interfaces — Produces:** `onReply(db, replierId, topicId, replyId)`, `onSolution(db, ownerId, topicId, replyId)`, `onTopic(db, authorId, topic: Topic)` — todos engolem erros.

Textos: `"<nome> respondeu ao seu tópico “<título>”"` (href `/jogo/<slug>/forum/<id>#resposta-<rid>`), `"Sua resposta em “<título>” foi marcada como a que resolveu"`, `"Novo tópico em <jogo>: “<título>”"`. Chaves `resposta:<rid>`, `solucao:<rid>`, `topico:<id>`.

- [ ] Testes com PGlite: autor do tópico recebe; quem responde ao próprio tópico não; solução avisa o autor da resposta e não o dono; desmarcar e marcar de novo não duplica; novo tópico avisa seguidores menos o autor.
- [ ] Implementar e ligar nas rotas (só depois de salvar com sucesso). Commit.

### Task 3: Avisos diários (preço-alvo e lançamentos) na tarefa agendada

**Files:**
- Create: `src/lib/avisos/diario.ts`
- Modify: `scripts/conta.sql` (`price_alert_state`), `src/lib/catalog/catalog.ts` (`getLancadosEntre`), `src/app/api/cron/precos/route.ts`
- Test: `src/lib/avisos/__tests__/diario.test.ts`, `src/app/api/__tests__/cronPrecos.test.ts` (ajuste)

**Interfaces — Produces:**
- `targetAlerts(db, today): Promise<number>`
- `releaseAlerts(db, released: (slugs: string[], from: number, to: number) => Promise<{ slug; name; coverUrl; timestamp }[]>, today): Promise<number>`
- `getLancadosEntre(slugs, fromTs, toTs)` (IGDB, só precisão de dia, lotes de 200 slugs)
- Rota: coleta com prazo de 200 s, depois `targetAlerts`, `releaseAlerts`, `pruneNotices`; resposta ganha `avisos: { alvo, lancamentos, apagados }`.

- [ ] Testes: alvo atingido avisa 1×; segundo dia abaixo não repete; sobe e cai de novo → avisa outra vez; dia sem preço não mexe no estado; lançamento avisa seguidores e quem tem na lista de desejos (sem duplicar quem está nos dois); janela de 2 dias; chave evita repetir.
- [ ] Implementar, rodar, commit.

### Task 4: Rotas `/api/avisos` e `/api/seguir`

**Files:**
- Create: `src/app/api/avisos/route.ts` (GET `?limite` ≤ 100, padrão 20), `src/app/api/avisos/lidos/route.ts` (POST `{id?}` → 204), `src/app/api/seguir/route.ts` (GET `?jogo` → `{following}`; GET sem jogo → `{follows}`; PUT `{jogo, on}` → `{following}`; on=true confirma com `getJogo`, 404 se não existir)
- Test: `src/app/api/__tests__/avisos.test.ts`, `src/app/api/__tests__/seguir.test.ts`

- [ ] Testes: sem sessão 401; slug inválido 400; jogo inexistente 404; respostas no formato acima.
- [ ] Implementar, commit.

### Task 5: Sininho, página /avisos, botão Seguir e seguidos em /conta

**Files:**
- Create: `src/lib/browser/avisos.ts` (`useNotices()` com polling de 5 min e `visibilitychange`, `markNoticesRead(id?)`), `src/lib/browser/seguir.ts` (`useFollowing(slug)`, `setFollowing(slug, on)`, carga única por sessão), `src/components/NotificationBell.tsx`, `src/components/FollowButton.tsx`, `src/app/avisos/page.tsx`
- Modify: `src/components/Header.tsx`, `src/app/jogo/[slug]/page.tsx`, `src/components/ContaPanel.tsx` (seção "Jogos que você segue"), `src/app/privacidade/page.tsx` (seção "Avisos e jogos seguidos")
- Test: `src/components/__tests__/NotificationBell.test.tsx`, `src/components/__tests__/FollowButton.test.tsx`

UI: botão `aria-label="Avisos"` (+ "N não lidos"), painel `role="dialog"` "Avisos" com lista, "Marcar como lidos", "Ver todos os avisos". Sem sessão, não renderiza. FollowButton: "Seguir" / "✓ Seguindo" (variante `compact` no calendário: "Me avise" / "✓ Avisaremos"); sem sessão abre um pedido com os botões de entrar; com login desligado, não aparece.

- [ ] Testes: número de não lidos, marcar como lidos chama a rota e zera, sem sessão nada; FollowButton alterna e chama PUT, sem sessão mostra "Entre para seguir".
- [ ] Implementar, conferir no navegador, commit.

### Task 6: Calendário de lançamentos

**Files:**
- Create: `src/lib/catalog/calendario.ts` (`groupCalendar(games, now)`), `src/app/lancamentos/calendario/page.tsx`
- Modify: `src/lib/catalog/catalog.ts` (`getCalendario(platform?)`), `src/app/lancamentos/page.tsx` (link "Ver calendário")
- Test: `src/lib/catalog/__tests__/calendario.test.ts`, `src/app/lancamentos/__tests__/calendario.test.tsx`

`groupCalendar` → `{ months: { key: "2027-01"; label: "Janeiro de 2027"; days: { day: number; weekday: string; games }[]; undated: games }[]; later: games }` (dia → por mês/dia em São Paulo; mês → `undated` do mês; trimestre/ano/sem data → `later`).

- [ ] Testes do agrupamento (ordem, fuso, precisões) e da página (mês, dia, "Me avise", vazio/erro).
- [ ] Implementar, conferir com dados reais, commit.

### Final

- [ ] `npx vitest run`, `npx tsc --noEmit`, `npx eslint src`, `npm run build` — tudo limpo.
- [ ] `npm run db:migrate` (cria as tabelas novas no Neon).
