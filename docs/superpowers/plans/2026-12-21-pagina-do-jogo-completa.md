# Página do jogo completa + menu — Plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Objetivo:** a página do jogo ganha lançamento, duas notas, lojas, franquia, extras, estúdio, perspectiva/motor, vários trailers, compartilhar e prévia. O site ganha um menu de verdade e as páginas `/em-alta`, `/lancamentos` e `/estilos`.

**Arquitetura:** funções puras novas em `src/lib/catalog/detalhes.ts` transformam os campos crus do IGDB, e `mapGameDetail` as chama. `getJogo` faz em paralelo três consultas extras (tempo, franquia, estúdio) com `Promise.allSettled`. Partes interativas (trailers, compartilhar, menus) são Client Components pequenos. As páginas novas são Server Components com ISR de 6 h.

**Tecnologias:** Next.js 16 (App Router, `cacheComponents: false`), React 19, Tailwind 4, Vitest + Testing Library.

**Especificação:** `docs/superpowers/specs/2026-12-21-pagina-do-jogo-completa-design.md`

## Restrições globais

- Nenhuma dependência nova. Nada de afiliados. Interface em pt-BR. Ícones em SVG inline e desenhos próprios. Tudo pelo teclado.
- Datas por extenso em pt-BR no fuso UTC ("25 de fevereiro de 2022"). Números com milhar pt-BR ("2.388").
- Cores de nota iguais às dos cards (`RatingBadge`/`ratingTone`): ≥ 75, 50–74, < 50.
- Links externos: só `https:`, `target="_blank"`, `rel="noopener noreferrer"`, nome acessível terminando em "(abre em nova aba)".
- Consultas extras ao IGDB usam `igdbQuery` com `REVALIDATE.game` e os filtros comuns (`baseFilters()`). Falha numa delas não derruba a página.
- Páginas novas: `revalidate = 21600`.

## Pontos de atenção na revisão

1. **Jogo antigo sem `release_dates`, mas com `first_release_date`.** Mostra "Lançado em …", nunca "Data a definir". Teste na Tarefa 1.
2. **Consulta da franquia ou do estúdio falha.** Só aquela fileira some, e o jogo e as outras partes aparecem. Teste na Tarefa 2.
3. **Link de loja com `http:`, `javascript:` ou loja repetida.** É ignorado. Teste na Tarefa 1.
4. **Vídeo com nome "undefined", vazio ou repetido, ou `video_id` repetido.** Vira "Vídeo" ou "Trailer 2", e o id repetido é descartado. Teste na Tarefa 1.
5. **Menu e painel do celular fechados com Esc.** O foco volta ao botão que abriu, e a rolagem é destravada. Teste na Tarefa 7.

---

### Task 1: Dados novos do jogo

**Arquivos:**
- Criar: `src/lib/catalog/detalhes.ts`
- Modificar: `src/lib/catalog/types.ts`, `src/lib/catalog/mappers.ts`, `src/lib/catalog/__tests__/fixtures/game-detail.json`, fixtures de testes que montam `GameDetail` à mão
- Testar: `src/lib/catalog/__tests__/detalhes.test.ts`, `src/lib/catalog/__tests__/mappers.test.ts`

**Interfaces:**
- Produz, em `types.ts`:
  ```ts
  export type DatePrecision = "day" | "month" | "year" | "quarter" | "tbd";
  export type ReleaseInfo = { timestamp: number | null; year: number | null; month: number | null; quarter: 1 | 2 | 3 | 4 | null; precision: DatePrecision };
  export type RatingScore = { score: number; count: number };
  export type Ratings = { critics: RatingScore | null; players: RatingScore | null };
  export type StoreId = "steam" | "epic" | "gog" | "playstation" | "xbox" | "nintendo" | "google-play" | "app-store" | "itch";
  export type StoreLink = { store: StoreId; label: string; url: string };
  export type OfficialLink = { kind: "site" | "discord"; label: string; url: string };
  export type GameVideo = { videoId: string; label: string };
  export type GameExtras = { expansions: GameSummary[]; dlcs: GameSummary[]; remakes: GameSummary[] };
  export type SeriesRef = { kind: "franchise" | "collection"; id: number };
  ```
  `GameDetail` ganha:
  - `release: ReleaseInfo`, `ratings: Ratings`, `stores: StoreLink[]`, `officialLinks: OfficialLink[]`;
  - `perspectives: string[]`, `engines: string[]`, `videos: GameVideo[]`, `extras: GameExtras`;
  - `series: SeriesRef | null`, `developerId: number | null`;
  - `franchiseGames: GameSummary[]` e `studioGames: GameSummary[]`, ambos `[]` aqui e preenchidos na Tarefa 2.

  O `videoId` atual continua até a Tarefa 5.
- Produz, em `detalhes.ts`: `mapRelease(raw): ReleaseInfo`, `mapRatings(raw): Ratings`, `mapStores(raw): StoreLink[]`, `mapOfficialLinks(raw): OfficialLink[]`, `mapPerspectives(raw): string[]`, `mapEngines(raw): string[]`, `mapVideos(raw): GameVideo[]`, `mapExtras(raw): GameExtras`, `mapSeries(raw): SeriesRef | null`, `mapDeveloperId(raw): number | null`.

- [ ] **Passo 1: Escrever os testes que devem falhar** (`detalhes.test.ts`).
  - **`mapRelease`:**
    - `first_release_date: 1645747200` com uma `release_dates` dessa data em formato 0 dá `{precision:"day", timestamp:1645747200, year:2022, month:2}`.
    - **Atenção 1:** só com `first_release_date` (sem `release_dates`), dá `precision:"day"`.
    - Sem `first_release_date`:
      - `release_dates: [{y:2027, m:11, date_format:1, date:…}]` dá `precision:"month"`, `month:11`;
      - `[{y:2027, date_format:2}]` dá `"year"`;
      - `[{y:2027, date_format:3}]` dá `"quarter"` com `quarter:1` (formatos 4, 5 e 6 dão 2, 3 e 4);
      - `[{date_format:7}]` ou nada dá `"tbd"`.
    - Com várias `release_dates` sem `first_release_date`, vale a menor `date`.
  - **`mapRatings`:**
    - `{aggregated_rating:96.9, aggregated_rating_count:10, rating:93.43, rating_count:2388}` dá `critics {97,10}`, `players {93,2388}`.
    - Contagem 0 ou nota ausente dá `null` naquele lado.
  - **`mapStores`:**
    - Tipos 23, 13 e 22 com URLs `https` voltam na ordem Steam, PlayStation Store, Xbox, com os rótulos da tabela da especificação.
    - `https://store.playstation.com/en-us/concept/1` vira `.../pt-br/concept/1`; `https://www.xbox.com/en-US/games/x` vira `.../pt-BR/games/x`; `https://www.xbox.com/en-us/games/x` vira `.../pt-br/games/x`.
    - **Atenção 3:** URL `http:` ou `javascript:` é ignorada. Dois links Steam mostram só o primeiro. Tipos 10 e 11 juntos viram uma "App Store".
    - O rótulo de 16 é "Epic Games Store", o de 24 é "Nintendo eShop" e o de 15 é "itch.io".
  - **`mapOfficialLinks`:** tipo 1 vira `{kind:"site", label:"Site oficial"}`, 18 vira `{kind:"discord", label:"Discord"}`. Tipos 3, 5 e 14 são ignorados.
  - **`mapPerspectives`:**
    - `[{id:2},{id:1},{id:99}]` dá `["Terceira pessoa","Primeira pessoa"]`.
    - Tabela: 1 Primeira pessoa, 2 Terceira pessoa, 3 Visão de cima / isométrica, 4 Visão lateral, 5 Texto, 6 Sonoro, 7 Realidade virtual.
  - **`mapEngines`:** `[{name:"RAGE"}]` dá `["RAGE"]`.
  - **`mapVideos`:**
    - Com os nomes do Elden Ring (Trailer, Gameplay Trailer, Launch Trailer, Trailer, Trailer, Gameplay Trailer, Announcement Trailer, Accolades Trailer), os rótulos saem na ordem "Anúncio", "Trailer", "Trailer 2", "Trailer 3", "Gameplay", "Gameplay 2", "Lançamento", "Elogios da crítica".
    - **Atenção 4:** "undefined" e `""` viram "Vídeo"; `video_id` repetido é descartado; no máximo 8.
    - "Gameplay Video" vira "Gameplay"; "Release Date Trailer" vira "Data de lançamento"; "Dev Diary" vira "Diário de desenvolvimento".
  - **`mapExtras`:**
    - `expansions` e `standalone_expansions` vão para `expansions`, `dlcs` para `dlcs`, e `remakes` e `remasters` para `remakes`.
    - Cada grupo vem do mais recente para o mais antigo, com até 12 itens, sem itens adultos (tema 42) e sem itens sem slug.
  - **`mapSeries`:** `franchises:[{id:8190}]` dá `{kind:"franchise", id:8190}`; só `collections:[{id:847}]` dá `{kind:"collection", id:847}`; sem nada, `null`.
  - **`mapDeveloperId`:** o primeiro `involved_companies` com `developer:true` dá o `company.id` (no GTA VI, 29); sem desenvolvedor, `null`.
  - **`mappers.test.ts`:**
    - `GAME_DETAIL_FIELDS` contém `release_dates.date_format`, `aggregated_rating_count`, `websites.type`, `franchises.id`, `collections.id`, `dlcs.slug`, `expansions.slug`, `standalone_expansions.slug`, `remakes.slug`, `remasters.slug`, `player_perspectives.id`, `game_engines.name`, `videos.name`, `involved_companies.company.id`.
    - `mapGameDetail(fixture)` preenche os novos campos, e `franchiseGames`/`studioGames` vêm `[]`.
- [ ] **Passo 2: Rodar `npx vitest run src/lib/catalog`.** Esperado: FALHA.
- [ ] **Passo 3: Implementar** as funções e os campos, e atualizar as fixtures existentes para os novos campos obrigatórios.
- [ ] **Passo 4: Rodar `npx vitest run` e `npx tsc --noEmit`.** Esperado: PASSA.
- [ ] **Passo 5: Commit.** `"feat(jogo): dados de lançamento, notas, lojas, trailers e extras"`.

### Task 2: Fileiras de franquia e de estúdio nos dados

**Arquivos:**
- Modificar: `src/lib/catalog/catalog.ts`
- Testar: `src/lib/catalog/__tests__/catalog.test.ts`

**Interfaces:**
- Consome: `GameDetail.series`, `developerId`, `extras`.
- Produz: `getJogo` preenche `franchiseGames` e `studioGames`.

- [ ] **Passo 1: Escrever os testes que devem falhar.**
  - Com `series {franchise, 8190}`:
    - a consulta a `games` contém `franchises = (8190)`, `id != <id>`, `sort first_release_date desc`, `limit 20` e os filtros comuns;
    - com `collection`, usa `collections = (847)`.
  - Com `developerId 1012`, a consulta contém `involved_companies.company = (1012) & involved_companies.developer = true`, `sort total_rating_count desc` e `limit 20`.
  - `studioGames` exclui os ids de `franchiseGames`. As duas fileiras excluem os ids dos extras.
  - **Atenção 2:** se a consulta da franquia rejeitar, `franchiseGames` é `[]`, e `studioGames` e `timeToBeat` continuam vindo (o mesmo vale ao contrário).
  - Sem `series` e sem `developerId`, não há consultas extras de jogos.
  - As três consultas extras (tempo, franquia, estúdio) começam juntas, sem esperar umas pelas outras: com `igdbQuery` simulado que só resolve depois que as três foram chamadas, `getJogo` termina.
- [ ] **Passo 2: Rodar `npx vitest run src/lib/catalog`.** Esperado: FALHA.
- [ ] **Passo 3: Implementar** com `Promise.allSettled`. As fileiras usam `GAME_SUMMARY_FIELDS` e `mapGameSummary`.
- [ ] **Passo 4: Rodar `npx vitest run`.** Esperado: PASSA.
- [ ] **Passo 5: Commit.** `"feat(jogo): fileiras da mesma franquia e do mesmo estúdio"`.

### Task 3: Lançamento, duas notas e perspectiva no painel

**Arquivos:**
- Modificar: `src/lib/catalog/detalhes.ts`, `src/app/jogo/[slug]/page.tsx`
- Criar: `src/components/RatingPills.tsx`
- Testar: `src/lib/catalog/__tests__/detalhes.test.ts`, `src/components/__tests__/RatingPills.test.tsx`, `src/app/jogo/__tests__/page.test.tsx`

**Interfaces:**
- Produz:
  - `releasePhrase(info: ReleaseInfo, now: Date): { text: string; countdown: string | null }` em `detalhes.ts`;
  - `formatCount(n: number): string`, que dá "2.388";
  - `<RatingPills ratings={Ratings} />`.

- [ ] **Passo 1: Escrever os testes que devem falhar.** Use `now = 2026-12-21T00:00:00Z`.
  - **`releasePhrase`:**
    - Dia 2022-02-25 dá `{text:"Lançado em 25 de fevereiro de 2022", countdown:null}`.
    - Dia 2027-11-19 dá `{text:"Lança em 19 de novembro de 2027", countdown:"faltam 333 dias"}`.
    - Amanhã dá `"falta 1 dia"`. Hoje conta como lançado.
    - Mês 11/2027 dá `"Previsto para novembro de 2027"`; ano 2027 dá `"Previsto para 2027"`; 1º trimestre de 2027 dá `"Previsto para o 1º trimestre de 2027"`.
    - Mês, ano ou trimestre de 2022 dá `"Lançado em 2022"`. `tbd` dá `"Data a definir"`.
  - **`RatingPills`:**
    - `critics {97,10}` e `players {93,2388}` mostram "Crítica", "97", "10 análises", "Jogadores", "93" e "2.388 avaliações". Os números da nota têm `data-tone="high"`.
    - Contagem 1 dá "1 análise" ou "1 avaliação".
    - Um lado `null` some. Os dois `null` não renderizam nada.
  - **Página:**
    - Mostra "Lançado em 25 de fevereiro de 2022 · FromSoftware" (fixture), as pílulas e "Terceira pessoa · Motor Dantelion".
    - O selo único ao lado do `h1` não existe mais. Ajuste o teste de nota atual para procurar a pílula.
- [ ] **Passo 2: Rodar os testes.** Esperado: FALHA.
- [ ] **Passo 3: Implementar.**
  - Meses em pt-BR por tabela fixa, sem `Intl`, para não depender do ICU do servidor.
  - Dias restantes = diferença entre os dias UTC.
  - O `countdown` aparece como pílula com o degradê da marca ao lado da frase.
  - A linha de perspectiva e motor fica abaixo dos gêneros, com ícone de câmera e de engrenagem.
- [ ] **Passo 4: Rodar `npx vitest run`.** Esperado: PASSA.
- [ ] **Passo 5: Commit.** `"feat(jogo): lançamento com contagem, duas notas e perspectiva"`.

### Task 4: Onde comprar, compartilhar e prévia

**Arquivos:**
- Criar: `src/components/StoreLinks.tsx`, `src/components/ShareButton.tsx` (`"use client"`), `src/lib/catalog/preview.ts`
- Modificar: `src/app/jogo/[slug]/page.tsx`
- Testar: `src/components/__tests__/StoreLinks.test.tsx`, `src/components/__tests__/ShareButton.test.tsx`, `src/lib/catalog/__tests__/preview.test.ts`, `src/app/jogo/__tests__/page.test.tsx`

**Interfaces:**
- Produz:
  - `<StoreLinks stores={StoreLink[]} officialLinks={OfficialLink[]} />`, uma seção com `h2` "Onde comprar";
  - `<ShareButton title={string} />`;
  - `previewDescription(summary: string | null, name: string): string` em `preview.ts`.

- [ ] **Passo 1: Escrever os testes que devem falhar.**
  - **`StoreLinks`:**
    - Cada loja é um link com nome "Steam (abre em nova aba)", `href` da loja, `target="_blank"` e `rel="noopener noreferrer"`.
    - Os oficiais aparecem como "Site oficial (abre em nova aba)" e "Discord (abre em nova aba)".
    - Sem nada, não renderiza nada.
  - **`ShareButton`:**
    - Com `navigator.share` simulado, o clique chama `share({title, url: location.href})`.
    - Sem `share`, chama `navigator.clipboard.writeText(location.href)` e mostra "Link copiado!" num `role="status"`, que some depois de 2000 ms (timers falsos).
    - Se `share` rejeitar com `AbortError`, nada é mostrado e nenhum erro sobe.
  - **`previewDescription`:**
    - Um texto de 300 caracteres é cortado em até 200, na última palavra inteira, terminando em "…".
    - Texto curto fica igual.
    - `null` dá `"Veja notas, plataformas e onde jogar Elden Ring no GameSite."`.
  - **`generateMetadata`:**
    - Com o jogo e a tradução simulada, devolve `openGraph.title` = "Elden Ring — GameSite", `openGraph.images[0].url` = `heroUrl`, `openGraph.description` = o resumo traduzido e `twitter.card` = "summary_large_image".
    - Sem `heroUrl`, usa `coverUrl`.
    - O teste atual "se o IGDB falhar, usa um título neutro" continua passando.
- [ ] **Passo 2: Rodar os testes.** Esperado: FALHA.
- [ ] **Passo 3: Implementar.**
  - Os ícones das lojas são desenhos próprios.
  - A seção fica logo abaixo do painel. O `ShareButton` fica no painel, embaixo do resumo.
  - `generateMetadata` chama `traduzirResumo` quando há resumo. O cache é o mesmo da página.
- [ ] **Passo 4: Rodar `npx vitest run`.** Esperado: PASSA.
- [ ] **Passo 5: Commit.** `"feat(jogo): onde comprar, compartilhar e prévia"`.

### Task 5: Trailers, extras e fileiras na página

**Arquivos:**
- Criar: `src/components/VideoTabs.tsx` (`"use client"`), `src/components/GameExtras.tsx`
- Modificar: `src/app/jogo/[slug]/page.tsx`, `src/lib/catalog/types.ts` e `mappers.ts` (remover `videoId`)
- Testar: `src/components/__tests__/VideoTabs.test.tsx`, `src/components/__tests__/GameExtras.test.tsx`, `src/app/jogo/__tests__/page.test.tsx`

**Interfaces:**
- Consome: `GameVideo`, `GameExtras`, `franchiseGames`, `studioGames`, `developer`.
- Produz: `<VideoTabs videos={GameVideo[]} gameName={string} />` e `<GameExtras extras={GameExtras} />`.

- [ ] **Passo 1: Escrever os testes que devem falhar.**
  - **`VideoTabs`:**
    - Com 3 vídeos, há um `tablist` com 3 `tab`, e o 1º tem `aria-selected="true"`.
    - O painel mostra a miniatura `https://i.ytimg.com/vi/<id>/hqdefault.jpg` e um botão "Assistir: Anúncio", e não há `iframe`.
    - Clicar no botão cria o `iframe` com `src` `https://www.youtube-nocookie.com/embed/<id>?autoplay=1` e `title` "Elden Ring: Anúncio".
    - Clicar na aba 2 volta para a miniatura do vídeo 2.
    - `ArrowRight` na aba ativa move para a próxima, e `ArrowLeft` na primeira vai para a última.
    - Com 1 vídeo, não há `tablist`. Com 0, não renderiza nada.
  - **`GameExtras`:**
    - Com expansões e DLCs, há uma seção com `h2` "Expansões e conteúdo extra" e os subtítulos "Expansões" e "DLCs", sem "Remakes e remasterizações".
    - Cada item é um link para `/jogo/<slug>` com o nome e o ano.
    - Tudo vazio não renderiza nada.
  - **Página:**
    - A seção se chama "Trailers e imagens".
    - Existem as fileiras "Da mesma franquia" e "Mais da FromSoftware" quando há jogos, e elas somem quando as listas estão vazias.
    - A ordem dos `h2` segue a da especificação.
- [ ] **Passo 2: Rodar os testes.** Esperado: FALHA.
- [ ] **Passo 3: Implementar.**
  - Remova `videoId` de `GameDetail` (e da fixture) e troque o `iframe` único da página por `VideoTabs`.
  - A ordem dos `h2` na página: "Onde comprar", os 4 cartões, "Trailers e imagens", "Expansões e conteúdo extra", "Da mesma franquia", "Mais da {estúdio}", "Se você curtiu este, experimente".
- [ ] **Passo 4: Rodar `npx vitest run`.** Esperado: PASSA.
- [ ] **Passo 5: Commit.** `"feat(jogo): trailers com abas, extras e fileiras de franquia e estúdio"`.

### Task 6: Páginas Em alta, Lançamentos e Todos os estilos

**Arquivos:**
- Modificar: `src/lib/catalog/catalog.ts`, `src/components/GameCard.tsx` (texto opcional no lugar do ano)
- Criar: `src/app/em-alta/page.tsx` e `loading.tsx`, `src/app/lancamentos/page.tsx` e `loading.tsx`, `src/app/estilos/page.tsx`
- Testar: `src/lib/catalog/__tests__/catalog.test.ts`, `src/app/em-alta/__tests__/page.test.tsx`, `src/app/lancamentos/__tests__/page.test.tsx`, `src/app/estilos/__tests__/page.test.tsx`, `src/components/__tests__/Skeletons.test.tsx`

**Interfaces:**
- Consome: `getEmAlta`, `rankedGames`, `releasePhrase`, `STYLES`, `HOME_STYLE_SLUGS`.
- Produz:
  - `getAcabaramDeSair(limit = 24, now = new Date()): Promise<GameSummary[]>`, pelo ranking de popularidade com a janela `first_release_date >= now-30d & <= now`;
  - `getEmBreve(limit = 24, now = new Date()): Promise<UpcomingGame[]>`, com `UpcomingGame = GameSummary & { release: ReleaseInfo }`;
  - `GameCard` aceita `subtitle?: string`, que substitui a linha "gênero · ano".

- [ ] **Passo 1: Escrever os testes que devem falhar.**
  - **`getEmBreve`:**
    - A consulta contém `first_release_date > <hoje>`, `first_release_date <= <hoje+180d>`, `sort hypes desc`, `limit 24` e os filtros comuns, e pede os campos de `release_dates`.
  - **`getAcabaramDeSair`:** usa a janela de 30 dias, com os dois limites no corpo da consulta.
  - **`/em-alta`:**
    - `h1` "Em alta agora" e a frase da especificação.
    - Com 3 jogos, cards numerados "1º lugar", "2º lugar" e "3º lugar". Pede `getEmAlta(50)`.
    - Se falhar, lança erro (cai na página de erro).
  - **`/lancamentos`:**
    - `h2` "Acabaram de sair" e "Em breve".
    - O card de "Em breve" mostra a frase de lançamento (por exemplo "Lança em 19 de novembro de 2027 · faltam 333 dias") no lugar do ano.
    - Seção vazia mostra "Nenhum jogo por aqui agora.".
    - Se uma consulta rejeitar, só aquela seção mostra "Não foi possível carregar agora.".
  - **`/estilos`:**
    - `h1` "Todos os estilos" e as seções "Gêneros", "Temas" e "Estilos".
    - O total de links `/estilo/<slug>` é igual a `STYLES.length`.
    - Estilo com descrição mostra a descrição; sem, mostra o tipo.
  - **Esqueletos:** os `loading.tsx` de `/em-alta` e `/lancamentos` têm um único `status` "Carregando".
- [ ] **Passo 2: Rodar os testes.** Esperado: FALHA.
- [ ] **Passo 3: Implementar.**
  - Em "Em breve", o `subtitle` é `text` + (" · " + `countdown`, se houver). `now` vem de `new Date()` na página.
  - `/estilos` é estático, com ordem alfabética pt-BR (`localeCompare("pt-BR")`).
- [ ] **Passo 4: Rodar `npx vitest run`.** Esperado: PASSA.
- [ ] **Passo 5: Commit.** `"feat(site): páginas Em alta, Lançamentos e Todos os estilos"`.

### Task 7: Menu de navegação

**Arquivos:**
- Criar: `src/components/MainNav.tsx` (`"use client"`, links + painel "Estilos"), `src/components/MobileMenu.tsx` (`"use client"`)
- Modificar: `src/components/Header.tsx`
- Testar: `src/components/__tests__/Header.test.tsx`, `src/components/__tests__/MainNav.test.tsx`, `src/components/__tests__/MobileMenu.test.tsx`

**Interfaces:**
- Consome: `STYLES`, `HOME_STYLE_SLUGS`, `getStyle`, `usePathname` de `next/navigation`.
- Produz: `<MainNav />` e `<MobileMenu />`, sem props (os dados de estilos vêm de `styles.ts`).

- [ ] **Passo 1: Escrever os testes que devem falhar** (mocke `usePathname`).
  - **`Header`:**
    - Existe `nav` "Principal" com os links "Início" (`/`), "Em alta" (`/em-alta`) e "Lançamentos" (`/lancamentos`) e o botão "Estilos".
    - A antiga `nav` "Estilos" com 6 atalhos não existe mais. Substitua o teste atual.
  - **Destaque:**
    - Em `/em-alta`, o link "Em alta" tem `aria-current="page"`.
    - Em `/estilo/rpg` e em `/estilos`, o botão "Estilos" ganha `data-active="true"`.
  - **Painel "Estilos":**
    - O clique abre: `aria-expanded="true"`, e o painel tem "Populares" com os 6 de `HOME_STYLE_SLUGS`, as colunas "Gêneros", "Temas" e "Estilos" (em ordem alfabética, com o total de links de estilo igual a `STYLES.length` + 6 populares) e o link "Ver todos os estilos" para `/estilos`.
    - **Atenção 5:** Esc fecha e devolve o foco ao botão. Clique fora fecha. Clicar num link fecha.
  - **`MobileMenu`:**
    - O botão "Abrir menu" abre um `dialog` "Menu" com Início, Em alta, Lançamentos, Todos os estilos e os 6 populares, e trava `body.style.overflow`.
    - **Atenção 5:** Esc fecha, destrava a rolagem e devolve o foco ao botão. O botão "Fechar menu" e o clique num link também fecham.
- [ ] **Passo 2: Rodar os testes.** Esperado: FALHA.
- [ ] **Passo 3: Implementar.**
  - No computador (`md+`), o cabeçalho tem logo, `MainNav` e busca. No celular, logo, busca e `MobileMenu`.
  - O painel "Estilos" fica `absolute`, em vidro, com 3 colunas a partir de `md`.
  - O item ativo do menu é sublinhado com `.bg-brand-gradient`.
- [ ] **Passo 4: Rodar `npx vitest run`, `npx eslint src`, `npx tsc --noEmit` e `npm run build`.** Esperado: tudo sem erros.
- [ ] **Passo 5: Commit.** `"feat(site): menu de navegação com estilos"`.

## Conferência final

- Com o servidor em `:3000`, abra estas páginas e confira:
  - `/jogo/elden-ring`: notas, lojas, trailers com abas, expansões, franquia e estúdio;
  - `/jogo/grand-theft-auto-vi`: "Lançado em 19 de novembro de 2026", Rockstar;
  - um jogo futuro de `/lancamentos`: a contagem;
  - `/em-alta`, `/lancamentos` e `/estilos`;
  - o menu e o painel "Estilos" no computador, e o painel lateral com a janela estreita.
- Confira que nenhuma página dá erro no log do servidor.
