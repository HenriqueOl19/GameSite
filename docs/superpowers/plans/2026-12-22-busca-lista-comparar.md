# Busca com filtros, Minha lista e Comparar — Plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Objetivo:** criar a busca com filtros combinados (`/busca`), a Minha lista guardada no navegador (`/minha-lista`) e a comparação de 2 ou 3 jogos (barra no rodapé + `/comparar`).

**Arquitetura:**
- Os filtros são lidos da URL por funções puras. A consulta ao IGDB é montada no servidor, com cache.
- A Minha lista e a seleção para comparar vivem no `localStorage`. Cada uma usa um "store" pequeno com `useSyncExternalStore` e três estados (não lido, vazio, com itens).
- Os botões dos cards ficam **ao lado** do link do card, nunca dentro dele.

**Tecnologias:** Next.js 16 (App Router, `cacheComponents: false`), React 19, Tailwind 4, Vitest + Testing Library.

**Especificação:** `docs/superpowers/specs/2026-12-22-busca-lista-comparar-design.md`

## Restrições globais

- Nenhuma dependência nova. Interface em pt-BR. Ícones em SVG próprios. Tudo pelo teclado.
- IGDB: consultas por `igdbQuery`, sempre com `baseFilters()`. Uso não comercial.
- O HTML do servidor e a primeira renderização no navegador mostram o estado "não salvo / não comparando"; o navegador atualiza depois de ler o `localStorage`.
- Chaves do `localStorage`: `gamesite:lista` e `gamesite:comparar`, ambas com `v: 1`. Comparação com no máximo 3 jogos.
- Ids de classificação do ClassInd no IGDB (`age_ratings.rating_category`): 28 = L, 29 = 10, 30 = 12, 31 = 14, 32 = 16, 33 = 18. Português: `language_supports.language = 21`.

## Pontos de atenção na revisão

1. **`localStorage` com JSON inválido, versão desconhecida ou que lança erro (modo privado).** A lista conta como vazia e nada quebra. Teste na Tarefa 3.
2. **4º clique em "Comparar" com 3 jogos já escolhidos.** O jogo não entra, e a barra mostra o aviso num `role="status"`. Teste nas Tarefas 3 e 5.
3. **`/comparar` com slugs inválidos, repetidos ou mais de 3.** Os inválidos e repetidos são ignorados, o limite é 3, e com menos de 2 jogos válidos aparece a mensagem. Teste na Tarefa 6.
4. **Busca com texto e uma ordem escolhida.** A consulta não usa `sort` (o IGDB recusa `search` com `sort`), e a página avisa que a ordem é por relevância. Teste nas Tarefas 1 e 2.
5. **Renderização no servidor dos botões do card.** O HTML sai sem estado salvo, sem diferença entre servidor e navegador. Teste na Tarefa 4 (`renderToString`).

---

### Task 1: Filtros da busca e consulta ao IGDB

**Arquivos:**
- Criar: `src/lib/catalog/filtros.ts`
- Modificar: `src/lib/catalog/catalog.ts`
- Testar: `src/lib/catalog/__tests__/filtros.test.ts`, `src/lib/catalog/__tests__/catalog.test.ts`

**Interfaces:**
- Produz:
  - `type SearchSort = "populares" | "nota" | "recentes"`
  - `type SearchFilters = { q: string; platform: PlatformFamily | null; style: Style | null; from: number | null; to: number | null; minRating: 60 | 70 | 80 | 90 | null; portuguese: boolean; maxAge: ClassInd | null; sort: SearchSort; page: number }`
  - `parseFilters(params: Record<string, string | string[] | undefined>, now?: Date): SearchFilters`
  - `filtersToParams(f: SearchFilters, overrides?: Partial<SearchFilters>): string`, que devolve a query string sem `?`, omite os valores padrão e sempre zera `pagina` quando `overrides` não a inclui
  - `filtersWhere(f: SearchFilters, now?: Date): string`, as condições sem `baseFilters()`
  - em `catalog.ts`: `explorarJogos(f: SearchFilters, now?: Date): Promise<{ games: GameSummary[]; hasMore: boolean }>`

- [ ] **Passo 1: testes que devem falhar.**
  - `parseFilters`:
    - `{}` devolve todos os campos padrão (`q: ""`, `sort: "populares"`, `page: 1`, o resto `null` ou `false`).
    - `{ q: " zelda ", plataforma: "celular", estilo: "rpg", de: "2020", ate: "2024", nota: "80", pt: "1", classificacao: "12", ordem: "nota", pagina: "2" }` é lido corretamente (`platform: "mobile"`, `style.slug: "rpg"`, `maxAge: "12"`).
    - Valores inválidos viram o padrão: `plataforma: "atari"`, `nota: "75"`, `classificacao: "13"`, `de: "abc"`, `de: "1970"`, `ate: "3000"`, `pagina: "0"` e `ordem: "x"`.
    - `de > ate` faz os dois trocarem de lugar.
    - Os limites de ano vão de 1980 a `ano atual + 2`.
  - `filtersWhere`:
    - Com tudo ligado, contém:
      - `platforms.platform_family = 5`
      - o `styleWhereClause` do estilo
      - `first_release_date >= 1577836800` (1º de janeiro de 2020, UTC)
      - `first_release_date < 1735689600` (1º de janeiro de 2025)
      - `total_rating >= 80`
      - `language_supports.language = 21`
      - `age_ratings.rating_category = (28,29,30)` para `maxAge: "12"`
    - Vazio dá `""`.
  - `filtersToParams`:
    - Os padrões são omitidos.
    - `overrides: { platform: null }` tira só a plataforma.
    - `pagina` só aparece quando é maior que 1.
  - `explorarJogos`:
    - Sem texto, a consulta tem `where <filtros> & <baseFilters>`, `sort total_rating_count desc`, `limit 31` e `offset 30*(page-1)`.
    - `sort: "nota"` usa `sort total_rating desc` e `total_rating_count >= 5`.
    - `sort: "recentes"` usa `sort first_release_date desc` e `first_release_date <= <releasedBy(now)>`.
    - Com texto, usa `search "zelda";` e **não** tem `sort`.
    - Com 31 resultados, devolve 30 e `hasMore: true`.
    - O cache é `{ revalidate: 3600 }`.
- [ ] **Passo 2: rodar.** Esperado: FALHA.
- [ ] **Passo 3: implementar.** O ano usa `Date.UTC`. O texto passa por `escapeApicalypse`.
- [ ] **Passo 4: `npx vitest run`.** Esperado: PASSA.
- [ ] **Passo 5: commit** `"feat(busca): filtros combinados e consulta ao IGDB"`.

### Task 2: Página `/busca` com formulário

**Arquivos:**
- Modificar: `src/app/busca/page.tsx`
- Criar: `src/components/SearchFiltersForm.tsx` (Server Component, `<form method="get" action="/busca">`)
- Testar: `src/app/busca/__tests__/page.test.tsx` (substitui o atual, mantendo os casos de estilos encontrados e de falha)

**Interfaces:**
- Consome: `parseFilters`, `filtersToParams` e `explorarJogos` (Tarefa 1); `searchStyles`, `STYLES`, `GameGrid`.

- [ ] **Passo 1: testes que devem falhar.**
  - Sem parâmetros: `h1` "Buscar jogos", o formulário (`role="search"`, nome "Filtros da busca") e a grade com os resultados de `explorarJogos`.
  - Com `q=zelda`:
    - `h1` "Resultados para "zelda"".
    - O seletor de ordem está desativado, com o texto "Com texto, a ordem é por relevância".
  - Cada campo do formulário vem preenchido com os valores da URL:
    - o texto, o `select` "Plataforma" com "nintendo" e o `select` "Estilo" com "rpg";
    - os campos "Ano de" e "Ano até";
    - o `select` "Nota mínima", a caixa "Com português (interface, legenda ou áudio)" marcada, o `select` "Classificação até" e o `select` "Ordenar".
  - Filtros ativos:
    - Aparecem como links "Remover filtro: Nintendo", e o `href` é o link sem `plataforma`.
    - O link "Limpar filtros" aponta para `/busca`.
  - Com `hasMore`, aparece "Carregar mais", com `href` contendo `pagina=2` e os demais filtros.
  - Se `explorarJogos` rejeitar, aparece "Não foi possível carregar os jogos agora.", e o formulário continua na página.
  - Sem resultados: "Nenhum jogo encontrado com esses filtros.".
- [ ] **Passo 2: rodar.** Esperado: FALHA.
- [ ] **Passo 3: implementar.**
  - O formulário funciona sem JavaScript.
  - No computador, os campos ficam em grade de 4 colunas; no celular, empilhados.
  - O `select` de estilo usa `optgroup` "Gêneros", "Temas" e "Estilos", em ordem alfabética pt-BR.
- [ ] **Passo 4: `npx vitest run`, `tsc`, `eslint`.** Esperado: PASSA.
- [ ] **Passo 5: commit** `"feat(busca): página com filtros, etiquetas e paginação"`.

### Task 3: Stores no navegador (lista e comparar)

**Arquivos:**
- Criar: `src/lib/browser/localStore.ts`, `src/lib/browser/lista.ts`, `src/lib/browser/comparar.ts`
- Testar: `src/lib/browser/__tests__/lista.test.ts`, `src/lib/browser/__tests__/comparar.test.ts`

**Interfaces:**
- Produz:
  - `createLocalStore<T>(key: string, parse: (raw: unknown) => T | null, empty: T)`, que devolve:
    - `{ get(): T | null` (null = não lido)
    - `set(next: T): void`
    - `subscribe(cb): () => void`
    - `useValue(): T | null }`
  - Comportamento do store:
    - Usa `useSyncExternalStore`, com `getServerSnapshot` devolvendo `null`.
    - Escuta o evento `storage` para sincronizar entre abas.
    - Se o `localStorage` lançar erro, guarda só em memória.
  - `lista.ts`:
    - `type ListStatus = "quero" | "jogando" | "zerei"`
    - `type ListItem = GameSummary & { status: ListStatus; addedAt: number }`
    - `listStore`
    - `saveToList(game: GameSummary, status: ListStatus): void`
    - `removeFromList(slug: string): void`
    - `useList(): Record<string, ListItem> | null`
    - `useListItem(slug): ListItem | null | undefined` (undefined = não lido)
    - `LIST_STATUS_LABEL: Record<ListStatus, string>` = `{ quero: "Quero jogar", jogando: "Jogando", zerei: "Zerei" }`
  - `comparar.ts`:
    - `type CompareItem = Pick<GameSummary, "id" | "slug" | "name" | "coverUrl">`
    - `MAX_COMPARE = 3`
    - `toggleCompare(game: CompareItem): "added" | "removed" | "full"`
    - `removeFromCompare(slug)`, `clearCompare()`, `setCompare(items: CompareItem[])`
    - `useCompare(): CompareItem[] | null`

- [ ] **Passo 1: testes que devem falhar.**
  - Lista:
    - Salvar grava `{ v: 1, jogos: { "elden-ring": { …GameSummary, status: "quero", addedAt } } }` em `gamesite:lista`.
    - Salvar de novo com outro status troca o status e mantém o `addedAt`.
    - Remover tira o jogo.
    - JSON inválido ou `{ v: 2 }` conta como lista vazia, `{}`.
    - Um item sem `slug` ou com status desconhecido é descartado.
    - Um `localStorage` cujo `getItem` e `setItem` lançam erro não quebra, e o valor fica em memória.
    - Um evento `storage` de outra aba atualiza o valor lido.
  - Comparar:
    - `toggleCompare` adiciona até 3, na ordem.
    - O 4º devolve `"full"` e não altera nada.
    - Repetir um jogo já presente devolve `"removed"`.
    - `setCompare` corta em 3 e tira repetidos.
    - Dados inválidos contam como lista vazia, `[]`.
  - Hook: `renderHook(useList)` devolve `null` com `getServerSnapshot` (testado via `renderToString` de um componente que mostra `"nao-lido"`), e devolve o valor depois de montar.
- [ ] **Passo 2: rodar.** Esperado: FALHA.
- [ ] **Passo 3: implementar.**
- [ ] **Passo 4: `npx vitest run`.** Esperado: PASSA.
- [ ] **Passo 5: commit** `"feat(lista): stores da lista e da comparação no navegador"`.

### Task 4: Botões de salvar e comparar (cards e página do jogo)

**Arquivos:**
- Criar: `src/components/CardActions.tsx` (`"use client"`), `src/components/SaveToListButton.tsx` (`"use client"`), `src/components/CompareButton.tsx` (`"use client"`)
- Modificar: `src/components/GameCard.tsx` (raiz `div relative` com o `Link` e `CardActions` como irmãos), `src/app/jogo/[slug]/page.tsx` (botões ao lado de "Compartilhar")
- Testar: `src/components/__tests__/CardActions.test.tsx`, `src/components/__tests__/SaveToListButton.test.tsx`, `src/components/__tests__/GameCard.test.tsx`, `src/app/jogo/__tests__/page.test.tsx`

**Interfaces:**
- Consome: a Tarefa 3.
- Produz: `<CardActions game={GameSummary} />`, `<SaveToListButton game={GameSummary} />` e `<CompareButton game={CompareItem} variant="pill" | "icon" />`.

- [ ] **Passo 1: testes que devem falhar.**
  - `CardActions`:
    - Botões "Salvar Elden Ring na lista" e "Comparar Elden Ring".
    - Clicar em salvar grava "quero", e o nome muda para "Remover Elden Ring da lista".
    - Clicar em comparar adiciona, e o nome muda para "Tirar Elden Ring da comparação".
    - Com 3 jogos já escolhidos, o clique não adiciona.
    - Os botões **não** estão dentro do `<a>` do card: `link.contains(button) === false`.
    - `renderToString(<CardActions …/>)` contém "Salvar Elden Ring na lista" mesmo com o jogo salvo no `localStorage` (o servidor não lê).
  - `SaveToListButton`:
    - O botão "Salvar na lista" abre um menu com os itens "Quero jogar", "Jogando" e "Zerei".
    - Escolher "Jogando" salva e fecha o menu, e o botão passa a mostrar "Jogando".
    - Com o jogo salvo, o menu tem "Remover da lista".
    - Esc fecha o menu e devolve o foco ao botão.
  - Página do jogo: mostra "Salvar na lista" e "Comparar" ao lado de "Compartilhar".
  - `GameCard`: os testes antigos continuam passando. O `aria-label` do ranking e o selo continuam iguais.
- [ ] **Passo 2: rodar.** Esperado: FALHA.
- [ ] **Passo 3: implementar.**
  - No card, os botões são redondos (32 px), no canto superior esquerdo da capa, empilhados.
  - Eles aparecem ao passar o mouse ou focar (`group-hover`, `focus-within`), e ficam sempre visíveis em `@media (hover: none)` e quando o jogo está salvo ou escolhido.
  - Com rank, os botões ficam alinhados à capa (coluna 2), não ao número.
- [ ] **Passo 4: `npx vitest run`, `tsc`, `eslint`.** Esperado: PASSA.
- [ ] **Passo 5: commit** `"feat(lista): botões de salvar e comparar nos cards e na página do jogo"`.

### Task 5: Barra de comparação, página Minha lista e item no menu

**Arquivos:**
- Criar: `src/components/CompareBar.tsx` (`"use client"`), `src/app/minha-lista/page.tsx` (estática), `src/components/MyList.tsx` (`"use client"`)
- Modificar: `src/app/layout.tsx` (inclui `<CompareBar />`), `src/components/navLinks.ts`, `src/components/MainNav.tsx`, `src/components/MobileMenu.tsx`
- Testar: `src/components/__tests__/CompareBar.test.tsx`, `src/components/__tests__/MyList.test.tsx`, `src/components/__tests__/MainNav.test.tsx`, `src/components/__tests__/MobileMenu.test.tsx`

**Interfaces:**
- Consome: as Tarefas 3 e 4, e `usePathname`.

- [ ] **Passo 1: testes que devem falhar.**
  - `CompareBar`:
    - Com 0 jogos, ou em `/comparar`, não renderiza.
    - Com 1 jogo: a região "Comparação" mostra a miniatura, o botão "Tirar Elden Ring da comparação", o texto "Escolha mais 1 jogo para comparar" e o "Comparar agora" desativado (`aria-disabled`).
    - Com 2 jogos, "Comparar agora" é um link para `/comparar?jogos=elden-ring,hades`.
    - "Limpar" esvazia a seleção.
    - Depois de um `toggleCompare` que devolve `"full"`, disparado por `CardActions`, o `role="status"` mostra "Você já escolheu 3 jogos. Tire um para adicionar outro.".
  - `MyList`:
    - Não lido: um esqueleto `role="status"` "Carregando sua lista", sem o texto de lista vazia.
    - Vazia: "Sua lista está vazia. Use o ♡ nos jogos para salvar." e um link "Ver jogos em alta" para `/em-alta`.
    - Com itens:
      - As abas são "Todos (3)", "Quero jogar (1)", "Jogando (1)" e "Zerei (1)", com `role="tab"`.
      - Clicar em "Zerei (1)" filtra a grade.
      - O seletor "Situação de Hades" troca o status.
      - "Remover Hades da lista" remove o jogo.
    - A nota "A lista fica salva neste navegador. Em outro aparelho, a lista é outra." aparece.
  - Menu:
    - `MainNav` e `MobileMenu` têm o link "Minha lista" para `/minha-lista`.
    - Com 2 jogos salvos, o selo mostra "2", com o nome acessível "Minha lista, 2 jogos".
    - Sem leitura, não há selo.
- [ ] **Passo 2: rodar.** Esperado: FALHA.
- [ ] **Passo 3: implementar.**
  - A barra fica `fixed bottom-0`, em vidro escuro, com `z-40`.
  - Quando ela está visível, o `body` ganha um espaço embaixo, por uma classe aplicada via efeito.
  - Os lugares vazios são tracejados até 3.
- [ ] **Passo 4: `npx vitest run`, `tsc`, `eslint`.** Esperado: PASSA.
- [ ] **Passo 5: commit** `"feat(lista): barra de comparação, página Minha lista e item no menu"`.

### Task 6: Página `/comparar`

**Arquivos:**
- Criar: `src/lib/catalog/comparar.ts` (funções puras), `src/app/comparar/page.tsx`, `src/components/CompareSync.tsx` (`"use client"`; ajusta a seleção salva para os slugs da URL)
- Testar: `src/lib/catalog/__tests__/comparar.test.ts`, `src/app/comparar/__tests__/page.test.tsx`

**Interfaces:**
- Consome: `getJogo`, `mapPortuguese`/`PortugueseSupport`, `formatHours`, `releasePhrase`, `PlatformIcon` e `setCompare` (Tarefa 3).
- Produz:
  - `parseCompareSlugs(v: string | string[] | undefined): string[]`, que separa por vírgula, tira espaços, vazios e repetidos e limita a 3.
  - `portugueseRank(p: PortugueseSupport): number`, com a ordem: pt-BR com áudio 4 > pt-BR com legenda 3 > pt-BR só interface 2 > pt-PT 1 > nenhum 0.
  - `compareHighlights(games: GameDetail[]): Record<"critics" | "players" | "time" | "platforms" | "portuguese", Set<number>>`, que devolve os ids destacados em cada linha.

- [ ] **Passo 1: testes que devem falhar.**
  - `parseCompareSlugs("a, b,,a,c,d")` dá `["a","b","c"]`. `undefined` dá `[]`.
  - `compareHighlights`:
    - A maior nota de crítica e de jogadores é destacada; empates destacam todos; uma nota ausente nunca é destacada.
    - O menor tempo (`timeToBeat.normally`) é destacado.
    - "Mais plataformas" conta as famílias com `available: true`; empates destacam todos.
    - O melhor `portugueseRank` é destacado, e rank 0 nunca.
  - Página:
    - Com `jogos=elden-ring,hades`, chama `getJogo` duas vezes e mostra a tabela, com uma coluna por jogo e os nomes como links.
    - As linhas são "Nota da crítica", "Nota dos jogadores", "Lançamento", "Estúdio", "Plataformas", "Português", "Classificação", "Tempo para zerar", "Modos de jogo" e "Estilos".
    - A célula destacada tem o texto "Maior nota" (ou "Mais curto", "Mais plataformas", "Melhor em português").
    - O link "Tirar Hades" leva a `/comparar?jogos=elden-ring`.
    - Um slug inexistente (`getJogo` devolve null) é ignorado.
    - Com menos de 2 jogos válidos, aparece "Escolha pelo menos 2 jogos para comparar. Use o botão ⚖ nos cards." e um link para `/em-alta`.
    - O título da aba é "Comparar: Elden Ring × Hades — GameSite".
    - Se `getJogo` rejeitar para um jogo, aquele jogo é ignorado e a página não quebra.
- [ ] **Passo 2: rodar.** Esperado: FALHA.
- [ ] **Passo 3: implementar.**
  - Os dados vêm do servidor.
  - A tabela usa `<table>` com `<th scope="row">` e rola na horizontal, com a 1ª coluna `sticky left-0`.
  - O cabeçalho de cada coluna tem a capa, o nome, o `SaveToListButton` compacto e "Tirar".
  - `CompareSync` chama `setCompare` com os jogos válidos.
  - `revalidate = 86400` não se aplica, porque a página usa `searchParams` (é dinâmica).
- [ ] **Passo 4: `npx vitest run`, `tsc`, `eslint` e `npm run build`.** Esperado: tudo sem erros.
- [ ] **Passo 5: commit** `"feat(comparar): página de comparação lado a lado"`.

## Conferência final

- No servidor `:3000`:
  - `/busca?plataforma=nintendo&estilo=rpg&nota=80&pt=1` traz resultados, e as etiquetas removem filtros;
  - `/busca?q=zelda` usa relevância;
  - salvar 2 jogos pelos cards faz o selo do menu mostrar 2, e eles aparecem na `/minha-lista`;
  - comparar 3 jogos mostra a barra, e um 4º mostra o aviso;
  - "Comparar agora" abre a tabela com os destaques;
  - no modo celular, a barra não cobre o conteúdo e a tabela rola.
- Nenhum erro no log do servidor.
