# Avaliações da comunidade — plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** quem zerou um jogo dá 1–5 estrelas e um texto, verificados por regras simples e pela moderação grátis da OpenAI; denúncias escondem; o dono revisa em `/admin`.

**Architecture:** módulo `src/lib/moderacao/` (regras puras + cliente da OpenAI, reaproveitado pelo fórum depois); dados em `src/lib/avaliacoes/` sobre o Postgres da conta (`Db` de `src/lib/conta/dados.ts`); rotas em `src/app/api/avaliacoes/` e `src/app/api/admin/avaliacoes/` com `withUser`; a página do jogo segue estática e a seção busca as avaliações no navegador.

**Tech Stack:** Next.js 16 App Router, React 19, Tailwind 4, Postgres (pg / PGlite nos testes), Vitest + Testing Library, OpenAI `POST /v1/moderations` (`omni-moderation-latest`) via `fetch`.

**Spec:** docs/superpowers/specs/2026-12-23-avaliacoes-design.md

## Global Constraints

- Textos de interface em pt-BR; identificadores em inglês.
- `OPENAI_API_KEY` e `ADMIN_EMAILS` só em variáveis de ambiente; nunca no código, no git ou impressos.
- Texto: 20–1.000 caracteres após trim e espaços colapsados; ≥ 4 palavras; estrelas inteiro 1–5.
- Recusas: links / e-mail / telefone (8+ dígitos), mesmo caractere 6+ vezes seguidas, > 70% maiúsculas (com 20+ letras).
- Moderação: timeout 8 s; `flagged` ⇒ "Sua avaliação foi barrada por conter conteúdo ofensivo ou perigoso. Reescreva sem isso."; falha ⇒ 503 "Não deu para verificar agora. Tente em alguns minutos."; nada salvo sem verificação.
- 10 envios por pessoa por hora ⇒ 429 "Muitos envios. Tente daqui a pouco."
- 3 denúncias ⇒ `hidden`. Nome público "Ana S."; e-mail nunca exposto.
- Página do jogo continua estática.

## Review Focus

1. Texto com acentos, emojis e quebras de linha deve contar caracteres e palavras corretamente (não recusar "É ótimo 😀" por regra errada) — teste em Task 1.
2. Usuário sem nome (`name` vazio) ou com um nome só — `shortName` devolve algo legível ("Ana", "Jogador") — teste em Task 2.
3. Duas abas enviando ao mesmo tempo / editar a própria avaliação: upsert por (user_id, slug), nunca duas linhas — teste em Task 2.
4. Denúncia repetida pela mesma pessoa não soma (3 denúncias de 1 pessoa ≠ escondida); denunciar a própria ⇒ 400 — teste em Task 2/3.
5. `/admin` com sessão de não-admin ou `ADMIN_EMAILS` vazio ⇒ 404, inclusive com e-mail em maiúsculas/espaços na variável — teste em Task 4.

---

### Task 1: Moderação (regras + OpenAI)

**Files:** Create `src/lib/moderacao/regras.ts`, `src/lib/moderacao/openai.ts`; Test `src/lib/moderacao/__tests__/regras.test.ts`, `openai.test.ts`.

**Interfaces — Produces:**
- `normalizeText(text: string): string` (trim + colapsa espaços/linhas em um espaço só, mantendo uma quebra de linha simples entre parágrafos é opcional — decisão: colapsar espaços horizontais, manter até 2 `\n` seguidas).
- `checkRules(text: string, opts?: { min?: number; max?: number }): { ok: true; text: string } | { ok: false; message: string }` (padrão min 20, max 1000).
- `moderationEnabled(env = process.env): boolean`.
- `moderate(text: string, env = process.env): Promise<"ok" | "flagged">`, lança `ModerationUnavailable` em erro/timeout/sem chave.
- Mensagens das regras (exatas): curto "Escreva pelo menos 20 caracteres."; longo "Use no máximo 1.000 caracteres."; palavras "Escreva pelo menos 4 palavras."; link "Não use links, e-mails ou telefones."; repetição "Evite repetir o mesmo caractere tantas vezes."; maiúsculas "Evite escrever tudo em maiúsculas.".

- [ ] Testes de regras: aceita "Jogo incrível, a história é ótima 😀 e o combate também." (devolve o texto normalizado); recusa cada caso acima com a mensagem exata; "kkkkkk"/"!!!!!!"/"aaaaaa" recusados, "kkk" aceito dentro de texto válido; "www.site.com", "http://x", "veja em loja.com.br", "fulano@x.com", "11 99999-8888" recusados; "Zerei em 2023 com 45 horas" aceito (números curtos ok); texto em maiúsculas recusado só com 20+ letras.
- [ ] Testes da OpenAI com `fetch` simulado: envia `POST https://api.openai.com/v1/moderations` com `Authorization: Bearer <chave>` e corpo `{model:"omni-moderation-latest", input}`; `flagged:true` ⇒ "flagged"; `false` ⇒ "ok"; status 500, JSON inválido, abort por timeout, sem chave ⇒ `ModerationUnavailable`.
- [ ] Ver falhar, implementar, ver passar.
- [ ] Commit `feat(moderacao): regras simples e moderação da OpenAI`.

### Task 2: Dados das avaliações

**Files:** Modify `scripts/conta.sql` (tabelas do spec: `reviews`, `review_reports`, `submission_log` + índice), `scripts/db-migrate.mjs` (mensagem lista as novas tabelas); Create `src/lib/avaliacoes/dados.ts`, `src/lib/avaliacoes/nome.ts`; Test `src/lib/avaliacoes/__tests__/dados.test.ts` (PGlite, como `src/lib/conta/__tests__/dados.test.ts`, mas com `"user"(id, name, image)`), `nome.test.ts`.

**Interfaces — Produces:**
- `type Review = { id: number; author: string; image: string | null; stars: number; body: string; createdAt: number; mine: boolean; hidden: boolean }`
- `shortName(name: string): string` — "Ana Souza Lima" ⇒ "Ana L."; "Ana" ⇒ "Ana"; "" ⇒ "Jogador".
- `REPORTS_TO_HIDE = 3`, `PAGE_SIZE = 10`, `MAX_PER_HOUR = 10`.
- `listReviews(db, slug, viewerId: string | null, before?: number): Promise<{ average: number | null; count: number; reviews: Review[]; next: number | null }>` — só `visible` (mais as do próprio viewer, marcadas `hidden`), ordem `created_at desc, id desc`; `next` = id para a próxima página; média/contagem só das visíveis.
- `getMyReview(db, userId, slug): Promise<Review | null>`
- `hasFinished(db, userId, slug): Promise<boolean>` (list_items status `zerei`).
- `upsertReview(db, userId, { slug, gameName, stars, body }): Promise<Review>` — mantém `status` atual na edição.
- `deleteReview(db, userId, slug): Promise<void>`
- `reportReview(db, userId, reviewId): Promise<"ok" | "own" | "missing">` — insere ignorando repetição; com ≥ 3 denúncias marca `hidden`.
- `countRecentSubmissions(db, userId): Promise<number>` (última hora) e `logSubmission(db, userId): Promise<void>` (também apaga registros > 1 dia).
- Admin: `listHidden(db): Promise<Array<{ id; slug; gameName; stars; body; reports; createdAt }>>`, `restoreReview(db, id)`, `adminDeleteReview(db, id)`.

- [ ] Testes: upsert duas vezes ⇒ 1 linha, texto novo; média com 4 e 5 ⇒ 4,5; escondida some para outros e aparece com `hidden:true` para o autor; paginação de 12 ⇒ 10 + `next`, segunda página 2; 3 denúncias de pessoas diferentes ⇒ hidden; mesma pessoa 3 vezes ⇒ visível; denunciar a própria ⇒ "own"; restore zera denúncias; apagar usuário apaga avaliações; `hasFinished` só com `zerei`; contagem de envios por hora.
- [ ] Ver falhar, implementar, ver passar; commit `feat(avaliacoes): tabelas e consultas`.

### Task 3: Rotas públicas e de quem avalia

**Files:** Modify `src/lib/conta/rota.ts` (adiciona `optionalUser(request): Promise<User | null>` — null se conta desligada, sem sessão ou erro); Create `src/app/api/avaliacoes/route.ts` (GET, PUT, DELETE), `src/app/api/avaliacoes/denunciar/route.ts` (POST); Test `src/app/api/avaliacoes/__tests__/rotas.test.ts` (mocks no estilo de `src/app/api/conta/__tests__/rotas.test.ts`).

**Interfaces — Produces (respostas JSON, `no-store`):**
- `GET ?jogo=<slug>&antes=<id>` ⇒ `{ enabled: boolean, average, count, reviews, next, me: null | { canReview: boolean, reason?: "zerei", review: Review | null } }`. Slug inválido ⇒ 400. Banco desligado ⇒ `{ enabled:false, average:null, count:0, reviews:[], next:null, me:null }`. `enabled` = conta ligada e `moderationEnabled()`.
- `PUT {jogo, gameName, stars, body}` ⇒ ordem: withUser → validação (400 `{error:"invalido", message}`) → `hasFinished` (403 `{error:"zerei", message:"Marque o jogo como Zerei na sua lista para avaliar."}`) → limite (429) → `logSubmission` → `checkRules` (400 com a mensagem) → `moderate` (422 com a mensagem de barrada; 503 se indisponível) → `upsertReview` ⇒ 200 `{review}`. `gameName` cortado em 200 caracteres.
- `DELETE ?jogo=` ⇒ 204. `POST /denunciar {id}` ⇒ 204, "own" ⇒ 400, "missing" ⇒ 404.

- [ ] Testes de cada resposta acima (incluindo: sem `OPENAI_API_KEY` ⇒ PUT 503 e GET `enabled:false`; ordem — regra recusada não chama a OpenAI).
- [ ] Ver falhar, implementar, ver passar; commit `feat(avaliacoes): rotas`.

### Task 4: Admin

**Files:** Create `src/lib/avaliacoes/admin.ts` (`isAdmin(email: string, env = process.env): boolean` — compara sem maiúsculas/espaços com a lista de `ADMIN_EMAILS`), `src/app/api/admin/avaliacoes/route.ts` (GET lista escondidas; POST `{id}` restaura; DELETE `?id=` apaga; não-admin ⇒ 404), `src/app/admin/page.tsx` (metadata `robots: {index:false}`) + `src/components/AdminPanel.tsx` (client: busca a lista; 404 ⇒ "Página não encontrada."; itens com jogo (link `/jogo/<slug>`), estrelas, texto, "N denúncias", botões **Restaurar** e **Apagar** (este com `confirm`)); Test `src/lib/avaliacoes/__tests__/admin.test.ts`, `src/app/api/admin/__tests__/rota.test.ts`, `src/components/__tests__/AdminPanel.test.tsx`.

- [ ] Testes (incluindo Review Focus 5), falhar, implementar, passar; commit `feat(avaliacoes): revisão em /admin`.

### Task 5: Seção na página do jogo + privacidade

**Files:** Create `src/components/Stars.tsx` (`StarsView({value, size})` só leitura com `aria-label="4 de 5 estrelas"`; `StarsInput({value, onChange})` radiogroup acessível por setas), `src/components/GameReviews.tsx` (client; props `{slug, gameName}`), `src/lib/browser/avaliacoes.ts` (`fetchReviews`, `saveReview`, `deleteMyReview`, `reportReview` com mensagens das respostas); Modify `src/app/jogo/[slug]/page.tsx` (seção depois de `FichaCards`), `src/app/privacidade/page.tsx` (seção "Avaliações": nome curto, foto, nota e texto públicos; texto enviado à OpenAI só para verificar conteúdo nocivo; apague quando quiser); Test `src/components/__tests__/GameReviews.test.tsx`.

**Comportamento (textos exatos):**
- Título "Avaliações da comunidade"; com avaliações: média `4,3` + `StarsView` + "12 avaliações" ("1 avaliação"); sem: "Ninguém avaliou ainda.".
- `me === null` e conta ligada: "Entre para avaliar." (botão "Entrar com Google" via `signInWith`, como no `ContaPanel`). `canReview:false`: "Marque o jogo como Zerei na sua lista para avaliar.". `enabled:false`: só a lista, sem formulário.
- Formulário: "Sua nota", `StarsInput`, textarea "Por que essa nota?" com contador "N/1000", botão "Publicar avaliação" (edição: "Salvar"); enviando: "Verificando…" e botão desabilitado; erro em `role="alert"` sem perder o texto; sucesso troca pelo card da sua avaliação com "Editar" e "Apagar" (confirm). Sua escondida: aviso "Em revisão: sua avaliação recebeu denúncias e está escondida até ser revisada.".
- Cards: `Avatar`, nome curto, `StarsView`, data `dd/mm/aaaa`, texto (quebras de linha preservadas); "Denunciar" só para conectados e não-donos ⇒ vira "Denunciado". "Ver mais avaliações" quando `next`.

- [ ] Testes dos estados acima com `fetch` simulado; falhar, implementar, passar.
- [ ] Suíte completa, `tsc`, `eslint`, `npm run build`; olhar no navegador com a conta ligada (sem `OPENAI_API_KEY`: lista sem formulário).
- [ ] Commit `feat(avaliacoes): seção na página do jogo e privacidade`.
