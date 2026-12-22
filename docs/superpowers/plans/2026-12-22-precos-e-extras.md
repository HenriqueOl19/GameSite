# Preços, vistos recentemente, lista compartilhada, Me surpreenda e SEO — Plano

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Objetivo:** preços em reais em todas as plataformas, vistos recentemente, lista compartilhável, "Me surpreenda" e SEO.

**Arquitetura:**
- Os preços vêm de fontes por loja, em `src/lib/precos/`, só no servidor, com cache de 6 h.
- A página do jogo lê os preços no navegador, pela rota `/api/precos`. A `/comparar` lê os preços no servidor.
- Vistos recentemente usa o mesmo `createLocalStore` da Minha lista.

**Tecnologias:** Next.js 16 (App Router), React 19, Tailwind 4, Vitest.

**Especificação:** `docs/superpowers/specs/2026-12-22-precos-e-extras-design.md`

## Restrições globais
- Nenhuma dependência nova. Interface em pt-BR. Sem link de afiliado.
- Toda chamada a uma loja vem do servidor, com `next: { revalidate: 21600 }`, `AbortSignal.timeout(5000)` e erro tratado: uma loja que falha devolve `null`.
- Valores em centavos (inteiros). Formatação com `Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" })`.
- O IGDB é consultado só por `igdbQuery`, sempre com `baseFilters()` nas listas.

## Pontos de atenção na revisão
1. **Loja com resposta inesperada** (JSON diferente, HTML sem o preço, 404, tempo esgotado): ela é ignorada e as outras aparecem. Teste na Tarefa 1.
2. **Jogo grátis ou sem preço** (`is_free`, preço 0, "Grátis"): aparece "Grátis", e jogo sem preço não ganha o selo de menor preço. Teste nas Tarefas 1 e 2.
3. **Link de lista adulterado ou enorme** (base64 inválido, situação desconhecida, mais de 100 jogos, slugs repetidos): os itens ruins são descartados, a lista é cortada em 100 e um link inválido mostra a mensagem. Teste na Tarefa 4.
4. **"Me surpreenda" sem resultados ou com o IGDB fora do ar:** volta para a busca com o aviso, nunca dá erro 500. Teste na Tarefa 5.
5. **Mapa do site com o IGDB fora do ar:** sai só com as páginas fixas. Teste na Tarefa 6.

---

### Task 1: Fontes de preço

**Arquivos:**
- Criar: `src/lib/precos/types.ts`, `src/lib/precos/ids.ts`, `src/lib/precos/fontes.ts`, `src/lib/precos/precos.ts`
- Modificar: `src/lib/catalog/mappers.ts` (pede `external_games.uid,external_games.external_game_source` nos campos do detalhe), `src/lib/catalog/types.ts` (`GameDetail.storeIds`)
- Testar: `src/lib/precos/__tests__/fontes.test.ts`, `src/lib/precos/__tests__/ids.test.ts`, `src/lib/precos/__tests__/precos.test.ts`

**Interfaces:**
- Produz:
  - `type PriceStore = "steam" | "gog" | "xbox" | "playstation" | "nintendo" | "app-store"`.
  - `type StorePrice = { store: PriceStore; label: string; url: string; final: number; initial: number; discountPercent: number; free: boolean }`.
  - `type StoreIds = { steam: number | null; gog: string | null; xbox: string | null; playstation: string | null; nintendoUrl: string | null; appStore: string | null }`.
  - `mapStoreIds(raw: unknown): StoreIds`: lê `websites` (Steam `/app/ID`, Xbox `/ID` com 12 caracteres no fim, PS `/concept/ID`, Nintendo tipo 24, App Store `/idNNN`) e `external_games` (1, 5, 11, 36). O `external_games` vale quando o site não traz o id.
  - Parsers puros (de JSON ou HTML para `StorePrice | null`): `parseSteam(json, appId)`, `parseGog(json, id)`, `parseXbox(json, id)`, `parsePlayStation(html, id)`, `parseNintendoNsuid(html)` (string ou null), `parseNintendoPrice(json, url)` e `parseAppStore(json)`.
  - `getPrecos(ids: StoreIds): Promise<StorePrice[]>`: chama as fontes em paralelo com `Promise.allSettled` e devolve na ordem Steam, GOG, PlayStation, Xbox, Nintendo, App Store.
  - `cheapest(prices: StorePrice[]): Set<PriceStore>`: as lojas com o menor `final`, com empate incluído. Grátis conta como 0.
  - `formatBRL(cents: number): string`.
- [ ] Testes com cargas reais reduzidas:
  - Steam com desconto dá `final 17842`, `initial 27450` e `35`; Steam com `is_free` dá grátis; Steam com `success:false` dá null.
  - GOG `"2499 BRL"` dá 2499.
  - Xbox `ListPrice 194.93`/`MSRP 299.9` dá 19493/29990 e 35%.
  - PlayStation: um HTML com `"basePriceValue":29990,"discountedValue":19493,"currencyCode":"BRL"` dá o preço; sem esse trecho dá null.
  - Nintendo: o nsuid `70010000063714` sai do HTML; o preço `raw_value "389.9"` (com `discount_price` quando houver) dá 38990.
  - App Store `price 0` dá grátis.
  - `mapStoreIds` com o Elden Ring do IGDB.
  - `getPrecos` com uma fonte que lança erro devolve as outras.
  - `cheapest` com empate e com grátis.
  - `formatBRL(17842)` dá `"R$ 178,42"` (o espaço pode ser NBSP: o teste normaliza).
- [ ] Commit `"feat(precos): fontes de preço das lojas brasileiras"`.

### Task 2: Preços na página do jogo e na comparação

**Arquivos:**
- Criar: `src/app/api/precos/route.ts`, `src/components/StorePrices.tsx` (`"use client"`: contexto e `PriceTag`)
- Modificar: `src/components/StoreLinks.tsx`, `src/app/jogo/[slug]/page.tsx`, `src/app/comparar/page.tsx`
- Testar: `src/app/api/__tests__/precos.test.ts`, `src/components/__tests__/StorePrices.test.tsx`, `src/app/comparar/__tests__/page.test.tsx`
- [ ] Rota:
  - Sem `jogo`, ou jogo inexistente, dá 404.
  - Com preços, devolve `{ prices }` e o cabeçalho `s-maxage=21600`.
  - Falha do IGDB dá `{ prices: [] }` com `no-store`.
- [ ] `StoreLinks` recebe `slug` e envolve as lojas no provedor de preços.
  - Cada loja tem um `PriceTag`. O tag mostra "R$ 178,42", o preço antigo riscado, "-35%" e o selo "Menor preço".
  - Uma loja que só aparece nos preços entra como link a mais.
  - A nota "Preços das lojas brasileiras, atualizados a cada 6 horas. Podem mudar." aparece quando há preços.
- [ ] `/comparar` ganha a linha "Menor preço", com o texto "R$ X na Loja" e o destaque "Mais barato".
- [ ] Commit `"feat(precos): preços em Onde comprar e na comparação"`.

### Task 3: Vistos recentemente

**Arquivos:**
- Criar: `src/lib/browser/vistos.ts`, `src/components/RecordView.tsx`, `src/components/RecentlyViewedRow.tsx`
- Modificar: `src/app/jogo/[slug]/page.tsx`, `src/app/page.tsx`
- Testar: `src/lib/browser/__tests__/vistos.test.ts`, `src/components/__tests__/RecentlyViewedRow.test.tsx`
- [ ] Testes:
  - `recordView` põe o jogo primeiro, sem repetir, e mantém no máximo 12.
  - Dados inválidos contam como lista vazia.
  - A fileira não aparece vazia nem antes de ler.
  - Com jogos, aparece "Vistos recentemente" com os cards.
  - "Limpar" esvazia a lista.
- [ ] Commit `"feat(vistos): fileira de vistos recentemente na home"`.

### Task 4: Lista compartilhada

**Arquivos:**
- Criar: `src/lib/catalog/listaLink.ts` (`encodeListLink(items: {slug,status}[]): string` e `decodeListLink(l: string): {slug,status}[] | null`), `src/app/lista/page.tsx`, `src/components/ShareListButton.tsx`, `src/components/ImportListButtons.tsx`
- Modificar: `src/components/MyList.tsx`, `src/lib/catalog/catalog.ts` (`getJogosPorSlugs(slugs: string[]): Promise<GameSummary[]>`)
- Testar: `src/lib/catalog/__tests__/listaLink.test.ts`, `src/app/lista/__tests__/page.test.tsx`, `src/components/__tests__/ImportListButtons.test.tsx`
- [ ] Testes:
  - Codificar e decodificar devolve os mesmos itens.
  - Base64 inválido dá `null`.
  - Situação desconhecida e slug repetido são descartados.
  - A lista é cortada em 100.
  - A página mostra os grupos e os jogos, e um link inválido mostra a mensagem.
  - "Juntar à minha lista" mantém a situação dos jogos que já estavam na lista e adiciona os novos.
  - "Substituir a minha" pede confirmação e depois troca a lista.
- [ ] Commit `"feat(lista): compartilhar e importar a Minha lista por link"`.

### Task 5: Me surpreenda

**Arquivos:**
- Criar: `src/app/surpresa/route.ts`
- Modificar: `src/lib/catalog/catalog.ts` (`sortearJogo(f: SearchFilters, now: Date, random: () => number): Promise<string | null>`), `src/app/busca/page.tsx`, `src/components/SearchFiltersForm.tsx` ou a página, `src/app/page.tsx`
- Testar: `src/lib/catalog/__tests__/catalog.test.ts`, `src/app/surpresa/__tests__/route.test.ts`, `src/app/busca/__tests__/page.test.tsx`
- [ ] Testes:
  - Sem filtros, a consulta usa nota ≥ 75 e `total_rating_count >= 20`.
  - O offset é `floor(random * min(count, 500))`.
  - Com `count` 0, a rota devolve null e redireciona para `/busca?...&surpresa=vazio`.
  - Com o IGDB fora do ar, faz o mesmo redirecionamento.
  - A busca mostra o aviso e o botão "Me surpreenda" com os filtros atuais.
- [ ] Commit `"feat(busca): botão Me surpreenda"`.

### Task 6: SEO e prévias

**Arquivos:**
- Criar: `src/lib/site.ts` (`SITE_URL`), `src/app/robots.ts`, `src/app/sitemap.ts`, `src/app/opengraph-image.tsx`, `src/app/api/og/comparar/route.tsx`, `src/lib/catalog/jsonld.ts` (`gameJsonLd(game: GameDetail): object`)
- Modificar: `src/app/layout.tsx` (`metadataBase`), `src/app/jogo/[slug]/page.tsx`, `src/app/comparar/page.tsx` (imagens de `openGraph`)
- Testar: `src/app/__tests__/seo.test.ts`, `src/lib/catalog/__tests__/jsonld.test.ts`
- [ ] Testes:
  - `robots` bloqueia `/api/` e `/surpresa` e aponta o mapa do site.
  - O mapa do site traz as páginas fixas, os estilos e os jogos.
  - Com o IGDB fora do ar, o mapa do site traz só as páginas fixas.
  - O JSON-LD traz `@type VideoGame`, o `aggregateRating` só quando há nota e não traz campos nulos.
  - Os metadados da `/comparar` apontam para `/api/og/comparar?jogos=…`.
- [ ] `npm run build` sem erros.
- [ ] Commit `"feat(seo): mapa do site, robots, dados estruturados e prévias"`.

## Conferência final
- No `:3000`:
  - `/jogo/elden-ring` mostra os preços em "Onde comprar".
  - `/api/precos?jogo=elden-ring` traz Steam, PlayStation e Xbox.
  - `/surpresa` redireciona para um jogo.
  - `/lista?l=…` mostra a lista.
  - `/sitemap.xml`, `/robots.txt` e `/opengraph-image` respondem.
  - `/api/og/comparar?jogos=elden-ring,hades` devolve uma imagem.
