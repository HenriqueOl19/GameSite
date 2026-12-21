# Ficha completa do jogo — Plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Objetivo:** a página do jogo passa a mostrar resumo em português, plataformas com ícones, "tem em português?", classificação indicativa, tempo para zerar e modos de jogo. Os cards ganham ícones de plataforma.

**Arquitetura:** funções puras em `src/lib/catalog/` transformam os campos crus do IGDB em tipos prontos (`platforms.ts`, `ficha.ts`), e `mapGameDetail`/`mapGameSummary` as chamam. O tempo para zerar é uma consulta extra dentro de `getJogo`. A tradução fica em `src/lib/translate/deepl.ts`, com `unstable_cache` próprio, e é chamada por um Server Component do resumo dentro de `Suspense`.

**Tecnologias:** Next.js 16 (App Router, `cacheComponents: false`), React 19, Tailwind 4, Vitest + Testing Library.

**Especificação:** `docs/superpowers/specs/2026-12-21-ficha-do-jogo-design.md`

## Restrições globais

- Nenhuma dependência nova no `package.json`.
- Chave do DeepL só em `process.env.DEEPL_API_KEY`. Nunca no código, em testes com valor real nem no Git.
- DeepL: `POST https://api-free.deepl.com/v2/translate`, cabeçalho `Authorization: DeepL-Auth-Key <chave>`, `source_lang=EN`, `target_lang=PT-BR`, tempo-limite de **4 s**. Cache da tradução: **2.592.000 s** (30 dias), com chave pelo texto original. Falhas não são guardadas.
- Textos fixos: "Traduzido automaticamente pelo DeepL", "Resumo original em inglês", "Sem informação de idiomas", "Sem português", "Só em português de Portugal", "Também em:", "Disponível em:", "não disponível", "Com base em N jogadores", "menos de 1 h", "Livre para todos os públicos", "Não recomendado para menores de N anos".
- Ordem das famílias: PC, PlayStation, Xbox, Nintendo, Celular. PC = plataformas 6 (Windows), 14 (Mac) e 3 (Linux). Celular = 34 (Android) e 39 (iOS). PlayStation/Xbox/Nintendo = `platform_family` 1/2/5.
- Cores das famílias: PlayStation `#2563eb`, Xbox `#16a34a`, Nintendo `#e11d48`, PC `#22d3ee`, Celular `#a78bfa`.
- Cores da ClassInd: L `#0c9447`, 10 `#0f7dc2`, 12 `#f8c411` (texto escuro), 14 `#e67824`, 16 `#db2827`, 18 `#1d1815` (borda clara).
- Modos: 1 Um jogador, 2 Multiplayer, 3 Cooperativo, 4 Tela dividida, 5 MMO, 6 Battle royale.
- Sem dado, a parte some, ou mostra "sem informação" no caso do idioma. Nunca afirmar o que o IGDB não sabe.
- Ícones em SVG inline, desenhos próprios (nada de copiar logotipos). Interface em pt-BR. Tudo acessível pelo teclado e por leitores de tela.

## Pontos de atenção na revisão

1. **Jogo sem nenhum `language_supports`.** Mostra "Sem informação de idiomas", nunca "Sem português". Teste na Tarefa 1.
2. **DeepL fora do ar, lento (> 4 s) ou com limite esgotado (456).** Mostra o inglês com "Resumo original em inglês", a página não quebra e a falha não fica guardada no cache. Teste na Tarefa 5.
3. **Sem `DEEPL_API_KEY`.** Nenhuma chamada ao DeepL e resumo em inglês. Teste na Tarefa 5.
4. **Consulta de tempo para zerar falha ou não tem registro.** A página aparece normalmente, sem essa parte. Teste na Tarefa 2.
5. **Jogo só com plataformas antigas** (Mega Drive). Sem os 5 ícones, só "Também em: …". Teste na Tarefa 3.

---

### Task 1: Dados da ficha (plataformas, idioma, classificação e modos)

**Arquivos:**
- Criar: `src/lib/catalog/platforms.ts`, `src/lib/catalog/ficha.ts`
- Modificar: `src/lib/catalog/types.ts`, `src/lib/catalog/mappers.ts`, `src/app/jogo/[slug]/page.tsx` (só para compilar: a linha de plataformas passa a listar as versões disponíveis; a faixa de ícones vem na Tarefa 3)
- Testar: `src/lib/catalog/__tests__/platforms.test.ts`, `src/lib/catalog/__tests__/ficha.test.ts`, `src/lib/catalog/__tests__/mappers.test.ts`

**Interfaces:**
- Produz, em `types.ts`:
  ```ts
  export type PlatformFamily = "pc" | "playstation" | "xbox" | "nintendo" | "mobile";
  export type PlatformAvailability = { family: PlatformFamily; available: boolean; versions: string[] };
  export type PortugueseSupport =
    | { kind: "unknown" }
    | { kind: "none" }
    | { kind: "pt-BR" | "pt-PT"; interface: boolean; subtitles: boolean; audio: boolean };
  export type ClassInd = "L" | "10" | "12" | "14" | "16" | "18";
  export type TimeToBeat = { hastily: number | null; normally: number | null; completely: number | null; count: number | null }; // segundos
  ```
  - `GameSummary` ganha `platformFamilies: PlatformFamily[]`.
  - `GameDetail` troca `platforms: string[]` por `platforms: PlatformAvailability[]` (sempre as 5 famílias, na ordem) e ganha `otherPlatforms: string[]`, `portuguese: PortugueseSupport`, `classInd: ClassInd | null`, `gameModes: number[]` e `timeToBeat: TimeToBeat | null` (aqui sempre `null`; preenchido na Tarefa 2).
- Produz, em `platforms.ts`: `PLATFORM_FAMILIES: PlatformFamily[]`, `PLATFORM_LABEL: Record<PlatformFamily, string>` ("PC", "PlayStation", "Xbox", "Nintendo", "Celular"), `mapPlatforms(raw: unknown): { platforms: PlatformAvailability[]; otherPlatforms: string[] }` e `platformFamiliesOf(raw: unknown): PlatformFamily[]`.
- Produz, em `ficha.ts`: `mapPortuguese(raw: unknown): PortugueseSupport`, `mapClassInd(raw: unknown): ClassInd | null`, `mapGameModes(raw: unknown): number[]`, `GAME_MODE_LABEL: Record<number, string>`.

- [ ] **Passo 1: Escrever os testes que devem falhar.**
  - `platforms.test.ts`, com a lista de plataformas do Elden Ring (ids 169/2 "Series X|S", 48/1 "PS4", 508/5 "Switch 2", 6 "PC", 167/1 "PS5", 49/2 "XONE"):
    - `mapPlatforms` devolve 5 famílias na ordem: pc `{available: true, versions: ["Windows"]}`, playstation `["PS4","PS5"]`, xbox `["Series X|S","XONE"]`, nintendo `["Switch 2"]`, mobile `{available: false, versions: []}`. `otherPlatforms` vem vazio.
    - As versões seguem a ordem em que o IGDB as entrega e não se repetem.
    - Ids 14 e 3 viram "Mac" e "Linux"; 34 e 39 viram "Android" e "iOS".
    - Uma plataforma Sega (`platform_family` 3, nome "Sega Mega Drive/Genesis") vai para `otherPlatforms` com o nome do IGDB.
    - `platformFamiliesOf` devolve só as disponíveis, na ordem: `["pc","playstation","xbox","nintendo"]`. Sem plataformas, devolve `[]`.
  - `ficha.test.ts`:
    - `mapPortuguese`:
      - Com pt-BR nos tipos 3 e 2, devolve `{kind:"pt-BR", interface:true, subtitles:true, audio:false}`.
      - Só com pt-PT, devolve `kind:"pt-PT"`.
      - Com dados só em francês, devolve `{kind:"none"}`.
      - **Atenção 1:** com `language_supports` ausente ou `[]`, devolve `{kind:"unknown"}`.
    - `mapClassInd`:
      - Lista com várias organizações e a ClassInd (`organization: 6`, `rating_category.rating: "16"`) devolve `"16"`.
      - Sem organização 6, devolve `null`.
      - `"AL"` ou `"X"`, devolve `null`.
    - `mapGameModes([1,3,99])` devolve `[1,3]`. Também aceita `[{id:1}]`.
  - `mappers.test.ts`:
    - `GAME_SUMMARY_FIELDS` contém `platforms.id` e `platforms.platform_family`.
    - `GAME_DETAIL_FIELDS` contém `language_supports.language.locale`, `age_ratings.rating_category.rating`, `game_modes`, `platforms.abbreviation` e `similar_games.platforms.platform_family`.
    - `mapGameDetail` preenche `platforms`, `otherPlatforms`, `portuguese`, `classInd` e `gameModes`, e `timeToBeat` vem `null`.
    - Ajuste o teste atual de plataformas para a nova estrutura.
- [ ] **Passo 2: Rodar `npx vitest run src/lib/catalog`.** Esperado: FALHA (módulos inexistentes).
- [ ] **Passo 3: Implementar.** Pegue `platform_family` e `id` aceitando campo ausente. As versões usam: PC/Celular, a tabela de ids acima; demais, `abbreviation ?? name`. Acrescente os campos às listas de campos. Na página, troque a linha de plataformas por `game.platforms.filter(p => p.available).flatMap(p => p.versions).join(" · ")`, só para compilar.
- [ ] **Passo 4: Rodar `npx vitest run` e `npx tsc --noEmit`.** Esperado: PASSA, sem erros de tipo.
- [ ] **Passo 5: Commit.** `"feat(ficha): dados de plataformas, idioma, classificação e modos"`.

### Task 2: Tempo para zerar

**Arquivos:**
- Modificar: `src/lib/catalog/ficha.ts`, `src/lib/catalog/catalog.ts`
- Testar: `src/lib/catalog/__tests__/ficha.test.ts`, `src/lib/catalog/__tests__/catalog.test.ts`

**Interfaces:**
- Consome: `TimeToBeat`, `GameDetail.timeToBeat` (Tarefa 1).
- Produz: `mapTimeToBeat(raw: unknown): TimeToBeat | null` e `formatHours(seconds: number): string` em `ficha.ts`. `getJogo` passa a preencher `timeToBeat`.

- [ ] **Passo 1: Escrever os testes que devem falhar.**
  - `mapTimeToBeat({hastily:156960, normally:414000, completely:623880, count:29})` mantém os valores.
  - Campo `0` vira `null`.
  - Com os três vazios, ou com `undefined`, devolve `null`.
  - `formatHours(156960)` dá `"44 h"`, `formatHours(414000)` dá `"115 h"`, `formatHours(1800)` dá `"menos de 1 h"`. O arredondamento é para o inteiro mais próximo: `formatHours(5400)` dá `"2 h"`.
  - `getJogo`: a 2ª chamada ao IGDB vai para o endpoint `game_time_to_beats`, com `where game_id = <id>` e `limit 1`. O resultado preenche `timeToBeat`.
  - **Atenção 4:** se essa 2ª chamada rejeitar, `getJogo` resolve com `timeToBeat: null`. Sem registro (`[]`), também `null`.
  - Jogo não encontrado: não faz a 2ª chamada.
- [ ] **Passo 2: Rodar `npx vitest run src/lib/catalog`.** Esperado: FALHA.
- [ ] **Passo 3: Implementar.** Em `getJogo`, depois de mapear o jogo, faça `igdbQuery("game_time_to_beats", "fields hastily,normally,completely,count; where game_id = <id>; limit 1;", { revalidate: REVALIDATE.game })` dentro de `try/catch`.
- [ ] **Passo 4: Rodar `npx vitest run`.** Esperado: PASSA.
- [ ] **Passo 5: Commit.** `"feat(ficha): tempo para zerar"`.

### Task 3: Ícones de plataforma (faixa na página e cards)

**Arquivos:**
- Criar: `src/components/PlatformIcon.tsx`, `src/components/PlatformStrip.tsx`
- Modificar: `src/components/GameCard.tsx`, `src/app/jogo/[slug]/page.tsx`
- Testar: `src/components/__tests__/PlatformStrip.test.tsx`, `src/components/__tests__/GameCard.test.tsx`, `src/app/jogo/__tests__/page.test.tsx`

**Interfaces:**
- Consome: `PlatformAvailability`, `PlatformFamily`, `PLATFORM_LABEL`, `PLATFORM_FAMILIES`, `GameSummary.platformFamilies`.
- Produz: `<PlatformIcon family={PlatformFamily} className?={string} />` (svg `aria-hidden="true"`, `currentColor`) e `<PlatformStrip platforms={PlatformAvailability[]} otherPlatforms={string[]} />`.

- [ ] **Passo 1: Escrever os testes que devem falhar.**
  - `PlatformStrip`, com os dados do Elden Ring:
    - Existe um grupo/lista com rótulo "Plataformas" contendo 5 itens.
    - O item PlayStation tem nome acessível "PlayStation: disponível em PS4, PS5" e mostra o texto "PS4 · PS5".
    - O item Celular tem nome acessível "Celular: não disponível" e `data-available="false"`.
  - Com `otherPlatforms: ["Google Stadia"]`, mostra "Também em: Google Stadia".
  - **Atenção 5:** com as 5 indisponíveis e `otherPlatforms: ["Sega Mega Drive/Genesis"]`, não há os 5 itens; só "Também em: Sega Mega Drive/Genesis".
  - Sem nada, não renderiza nada.
  - `GameCard`:
    - Com `platformFamilies: ["pc","playstation"]`, o link contém o texto acessível "Disponível em: PC, PlayStation" e 2 ícones.
    - Com `[]`, não há o texto "Disponível em".
  - Página do jogo: existe o rótulo "Plataformas", e o texto antigo "PlayStation 5" (nome longo) não aparece mais.
- [ ] **Passo 2: Rodar os testes.** Esperado: FALHA.
- [ ] **Passo 3: Implementar.**
  - Ícones: 5 desenhos próprios e simples (monitor, botões ○△✕□ estilizados, um X em círculo, dois Joy-Con estilizados, um celular).
  - Item aceso: borda e ícone na cor da família, com fundo da cor a 10% de opacidade. Item apagado: `opacity-35` e cinza.
  - No card, os ícones têm 14 px, ficam em `text-zinc-400` abaixo da linha de gênero e ano, e o texto "Disponível em: …" fica em `sr-only`.
  - Na página, substitua a linha provisória da Tarefa 1 pela `PlatformStrip`, abaixo dos gêneros.
- [ ] **Passo 4: Rodar `npx vitest run`.** Esperado: PASSA.
- [ ] **Passo 5: Commit.** `"feat(ficha): ícones de plataforma na página e nos cards"`.

### Task 4: Cartões de português, classificação, tempo e modos

**Arquivos:**
- Criar: `src/components/FichaCards.tsx`
- Modificar: `src/app/jogo/[slug]/page.tsx`
- Testar: `src/components/__tests__/FichaCards.test.tsx`, `src/app/jogo/__tests__/page.test.tsx`

**Interfaces:**
- Consome: `PortugueseSupport`, `ClassInd`, `TimeToBeat`, `formatHours`, `GAME_MODE_LABEL`.
- Produz: `<FichaCards portuguese={PortugueseSupport} classInd={ClassInd | null} timeToBeat={TimeToBeat | null} gameModes={number[]} />`. Cada cartão é uma `section` com `h2`: "Em português", "Classificação indicativa", "Tempo para zerar", "Modos de jogo".

- [ ] **Passo 1: Escrever os testes que devem falhar.**
  - Português:
    - Com pt-BR interface e legendas, mostra "Interface" e "Legendas" com `data-on="true"` e "Áudio" com `data-on="false"`.
    - `{kind:"none"}` mostra "Sem português".
    - pt-PT mostra "Só em português de Portugal".
    - `{kind:"unknown"}` mostra "Sem informação de idiomas" e não contém "Sem português".
  - Classificação:
    - `"16"` mostra o selo "16" com `data-rating="16"` e "Não recomendado para menores de 16 anos".
    - `"L"` mostra "Livre para todos os públicos".
    - `null` faz a seção sumir.
  - Tempo:
    - Com os valores do Elden Ring, mostra "História principal" com "44 h", "História + extras" com "115 h", "100%" com "173 h" e "Com base em 29 jogadores".
    - Com `completely: null`, a coluna "100%" some.
    - `null` faz a seção sumir.
  - Modos: `[1,3]` mostra "Um jogador" e "Cooperativo". `[]` faz a seção sumir.
  - Com tudo vazio e português `unknown`, só o cartão de português aparece.
  - Página do jogo: existem os `h2` "Em português" e "Classificação indicativa" com os dados do teste.
- [ ] **Passo 2: Rodar os testes.** Esperado: FALHA.
- [ ] **Passo 3: Implementar.**
  - Cartões `.glass rounded-2xl`, numa grade `sm:grid-cols-2 lg:grid-cols-4`, entre o painel e "Imagens e trailer".
  - O selo da ClassInd usa as cores das Restrições globais, em quadrado de 40 px com fonte bold.
  - Ícones próprios para cada modo.
- [ ] **Passo 4: Rodar `npx vitest run`.** Esperado: PASSA.
- [ ] **Passo 5: Commit.** `"feat(ficha): cartões de português, classificação, tempo e modos"`.

### Task 5: Resumo traduzido pelo DeepL

**Arquivos:**
- Criar: `src/lib/translate/deepl.ts`, `src/components/GameSummaryText.tsx`
- Modificar: `src/app/jogo/[slug]/page.tsx`, `.env.example` (acrescentar a linha `DEEPL_API_KEY=` vazia)
- Testar: `src/lib/translate/__tests__/deepl.test.ts`, `src/components/__tests__/GameSummaryText.test.tsx`

**Interfaces:**
- Produz:
  - `traduzirResumo(text: string): Promise<{ text: string; translated: boolean }>` em `deepl.ts` (com `import "server-only"`).
  - `<GameSummaryText text={string} />`, um Server Component assíncrono que renderiza o parágrafo e a linha de crédito ou de aviso.
  - `<SummarySkeleton />` exportado do mesmo arquivo: 3 linhas com `animate-pulse`.

- [ ] **Passo 1: Escrever os testes que devem falhar** (com `fetch` simulado por `vi.stubGlobal` e `unstable_cache` simulado como função identidade, como já é feito no teste do cliente do IGDB).
  - Com chave e resposta 200 `{translations:[{text:"Levante-se, Maculado."}]}`, devolve `{text:"Levante-se, Maculado.", translated:true}`. A chamada vai para `https://api-free.deepl.com/v2/translate` com o cabeçalho `Authorization: DeepL-Auth-Key <chave>`, e o corpo leva `target_lang` = `PT-BR` e `source_lang` = `EN`.
  - O `unstable_cache` é chamado com a chave contendo o texto original e `{ revalidate: 2592000 }`.
  - **Atenção 2:** com resposta 456, 429 ou 500, rejeição do `fetch` ou o sinal de tempo-limite disparando, devolve `{text: original, translated:false}`. A função passada ao `unstable_cache` **lança erro**, para que a falha não seja guardada.
  - **Atenção 3:** sem `DEEPL_API_KEY`, devolve o original com `translated:false` e o `fetch` não é chamado.
  - `GameSummaryText`: traduzido mostra o texto e "Traduzido automaticamente pelo DeepL"; não traduzido mostra o original e "Resumo original em inglês".
- [ ] **Passo 2: Rodar os testes.** Esperado: FALHA.
- [ ] **Passo 3: Implementar.**
  - Corpo do pedido em JSON (`{text:[texto], source_lang:"EN", target_lang:"PT-BR"}`) com `AbortSignal.timeout(4000)` e `cache: "no-store"` no `fetch` (o cache é o `unstable_cache`).
  - Na página, troque o parágrafo do resumo por `<Suspense fallback={<SummarySkeleton />}><GameSummaryText text={game.summary} /></Suspense>`, mantendo-o só quando houver resumo. Para testar a página, simule `@/lib/translate/deepl`.
  - Os testes atuais da página que procuram "Rise, Tarnished." continuam passando (simulação devolvendo o original).
- [ ] **Passo 4: Rodar `npx vitest run`, `npx eslint src`, `npx tsc --noEmit` e `npm run build`.** Esperado: tudo sem erros.
- [ ] **Passo 5: Commit.** `"feat(ficha): resumo traduzido pelo DeepL"`.

## Conferência final

- Com o servidor em `:3000`, abra `/jogo/elden-ring`, `/jogo/stardew-valley` e um jogo antigo (`/jogo/sonic-the-hedgehog`). Confira a faixa de plataformas, os 4 cartões, os ícones nos cards das fileiras e o resumo (em inglês com o aviso até a chave existir).
- Com a chave do DeepL no `.env.local` (o usuário coloca), reinicie o servidor e confira o resumo em português com o crédito.
