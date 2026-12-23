# Rodada 1 — Alcance Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Prévia (Open Graph) própria para cada jogo e site instalável como app (manifest + ícones).

**Architecture:** Convenções de arquivo de metadados do Next 16 com `ImageResponse` (`next/og`), como a prévia geral `src/app/opengraph-image.tsx`. Dados da prévia saem de uma função pura testável; o desenho do ícone fica num só módulo usado por `icon`, `apple-icon` e pela rota dos PNGs do manifest.

**Tech Stack:** Next.js 16.5 App Router, React 19, Vitest.

**Spec:** docs/superpowers/specs/2026-12-23-rodada-1-alcance-design.md

## Global Constraints
- Cores: fundo `#09090b`, degradê do logo `#8b5cf6` → `#22d3ee`, destaque `#67e8f9` (igual à prévia geral).
- Manifest: `name` e `short_name` "GameSite", `display: "standalone"`, `background_color` e `theme_color` `#09090b`, `start_url: "/"`, `lang: "pt-BR"`, ícones 192 e 512 PNG.
- Sem service worker; sem dependências novas.
- `generateMetadata` do jogo não pode ter a chave `images` em `openGraph`/`twitter` (sobrepõe o arquivo).

## Review Focus
1. Jogo sem capa → cartão só com texto, sem `<img>` quebrado.
2. Jogo sem nota da crítica → sem selo de nota (não "null").
3. Nome muito longo → cortado com reticências, sem estourar o cartão.
4. Slug inexistente ou IGDB fora do ar → prévia geral do site, sem erro 500.
5. Rota de ícone com tamanho diferente de 192/512 → 404.

---

### Task 1: Ícones e manifest

**Files:**
- Create: `src/lib/appIcon.tsx` — `AppIconArt({ size }: { size: number }): JSX.Element` (controle do logo centralizado, ~62% do lado, sobre `#09090b`, cantos arredondados 22%).
- Create: `src/app/icon.tsx` (32×32), `src/app/apple-icon.tsx` (180×180), ambos `ImageResponse(<AppIconArt size=…/>)`.
- Create: `src/app/app-icon/[size]/route.tsx` — `GET`; `generateStaticParams` → `[{size:"192"},{size:"512"}]`, `dynamicParams = false`; outros tamanhos → 404.
- Create: `src/app/manifest.ts`.
- Test: `src/app/__tests__/manifest.test.ts`

- [ ] Teste: `manifest()` tem os valores das Global Constraints e `icons` com `{ src: "/app-icon/192", sizes: "192x192", type: "image/png" }` e o de 512 (este com `purpose: "any"`).
- [ ] Teste: `isAppIconSize("192")`, `("512")` true; `("64")`, `("abc")` false (exportado da rota).
- [ ] Rodar e ver falhar; implementar; rodar e ver passar.
- [ ] Commit `feat(pwa): manifest e ícones do app`.

### Task 2: Prévia por jogo

**Files:**
- Create: `src/lib/catalog/ogCard.ts` — `ogCardData(game: Pick<GameDetail,"name"|"coverUrl"|"year"|"ratings"> | null): { title: string; cover: string | null; year: number | null; score: number | null } | null`. `title` cortado em 60 caracteres com "…"; `score` = `ratings.critics?.score` arredondado ou null; `cover` com `resizeIgdbUrl(coverUrl, "cover_big")` ou null; `null` se o jogo for null.
- Create: `src/app/jogo/[slug]/opengraph-image.tsx` — `alt`, `size` 1200×630, `contentType` PNG; busca `getJogo` (try/catch); dados null → mesmo cartão da prévia geral (extrair o JSX de `src/app/opengraph-image.tsx` para `src/lib/ogDefault.tsx` e reutilizar).
- Modify: `src/app/jogo/[slug]/page.tsx` — remover `images` de `openGraph` e `twitter` em `generateMetadata` (manter `card: "summary_large_image"`).
- Test: `src/lib/catalog/__tests__/ogCard.test.ts`, `src/app/jogo/__tests__/page.test.tsx` (metadata sem `images`).

- [ ] Testes de `ogCardData`: null → null; sem capa → `cover: null`; sem nota → `score: null`; nota 87.6 → 88; nome de 80 caracteres → 60 com "…".
- [ ] Teste: `generateMetadata` não tem `openGraph.images` nem `twitter.images`.
- [ ] Rodar e ver falhar; implementar; rodar e ver passar.
- [ ] Verificação manual: dev server, `curl -sI localhost:3000/jogo/hades/opengraph-image` → `200 image/png`; abrir o PNG e olhar.
- [ ] Commit `feat(seo): prévia própria para cada jogo`.

### Fechamento
- `npx vitest run`, `npx tsc --noEmit`, `npx eslint src`, `npm run build` — todos limpos.
- `curl -s localhost:3000/manifest.webmanifest` lista os ícones; `/app-icon/512` → PNG.
