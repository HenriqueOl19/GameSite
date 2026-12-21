# GameSite — Plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Objetivo:** construir um site em português que mostra os jogos em alta (vitrine estilo loja) e sugere jogos parecidos, buscando por jogo ou por estilo, com dados do IGDB.

**Arquitetura:** um único projeto Next.js (App Router). O acesso ao IGDB fica todo num módulo de servidor (`src/lib/igdb`, a parte de transporte, e `src/lib/catalog`, a parte de domínio), que os Server Components chamam diretamente. O cache usa o `fetch` do Next (`next.revalidate`). A única rota de API é a de sugestões da busca, chamada pelo componente cliente do cabeçalho.

**Tecnologias:** Node.js 22 LTS, Next.js 15 (App Router, TypeScript, `src/`), Tailwind CSS, Vitest + @testing-library/react + jsdom, hospedagem na Vercel.

**Especificação:** `docs/superpowers/specs/2026-12-21-catalogo-de-jogos-design.md`. Leia junto com este plano.

## Restrições globais

- A interface é toda em português (pt-BR). Os resumos dos jogos ficam em inglês, como vêm do IGDB.
- O Client ID e o Secret ficam **só no servidor**, em `IGDB_CLIENT_ID` e `IGDB_CLIENT_SECRET`. Nenhum módulo de `src/lib/igdb` pode ser importado por um componente `"use client"`.
- IGDB: no máximo **4 req/s** e **8 simultâneas**. Token via `POST https://id.twitch.tv/oauth2/token?client_id=…&client_secret=…&grant_type=client_credentials`. Cabeçalhos `Client-ID` e `Authorization: Bearer <token>`.
- Cache: rankings e fileiras **21600 s (6 h)**; dados de jogo e de estilo **86400 s (24 h)**; busca **3600 s**.
- "Em alta" = jogos lançados **nos últimos 365 dias**, ordenados pelo valor do tipo de popularidade **3 (Jogando)**. "Sempre populares" = mesmo sinal, lançados há mais de 365 dias.
- O tema **Erotic** (ID confirmado na Tarefa 3, esperado **42**) é excluído de **todas** as listas: ranking, fileiras, busca, parecidos e páginas de estilo.
- Estilos = todos os gêneros e temas do IGDB + **10 a 20** palavras-chave curadas. Cada um tem nome em pt-BR e slug. URL `/estilo/<slug>`.
- Rotas: `/`, `/jogo/<slug do IGDB>`, `/estilo/<slug>`, `/busca?q=`, `/api/sugestoes?q=`.
- Imagens: `https://images.igdb.com/igdb/image/upload/t_<tamanho>/<image_id>.jpg`, carregadas direto da CDN do IGDB.
- Nada comercial: sem anúncios, sem cobrança.

## Pontos de atenção na revisão

1. **Jogo sem capa, nota, trailer, imagens ou parecidos.** A página e os cards mostram um placeholder ou escondem a seção, sem nunca quebrar. Teste na Tarefa 2 (mapper) e na Tarefa 5 (GameCard).
2. **Conteúdo adulto vazando pelos `similar_games`** (a consulta não filtra os parecidos). O mapper remove dos parecidos os jogos com o tema Erotic. Teste na Tarefa 2.
3. **Busca vazia, curta, com aspas ou acentos** (`""`, `"a"`, `Ação`, `"souls\"`). Com menos de 2 caracteres, devolve vazio sem chamar o IGDB. Aspas e barras não quebram a consulta. Acentos e maiúsculas não importam para os estilos. Testes nas Tarefas 3 e 4.
4. **Slug inexistente** em `/jogo/x` ou `/estilo/x`. Mostra a página 404 em português, nunca um erro 500. Testes nas Tarefas 7 e 8.
5. **IGDB fora do ar, 429 ou token expirado.** Em caso de 401, renova o token e tenta uma vez. Em caso de 429, espera 1 s e tenta uma vez. Se ainda falhar, a página inicial mostra "Não foi possível carregar os jogos agora" em vez de quebrar, e uma fileira de estilo sem jogos some. Testes nas Tarefas 1 e 6.

---

### Tarefa 0: Ambiente e esqueleto do projeto

**Arquivos:**
- Criar: o projeto Next.js na raiz de `GameSite/`, `vitest.config.ts`, `vitest.setup.ts`, `.env.example`
- Modificar: `.gitignore` (acrescentar `.superpowers/` e `.env*.local`), `package.json` (script `"test": "vitest run"`)

- [ ] **Passo 1: Instalar o Node.js LTS.** Rode `winget install OpenJS.NodeJS.LTS`, depois abra um novo terminal e rode `node -v`. Esperado: `v22.x`.
- [ ] **Passo 2: Iniciar o git na raiz (`git init`)** e criar o projeto com `npx create-next-app@latest . --ts --tailwind --eslint --app --src-dir --import-alias "@/*" --use-npm`. A pasta já tem `docs/` e `.superpowers/`. Se o comando recusar uma pasta não vazia, crie o projeto em `tmp-app` e mova o conteúdo para a raiz.
- [ ] **Passo 3: Instalar as ferramentas de teste:** `npm i -D vitest @vitejs/plugin-react jsdom @testing-library/react @testing-library/jest-dom`. No `vitest.config.ts`, use o environment `jsdom`, o alias `@` → `src` e `setupFiles: ["./vitest.setup.ts"]`. O `vitest.setup.ts` importa `@testing-library/jest-dom/vitest`.
- [ ] **Passo 4: Criar o `.env.example`** com `IGDB_CLIENT_ID=` e `IGDB_CLIENT_SECRET=`.
- [ ] **Passo 5 (passo do usuário): Obter as credenciais.** O usuário cria uma conta Twitch com 2FA ativado, registra um app em https://dev.twitch.tv/console (tipo *Confidential*, redirect `http://localhost`) e coloca o Client ID e o Secret em `.env.local`. Peça isso ao usuário e espere. As Tarefas 3 e 10 dependem disso; as Tarefas 1, 2, 4 e 5 não.
- [ ] **Passo 6: Verificar.** `npm run build` termina sem erros, e `npm test` roda (sem testes, "No test files found" é aceitável).
- [ ] **Passo 7: Commit** de tudo, incluindo `docs/`: `git add -A && git commit -m "chore: esqueleto Next.js + Vitest"`. Confira antes que `.env.local` não está entre os arquivos.

---

### Tarefa 1: Cliente do IGDB (token, limite, novas tentativas)

**Arquivos:**
- Criar: `src/lib/igdb/token.ts`, `src/lib/igdb/limiter.ts`, `src/lib/igdb/client.ts`, `src/lib/igdb/escape.ts`
- Testar: `src/lib/igdb/__tests__/token.test.ts`, `limiter.test.ts`, `client.test.ts`, `escape.test.ts`

**Interfaces:**
- Produz:
  - `getAccessToken(opts?: { forceRefresh?: boolean }): Promise<string>`: guarda o token em memória até `expires_in - 60` segundos.
  - `createLimiter(opts: { perSecond: number; concurrency: number }): <T>(fn: () => Promise<T>) => Promise<T>`
  - `igdbQuery<T>(endpoint: string, body: string, opts: { revalidate: number }): Promise<T[]>`: faz `POST https://api.igdb.com/v4/${endpoint}` com o corpo em texto (Apicalypse) e `next: { revalidate }`, passando por um limiter de módulo `{ perSecond: 4, concurrency: 8 }`.
  - `class IgdbError extends Error { status: number }`
  - `escapeApicalypse(s: string): string`: remove `"` e `\` e corta espaços.

- [ ] **Passo 1: Escrever os testes que devem falhar.** Mocke `fetch` com `vi.stubGlobal` e use `vi.useFakeTimers()` no limiter.
  - `token`: a 1ª chamada faz POST na URL da Twitch com `grant_type=client_credentials`; a 2ª chamada dentro da validade **não** chama `fetch` de novo; com `forceRefresh: true`, chama de novo.
  - `limiter`: 10 tarefas disparadas juntas → apenas 4 começam antes de avançar 1000 ms; com `concurrency: 2` e tarefas pendentes, nunca há mais de 2 em execução.
  - `client`: envia `Client-ID` e `Authorization: Bearer tok`. Uma resposta 401 seguida de 200 renova o token (`forceRefresh`) e devolve os dados. Uma resposta 429 seguida de 200 espera 1000 ms e devolve os dados. Duas respostas 500 seguidas lançam `IgdbError` com `status === 500`. Sem `IGDB_CLIENT_ID`, lança um erro com a mensagem `"IGDB_CLIENT_ID/IGDB_CLIENT_SECRET ausentes"`.
  - `escape`: `escapeApicalypse(' souls"\\ ')` retorna `'souls'`.
- [ ] **Passo 2: Rodar `npx vitest run src/lib/igdb`.** Esperado: FALHA (módulos inexistentes).
- [ ] **Passo 3: Implementar os quatro módulos.** O limiter é uma fila: guarde os horários de início do último segundo e um contador de tarefas ativas. Cada nova tarefa começa quando `starts.length < perSecond` e `active < concurrency`; senão, agende uma nova verificação com `setTimeout` para quando o início mais antigo completar 1000 ms. Cada resposta 401 ou 429 tem **no máximo uma** nova tentativa.
- [ ] **Passo 4: Rodar `npx vitest run src/lib/igdb`.** Esperado: PASSA.
- [ ] **Passo 5: Commit.** `git add -A && git commit -m "feat: cliente IGDB com token, limite e novas tentativas"`. Use o mesmo formato nos commits das próximas tarefas.

---

### Tarefa 2: Tipos, URLs de imagem e mappers

**Arquivos:**
- Criar: `src/lib/catalog/types.ts`, `src/lib/catalog/images.ts`, `src/lib/catalog/mappers.ts`, `src/lib/igdb/constants.ts`
- Testar: `src/lib/catalog/__tests__/images.test.ts`, `mappers.test.ts`, `src/lib/catalog/__tests__/fixtures/game-detail.json` (fixture escrita à mão, no formato do IGDB)

**Interfaces:**
- Produz:
  - `constants.ts`: `POPULARITY_TYPE_PLAYING = 3`, `EROTIC_THEME_ID = 42`, `MAIN_GAME_TYPES: number[] = [0, 8, 9]` (jogo principal, remake, remaster; confirmados na Tarefa 3), `RECENT_WINDOW_DAYS = 365`, `REVALIDATE = { ranking: 21600, game: 86400, search: 3600 }`.
  - `types.ts`:
    ```ts
    type Tag = { name: string; styleSlug: string | null };
    type GameSummary = { id: number; slug: string; name: string; coverUrl: string | null;
      year: number | null; rating: number | null; genres: string[] };
    type GameDetail = GameSummary & { summary: string | null; heroUrl: string | null;
      developer: string | null; platforms: string[]; tags: Tag[];
      screenshots: string[]; videoId: string | null; similar: GameSummary[] };
    type StyleSource = "genre" | "theme" | "keyword";
    type Style = { slug: string; name: string; source: StyleSource; igdbId: number; description?: string };
    ```
  - `igdbImageUrl(imageId: string, size: "cover_big" | "screenshot_big" | "1080p"): string`
  - `GAME_SUMMARY_FIELDS: string` (`name,slug,cover.image_id,first_release_date,total_rating,genres.name,themes`) e `GAME_DETAIL_FIELDS: string` (os de cima mais `summary,artworks.image_id,screenshots.image_id,videos.video_id,genres.id,themes.id,themes.name,platforms.name,involved_companies.developer,involved_companies.company.name,similar_games.name,similar_games.slug,similar_games.cover.image_id,similar_games.first_release_date,similar_games.total_rating,similar_games.genres.name,similar_games.themes`)
  - `mapGameSummary(raw: unknown): GameSummary`
  - `mapGameDetail(raw: unknown, findStyle: (source: StyleSource, id: number) => Style | undefined): GameDetail`

- [ ] **Passo 1: Escrever os testes que devem falhar.**
  - `igdbImageUrl("abc", "cover_big")` retorna `"https://images.igdb.com/igdb/image/upload/t_cover_big/abc.jpg"`.
  - `mapGameSummary` com `first_release_date: 1645747200` e `total_rating: 93.7` retorna `year: 2022` e `rating: 94`.
  - `mapGameSummary({ id: 1, slug: "x", name: "X" })` (sem nenhum campo opcional) retorna `coverUrl: null`, `year: null`, `rating: null` e `genres: []`.
  - Usando a fixture: `heroUrl` usa o 1º artwork em `1080p`; sem artworks, usa o 1º screenshot; sem os dois, a capa. `developer` vem da empresa com `developer: true`. `videoId` é o 1º `video_id`. Para um gênero conhecido por `findStyle`, a tag vem com o nome em pt-BR e o `styleSlug`; para um desconhecido, vem com o nome do IGDB e `styleSlug: null`.
  - **Atenção 2:** um item de `similar_games` com `themes: [42]` **não** aparece em `similar`.
- [ ] **Passo 2: Rodar `npx vitest run src/lib/catalog`.** Esperado: FALHA.
- [ ] **Passo 3: Implementar.** Use os campos `raw` com acesso defensivo, porque qualquer campo do IGDB pode faltar. `rating` é `Math.round(total_rating)`, e `year` vem de `new Date(ts * 1000).getUTCFullYear()`.
- [ ] **Passo 4: Rodar `npx vitest run src/lib/catalog`.** Esperado: PASSA.
- [ ] **Passo 5: Commit.** `"feat: tipos, imagens e mappers do catálogo"`.

---

### Tarefa 3: Estilos (tabela, busca local, filtro) e conferência no IGDB

**Arquivos:**
- Criar: `scripts/igdb-inspect.mjs`, `src/lib/catalog/styles.ts`
- Modificar: `src/lib/igdb/constants.ts`, se a conferência mostrar IDs diferentes
- Testar: `src/lib/catalog/__tests__/styles.test.ts`

**Interfaces:**
- Consome: `Style` e `StyleSource` (Tarefa 2), `EROTIC_THEME_ID` (Tarefa 2).
- Produz:
  - `STYLES: Style[]`, `getStyle(slug: string): Style | undefined`, `findStyle(source: StyleSource, id: number): Style | undefined`
  - `HOME_STYLE_SLUGS: string[] = ["soulslike", "roguelike", "rpg", "metroidvania", "tiro", "corrida"]`
  - `searchStyles(q: string, limit = 5): Style[]`
  - `styleWhereClause(style: Style): string`: retorna `"genres = (12)"`, `"themes = (38)"` ou `"keywords = (1234)"`.

- [ ] **Passo 1: Escrever o `scripts/igdb-inspect.mjs`** (Node puro, lê o `.env.local` com `process.loadEnvFile`). Ele obtém o token e imprime: `popularity_types` (`fields id,name,popularity_source; limit 50;`), `genres` e `themes` (`fields id,name,slug; limit 100;`), `game_types` (`fields id,type; limit 50;`) e, para cada argumento da linha de comando, `keywords` (`fields id,name,slug; where slug = "<arg>";`).
- [ ] **Passo 2: Rodar `node scripts/igdb-inspect.mjs soulslike roguelike roguelite metroidvania cozy survival-horror deckbuilding open-world-survival-craft souls-like immersive-sim bullet-hell city-builder boomer-shooter co-op`.** Esperado: listas impressas. Confira que o tipo 3 é "Playing" (ou o nome equivalente), que o tema Erotic tem ID 42 e que os IDs de `game_types` batem com jogo principal, remake e remaster. Corrija `constants.ts` se algo for diferente e **anote o resultado na mensagem do commit**.
- [ ] **Passo 3: Escrever os testes que devem falhar.**
  - `STYLES` não tem slugs repetidos, e cada entrada tem `name` não vazio.
  - `STYLES` **não** tem o tema Erotic (`findStyle("theme", 42)` retorna `undefined`).
  - Todo slug de `HOME_STYLE_SLUGS` existe em `getStyle`.
  - `searchStyles("acao")` encontra o estilo "Ação"; `searchStyles("SOULS")` encontra "Soulslike"; `searchStyles("a")` e `searchStyles("")` retornam `[]`.
  - `styleWhereClause` retorna o formato certo para cada uma das três origens.
- [ ] **Passo 4: Rodar `npx vitest run src/lib/catalog/__tests__/styles.test.ts`.** Esperado: FALHA.
- [ ] **Passo 5: Escrever o `styles.ts`.** Inclua **todos** os gêneros e temas que o script listou (menos Erotic), com nome em pt-BR (por exemplo, Shooter → "Tiro", Racing → "Corrida", Role-playing (RPG) → "RPG", Open world → "Mundo aberto") e slugs sem acento. Acrescente de 10 a 20 palavras-chave que existam de verdade no IGDB, escolhidas entre as do Passo 2. Escreva `description` para os estilos de `HOME_STYLE_SLUGS`; nos demais, ela é opcional. A busca normaliza o texto com `normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase()` e casa com o começo de qualquer palavra do nome ou do slug.
- [ ] **Passo 6: Rodar o teste do Passo 4.** Esperado: PASSA.
- [ ] **Passo 7: Commit.** `"feat: tabela de estilos e conferência de IDs do IGDB"`, com o resultado da conferência no corpo da mensagem.

---

### Tarefa 4: Consultas do catálogo (em alta, sempre populares, estilo, jogo, busca)

**Arquivos:**
- Criar: `src/lib/catalog/ranking.ts` (lógica pura), `src/lib/catalog/catalog.ts` (chama o IGDB)
- Testar: `src/lib/catalog/__tests__/ranking.test.ts`, `catalog.test.ts` (com `igdbQuery` mockado via `vi.mock("@/lib/igdb/client")`)

**Interfaces:**
- Consome: `igdbQuery`, `escapeApicalypse`, `REVALIDATE` e as constantes; `mapGameSummary`, `mapGameDetail`, `GAME_*_FIELDS`; `styleWhereClause`, `findStyle`, `getStyle`.
- Produz (`ranking.ts`):
  - `recentCutoff(now: Date): number`: timestamp Unix de `now − 365 dias`.
  - `rankByPopularity<T extends { id: number }>(games: T[], popularity: Map<number, number>, limit: number): T[]`: ordem decrescente de valor, e jogos sem valor ficam fora.
  - `baseFilters(): string`: retorna `` `themes != (${EROTIC_THEME_ID}) & game_type = (${MAIN_GAME_TYPES.join(",")})` ``.
- Produz (`catalog.ts`), sempre com `now: Date = new Date()` como último parâmetro, para poder testar:
  - `getPopularity(limit = 500): Promise<Map<number, number>>`: consulta `popularity_primitives` com `where popularity_type = 3; sort value desc;` e revalidate `ranking`.
  - `getTrending(limit = 21, now?): Promise<GameSummary[]>`: os ids populares com `first_release_date >= cutoff` e os filtros base, ordenados por `rankByPopularity`. O 1º jogo é o destaque.
  - `getTrendingByStyle(style: Style, limit = 20, now?)` e `getEvergreen(limit = 20, now?)` (com `first_release_date < cutoff`).
  - `getStyleGames(style: Style, sort: "em-alta" | "melhores" | "lancamentos", page: number, now?): Promise<{ games: GameSummary[]; hasMore: boolean }>`, com 30 jogos por página. "em-alta" usa a mesma regra de `getTrendingByStyle`, paginada. "melhores" é `sort total_rating desc; where total_rating_count >= 20`. "lancamentos" é `sort first_release_date desc; where first_release_date <= now`.
  - `getGameBySlug(slug: string): Promise<GameDetail | null>`
  - `searchGames(q: string, limit = 8): Promise<GameSummary[]>`: usa `search "<q escapado>";` com os filtros base. Com menos de 2 caracteres depois do escape, retorna `[]` **sem** chamar `igdbQuery`.
  - O destaque precisa de uma imagem grande: `getTrending` busca também `artworks.image_id,screenshots.image_id` e o devolve como `GameSummary & { heroUrl: string | null }` (`TrendingGame`).

- [ ] **Passo 1: Escrever os testes que devem falhar.**
  - `recentCutoff(new Date("2026-12-21T00:00:00Z"))` retorna `Date.UTC(2025,11,21)/1000`.
  - `rankByPopularity` com valores `{1:5, 2:9, 3:7}` e jogos `[1,2,3,4]` retorna os ids `[2,3,1]`.
  - `getTrending` envia ao `games` um corpo que contém `where id = (`, `first_release_date >= 1766275200` (com o `now` acima) e `themes != (42)`.
  - `getEvergreen` envia `first_release_date < `.
  - **Atenção 3:** `searchGames("a")` e `searchGames('"')` retornam `[]` e `igdbQuery` não é chamado. `searchGames('elden "ring')` envia `search "elden ring";`.
  - `getGameBySlug("nao-existe")` retorna `null` quando o IGDB devolve `[]`.
- [ ] **Passo 2: Rodar `npx vitest run src/lib/catalog`.** Esperado: FALHA nos novos testes.
- [ ] **Passo 3: Implementar `ranking.ts` e `catalog.ts`.** As consultas de jogos por ids usam `limit 500` e só os ids vindos de `getPopularity`.
- [ ] **Passo 4: Rodar `npx vitest run`.** Esperado: tudo PASSA.
- [ ] **Passo 5: Commit.** `"feat: consultas do catálogo (em alta, estilos, jogo, busca)"`.

---

### Tarefa 5: Layout, cabeçalho com busca, API de sugestões e componentes de jogo

**Arquivos:**
- Criar: `src/app/api/sugestoes/route.ts`, `src/components/Header.tsx`, `src/components/SearchBox.tsx` (`"use client"`), `src/components/GameCard.tsx`, `src/components/GameRow.tsx`, `src/components/GameGrid.tsx`, `src/app/not-found.tsx`
- Modificar: `src/app/layout.tsx` (`lang="pt-BR"`, tema escuro, `<Header/>`, título "GameSite"), `next.config.ts` (`images.remotePatterns` para `images.igdb.com`)
- Testar: `src/components/__tests__/GameCard.test.tsx`, `SearchBox.test.tsx`, `src/app/api/sugestoes/__tests__/route.test.ts`

**Interfaces:**
- Consome: `searchGames`, `searchStyles`, `GameSummary`.
- Produz:
  - `GET /api/sugestoes?q=` retorna `{ games: GameSummary[]; styles: { slug: string; name: string }[] }`, com `Cache-Control: s-maxage=3600`.
  - `<GameCard game={GameSummary} />` é um link para `/jogo/${slug}`. `<GameRow title={string} games={GameSummary[]} />` não renderiza nada quando `games` está vazio. `<GameGrid games={GameSummary[]} />`.

- [ ] **Passo 1: Escrever os testes que devem falhar.**
  - **Atenção 1:** `GameCard` com `coverUrl: null` mostra um placeholder com o nome do jogo e nenhum `<img>`. Com `rating: null`, não mostra a nota. O link aponta para `/jogo/elden-ring`.
  - `GameRow` com `games=[]` gera um container vazio.
  - `SearchBox` (com `fetch` mockado e timers falsos): digitar "eld" chama `/api/sugestoes?q=eld` uma vez, depois de 250 ms. Mostra os grupos "Jogos" e "Estilos". Clicar num jogo navega para `/jogo/<slug>` e clicar num estilo navega para `/estilo/<slug>` (mocke `useRouter`). Enter sem seleção navega para `/busca?q=eld`.
  - `route`: com `q=""`, responde `{games:[],styles:[]}` e não chama `searchGames`.
- [ ] **Passo 2: Rodar `npx vitest run src/components src/app`.** Esperado: FALHA.
- [ ] **Passo 3: Implementar.** Use `next/image` nas capas. O placeholder do `not-found.tsx` diz "Página não encontrada" e tem um link "Voltar para o início". O visual segue o esboço: fundo escuro e capas na proporção 3:4.
- [ ] **Passo 4: Rodar `npx vitest run`.** Esperado: PASSA.
- [ ] **Passo 5: Commit.** `"feat: cabeçalho com busca, sugestões e componentes de jogo"`.

---

### Tarefa 6: Página inicial (vitrine)

**Arquivos:**
- Criar: `src/components/Hero.tsx`, `src/lib/catalog/home.ts`
- Modificar: `src/app/page.tsx`
- Testar: `src/lib/catalog/__tests__/home.test.ts`

**Interfaces:**
- Consome: `getTrending`, `getTrendingByStyle`, `getEvergreen`, `HOME_STYLE_SLUGS`, `getStyle`, `GameRow`.
- Produz: `getHomeData(): Promise<{ hero: TrendingGame | null; trending: GameSummary[]; styleRows: { style: Style; games: GameSummary[] }[]; evergreen: GameSummary[]; error: boolean }>`. Ele chama tudo com `Promise.allSettled`, e uma falha parcial só esvazia a parte que falhou. `error` fica `true` só se `getTrending` falhar.

- [ ] **Passo 1: Escrever os testes que devem falhar** (com o catálogo mockado).
  - **Atenção 5:** se `getTrending` rejeitar, o resultado tem `error: true` e `hero: null`, sem lançar exceção.
  - Se a fileira de um estilo rejeitar, as outras fileiras continuam. Um estilo com 0 jogos fica fora de `styleRows`.
  - `hero` é o 1º de `getTrending`, e `trending` são os restantes (até 20).
- [ ] **Passo 2: Rodar `npx vitest run src/lib/catalog/__tests__/home.test.ts`.** Esperado: FALHA.
- [ ] **Passo 3: Implementar `getHomeData`, `Hero` e `page.tsx`.** O Hero mostra "#1 em alta", o nome, o 1º gênero e a nota, com `heroUrl` de fundo, e é um link para o jogo. A ordem das fileiras é "Em alta agora", depois "Em alta em <estilo>" para cada estilo de `HOME_STYLE_SLUGS`, depois "Sempre populares". Quando `error` é verdadeiro, a página mostra "Não foi possível carregar os jogos agora. Tente de novo em alguns minutos." Use `export const revalidate = 21600`.
- [ ] **Passo 4: Rodar `npx vitest run`.** Esperado: PASSA. Depois rode `npm run dev` e abra `http://localhost:3000`: aparecem o destaque e as fileiras com capas reais.
- [ ] **Passo 5: Commit.** `"feat: página inicial em vitrine"`.

---

### Tarefa 7: Página do jogo

**Arquivos:**
- Criar: `src/app/jogo/[slug]/page.tsx`
- Testar: `src/app/jogo/__tests__/page.test.tsx`

**Interfaces:**
- Consome: `getGameBySlug`, `GameDetail`, `GameRow`.

- [ ] **Passo 1: Escrever os testes que devem falhar** (com `getGameBySlug` mockado e o Server Component renderizado com `render(await Page({ params: Promise.resolve({ slug }) }))`).
  - **Atenção 4:** com `getGameBySlug` retornando `null`, chama `notFound()` (mocke `next/navigation` e espere a chamada).
  - **Atenção 1:** com `videoId: null`, `screenshots: []` e `similar: []`, não aparecem a seção "Imagens e trailer" nem "Se você curtiu este, experimente", e a página não quebra.
  - Com dados completos: aparecem o nome, a nota, o ano, o desenvolvedor e as plataformas. As tags com `styleSlug` são links para `/estilo/<slug>`. O trailer é um `iframe` com `https://www.youtube-nocookie.com/embed/<videoId>`.
- [ ] **Passo 2: Rodar o teste.** Esperado: FALHA.
- [ ] **Passo 3: Implementar a página** conforme o esboço aprovado: banner com `heroUrl`, capa, informações, resumo, imagens e trailer, e a fileira de parecidos. Inclua `generateMetadata` com o título `"<nome> — GameSite"` e `export const revalidate = 86400`.
- [ ] **Passo 4: Rodar `npx vitest run`.** Esperado: PASSA. Em `npm run dev`, abra `/jogo/elden-ring`: aparecem as informações e os parecidos.
- [ ] **Passo 5: Commit.** `"feat: página do jogo"`.

---

### Tarefa 8: Página do estilo

**Arquivos:**
- Criar: `src/app/estilo/[slug]/page.tsx`, `src/components/SortTabs.tsx`
- Testar: `src/app/estilo/__tests__/page.test.tsx`

**Interfaces:**
- Consome: `getStyle`, `getStyleGames`, `GameGrid`.
- A página recebe `searchParams: { ordem?: "em-alta" | "melhores" | "lancamentos"; pagina?: string }`. Um valor inválido de `ordem` vira `"em-alta"`, e um `pagina` inválido vira 1.

- [ ] **Passo 1: Escrever os testes que devem falhar.**
  - **Atenção 4:** um slug desconhecido chama `notFound()`.
  - `ordem=xyz` chama `getStyleGames(style, "em-alta", 1)`.
  - As abas "Em alta agora", "Mais bem avaliados" e "Lançamentos" são links com `?ordem=…`, e a aba ativa tem `aria-current="page"`.
  - Com `hasMore: true`, aparece um link "Carregar mais" para `?ordem=<atual>&pagina=<n+1>`.
  - Um estilo sem `description` não mostra o parágrafo de descrição.
  - Com 0 jogos, mostra "Nenhum jogo encontrado neste estilo."
- [ ] **Passo 2: Rodar o teste.** Esperado: FALHA.
- [ ] **Passo 3: Implementar a página**, com `generateMetadata` (título `"<estilo> — GameSite"`) e `revalidate = 86400`.
- [ ] **Passo 4: Rodar `npx vitest run`.** Esperado: PASSA. Em `npm run dev`, abra `/estilo/soulslike` e troque as abas.
- [ ] **Passo 5: Commit.** `"feat: página do estilo"`.

---

### Tarefa 9: Página de resultados da busca

**Arquivos:**
- Criar: `src/app/busca/page.tsx`
- Testar: `src/app/busca/__tests__/page.test.tsx`

**Interfaces:**
- Consome: `searchGames(q, 30)`, `searchStyles(q, 10)`, `GameGrid`.

- [ ] **Passo 1: Escrever os testes que devem falhar.**
  - Com `q` ausente ou de 1 caractere, mostra "Digite pelo menos 2 letras para buscar." e não chama `searchGames`.
  - Mostra uma seção "Estilos" (links para `/estilo/<slug>`) e outra "Jogos". Uma seção vazia não aparece.
  - Sem nenhum resultado, mostra `Nada encontrado para "<q>".`
- [ ] **Passo 2: Rodar o teste.** Esperado: FALHA.
- [ ] **Passo 3: Implementar a página.**
- [ ] **Passo 4: Rodar `npx vitest run` e `npm run build`.** Esperado: os dois sem erros.
- [ ] **Passo 5: Commit.** `"feat: página de resultados da busca"`.

---

### Tarefa 10: Conferência final e publicação

- [ ] **Passo 1: Conferir em `npm run dev`.** Na página inicial, nenhum jogo do destaque ou de "Em alta agora" foi lançado há mais de 12 meses (confira os anos), e Minecraft, GTA V ou Fortnite, se aparecerem, estão só em "Sempre populares". Buscar "Elden Ring" leva à página do jogo, e buscar "souls" sugere o estilo Soulslike. `/jogo/nao-existe` e `/estilo/nao-existe` mostram a 404 em português. Tire prints e mostre ao usuário.
- [ ] **Passo 2: Conferir o ranking à mão.** Compare os 10 primeiros de "Em alta agora" com o top atual da Steam e da Twitch. Se a lista parecer estranha, avalie trocar para o tipo 1 (Visitas) ou combinar os dois, conforme a especificação, e registre a decisão.
- [ ] **Passo 3 (passo do usuário): Publicar.** A publicação é uma ação externa, então peça a aprovação do usuário. Com ela, crie o repositório no GitHub, importe na Vercel e configure `IGDB_CLIENT_ID` e `IGDB_CLIENT_SECRET` nas variáveis de ambiente. Esperado: o site abre na URL da Vercel com as fileiras carregadas.
