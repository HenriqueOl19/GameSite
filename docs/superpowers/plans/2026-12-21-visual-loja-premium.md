# Visual "loja escura premium" — Plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Objetivo:** deixar o GameSite com cara de loja de jogos premium. Mudam só o visual e a apresentação; dados e páginas continuam os mesmos.

**Arquitetura:** Tailwind e componentes React próprios, sem bibliotecas novas. As partes interativas (carrossel, setas das fileiras, galeria) são Client Components pequenos que recebem dados prontos dos Server Components.

**Tecnologias:** Next.js 16, React 19, Tailwind 4, `next/font` (Space Grotesk + Geist), Vitest + Testing Library.

**Especificação:** `docs/superpowers/specs/2026-12-21-visual-loja-premium-design.md`

## Restrições globais

- Nenhuma dependência nova no `package.json`.
- Degradê da marca: de `violet-500` a `cyan-400`. Fonte de títulos: Space Grotesk; texto: Geist.
- Cor da nota: **≥ 75 verde**, **50–74 amarelo**, **< 50 vermelho**.
- Carrossel: posições **1–5** do ranking em alta, troca a cada **6000 ms**, pausa ao passar o mouse ou focar, botão de pausar, não troca sozinho com `prefers-reduced-motion: reduce`, setas ← → do teclado.
- Top 10: posições **1–10**, com número grande atrás de cada capa.
- Atalhos do cabeçalho: os 6 estilos de `HOME_STYLE_SLUGS`.
- Todo texto da interface em pt-BR. Ícones em SVG inline.
- Animações só com `transform` e `opacity`, nada que atrase a primeira pintura. Tudo funciona no teclado.

## Pontos de atenção na revisão

1. **Carrossel com 0 ou 1 jogo.** Com 0, não aparece. Com 1, aparece sem pontinhos, sem setas e sem troca automática. Teste na Tarefa 4.
2. **Pessoa com "reduzir movimento" ligado.** O carrossel não troca sozinho, mas a navegação manual continua. Teste na Tarefa 4.
3. **Galeria com uma única imagem ou fechada com Esc.** Sem setas de navegação, Esc fecha e o foco volta para a miniatura clicada. Teste na Tarefa 6.
4. **Top 10 com menos de 10 jogos.** Numera só o que existe (1…n), sem buracos. Teste na Tarefa 3.
5. **Card sem gênero, sem nota ou com nome muito longo.** Não aparece "undefined", o nome é truncado e a nota fica escondida. Teste na Tarefa 2.

---

### Task 1: Base visual (fontes, cores) e gênero em pt-BR nos dados

**Arquivos:**
- Modificar: `src/app/layout.tsx`, `src/app/globals.css`, `src/lib/catalog/mappers.ts`
- Criar: `src/lib/catalog/rating.ts`
- Testar: `src/lib/catalog/__tests__/rating.test.ts`, `src/lib/catalog/__tests__/mappers.test.ts`

**Interfaces:**
- Produz:
  - `ratingTone(rating: number | null): "high" | "mid" | "low" | null`, em `rating.ts`.
  - `GAME_SUMMARY_FIELDS` passa a incluir `genres.id`.
  - `mapGameSummary(raw).genres` passa a trazer **nomes em pt-BR** quando o gênero está na tabela de estilos (via `findStyle("genre", id)`), senão o nome do IGDB.
  - Classes utilitárias em `globals.css`: `.text-brand-gradient` (texto em degradê violet-500→cyan-400), `.bg-brand-gradient` e `.glass` (fundo `zinc-900/60` com `backdrop-blur` e borda `white/10`).
  - A variável CSS `--font-display` (Space Grotesk) fica disponível como `font-display` no Tailwind (`@theme inline { --font-display: … }`).

- [ ] **Passo 1: Escrever os testes que devem falhar.**
  - `ratingTone(75)` retorna `"high"`, `ratingTone(74)` retorna `"mid"`, `ratingTone(50)` retorna `"mid"`, `ratingTone(49)` retorna `"low"` e `ratingTone(null)` retorna `null`.
  - Em `mappers.test.ts`: `mapGameSummary({ id: 1, slug: "x", name: "X", genres: [{ id: 12, name: "Role-playing (RPG)" }, { id: 999, name: "Weird" }] }).genres` é igual a `["RPG", "Weird"]`.
  - Ajuste o teste existente "monta a URL da capa e lista os gêneros" para esperar `["RPG", "Aventura"]`.
- [ ] **Passo 2: Rodar `npx vitest run src/lib/catalog`.** Esperado: FALHA.
- [ ] **Passo 3: Implementar.** `rating.ts`, a troca de nome no mapper (importando `findStyle` de `./styles`) e `genres.id` nos campos. Em `layout.tsx`, carregue `Space_Grotesk` com `variable: "--font-space-grotesk"`. Em `globals.css`, defina as classes e o token `--font-display`.
- [ ] **Passo 4: Rodar `npx vitest run`.** Esperado: tudo PASSA.
- [ ] **Passo 5: Commit.** `"feat(visual): base de fontes, cores e gênero em pt-BR"`.

---

### Task 2: Card de jogo premium

**Arquivos:**
- Modificar: `src/components/GameCard.tsx`
- Testar: `src/components/__tests__/GameCard.test.tsx`

**Interfaces:**
- Consome: `ratingTone` (Tarefa 1).
- Produz: `<GameCard game={GameSummary} rank?: number />`. Com `rank`, o card mostra o número grande atrás da capa (usado na Tarefa 3). A nota leva o atributo `data-tone="high|mid|low"`.

- [ ] **Passo 1: Escrever os testes que devem falhar.**
  - Nota 80 → o elemento com o texto "80" tem `data-tone="high"`; nota 60 → `"mid"`; nota 40 → `"low"`.
  - Mostra o 1º gênero (`"RPG"`) embaixo do nome.
  - **Atenção 5:** com `genres: []` e `rating: null`, o card não contém o texto "undefined" nem "null", e o nome tem a classe `truncate`.
  - Com `rank={3}`, aparece o texto "3" com `aria-hidden="true"`, e o link tem `aria-label` começando com "3º lugar:".
- [ ] **Passo 2: Rodar `npx vitest run src/components/__tests__/GameCard.test.tsx`.** Esperado: FALHA.
- [ ] **Passo 3: Implementar.** Use `rounded-xl` e, no hover, `-translate-y-1` com sombra/brilho violeta (`shadow-violet-500/20`, `ring-violet-400/50`). Cores da nota: `bg-emerald-600`, `bg-amber-500 text-zinc-950` e `bg-rose-600`. O número do rank usa `font-display`, cerca de 7rem, `.text-brand-gradient` com contorno e fica atrás da capa, à esquerda.
- [ ] **Passo 4: Rodar `npx vitest run`.** Esperado: PASSA.
- [ ] **Passo 5: Commit.** `"feat(visual): card de jogo premium"`.

---

### Task 3: Fileiras com setas, bordas esmaecidas e Top 10

**Arquivos:**
- Criar: `src/components/RowScroller.tsx` (`"use client"`)
- Modificar: `src/components/GameRow.tsx`, `src/lib/catalog/home.ts`, `src/app/page.tsx`
- Testar: `src/components/__tests__/GameRow.test.tsx` (novo; mova para ele os testes de `GameRow` que hoje estão em `GameCard.test.tsx`), `src/lib/catalog/__tests__/home.test.ts`

**Interfaces:**
- Consome: `GameCard` com `rank` (Tarefa 2).
- Produz:
  - `<RowScroller label={string}>{children}</RowScroller>`: lista com rolagem lateral, botões com `aria-label` **"Ver anteriores"** e **"Ver próximos"**, que chamam `scrollBy({ left: ±0.9 × clientWidth, behavior: "smooth" })` (com `"auto"` quando há reduzir movimento), e bordas que esmaecem por máscara CSS. Os botões aparecem só a partir de `md`.
  - `<GameRow title games ranked?: boolean />`: com `ranked`, passa `rank={i + 1}` a cada card.
  - `HomeData` muda: **`heroes: TrendingGame[]`** (posições 1–5) e **`top10: GameSummary[]`** (posições 1–10) substituem `hero` e `trending`. `styleRows`, `evergreen` e `error` continuam iguais.

- [ ] **Passo 1: Escrever os testes que devem falhar.**
  - `GameRow` sem jogos não renderiza nada; com título, renderiza o heading.
  - **Atenção 4:** `GameRow` com `ranked` e 3 jogos mostra os ranks 1, 2 e 3 e nenhum "4".
  - `RowScroller`: com `Element.prototype.scrollBy` mockado, clicar em "Ver próximos" chama `scrollBy` com `left > 0`, e "Ver anteriores" com `left < 0`.
  - `home.test.ts`: com 12 jogos em alta, `heroes` tem os ids 1–5 e `top10` tem os ids 1–10. Se o ranking em alta falhar, `error` é `true`, e `heroes` e `top10` ficam `[]`. Atualize os testes que usavam `hero` e `trending`.
- [ ] **Passo 2: Rodar `npx vitest run src/components src/lib/catalog`.** Esperado: FALHA.
- [ ] **Passo 3: Implementar.** Em `page.tsx`, use `heroes` para o destaque, ainda com `<Hero game={heroes[0]} />` até a Tarefa 4, e `<GameRow title="Top 10 em alta" games={top10} ranked />`. `getHomeData` passa a pedir `getEmAlta(10)`.
- [ ] **Passo 4: Rodar `npx vitest run`.** Esperado: PASSA.
- [ ] **Passo 5: Commit.** `"feat(visual): fileiras com setas e Top 10"`.

---

### Task 4: Carrossel de destaque

**Arquivos:**
- Criar: `src/components/HeroCarousel.tsx` (`"use client"`)
- Remover: `src/components/Hero.tsx`
- Modificar: `src/app/page.tsx`, `src/app/__tests__/home-and-error.test.tsx`
- Testar: `src/components/__tests__/HeroCarousel.test.tsx`

**Interfaces:**
- Consome: `TrendingGame`, `ratingTone`, `HomeData.heroes`.
- Produz: `<HeroCarousel games={TrendingGame[]} intervalMs?={number /* padrão 6000 */} />`. A raiz é uma `section` com `aria-roledescription="carrossel"` e `aria-label="Destaques em alta"`; cada slide tem `aria-roledescription="slide"` e `aria-label="N de M: <nome>"`.

- [ ] **Passo 1: Escrever os testes que devem falhar** (timers falsos, `window.matchMedia` mockado).
  - Mostra o slide 1 (o nome do 1º jogo visível e o link "Ver jogo" para `/jogo/<slug>`). Depois de 6000 ms, o slide ativo é o 2; depois do 5º, volta ao 1º.
  - Clicar no pontinho 3 (`aria-label="Ir para o destaque 3"`) mostra o slide 3.
  - Com a tecla `ArrowRight` focada no carrossel, avança; com `ArrowLeft`, volta.
  - `mouseEnter` pausa a troca automática e `mouseLeave` retoma. O botão "Pausar destaques" alterna para "Continuar destaques".
  - **Atenção 2:** com `matchMedia("(prefers-reduced-motion: reduce)").matches === true`, depois de 12000 ms continua no slide 1.
  - **Atenção 1:** com `games=[]`, não renderiza nada. Com 1 jogo, não há pontinhos nem botão de pausar, e o slide não muda depois de 12000 ms.
  - Slide ativo: `aria-hidden` ausente; slides inativos: `aria-hidden="true"` e o link com `tabIndex={-1}`.
- [ ] **Passo 2: Rodar `npx vitest run src/components/__tests__/HeroCarousel.test.tsx`.** Esperado: FALHA.
- [ ] **Passo 3: Implementar.** Slides empilhados com troca por `opacity` e `transform`. A arte fica de fundo em tela larga (`heroUrl`, `<img>`); a capa aparece à direita a partir de `md`; nota colorida, até 2 gêneros e o botão "Ver jogo" em `.bg-brand-gradient`. Depois troque o `Hero` pelo `HeroCarousel` em `page.tsx`, remova `Hero.tsx` e ajuste o teste da página inicial para procurar o nome do 1º destaque.
- [ ] **Passo 4: Rodar `npx vitest run`.** Esperado: PASSA.
- [ ] **Passo 5: Commit.** `"feat(visual): carrossel de destaques"`.

---

### Task 5: Cabeçalho de vidro com atalhos de estilos

**Arquivos:**
- Modificar: `src/components/Header.tsx`
- Testar: `src/components/__tests__/Header.test.tsx`

**Interfaces:**
- Consome: `HOME_STYLE_SLUGS`, `getStyle` (de `styles.ts`), `SearchBox`.

- [ ] **Passo 1: Escrever os testes que devem falhar** (mocke `next/navigation` como no teste do `SearchBox`).
  - O logo é um link para `/` com o texto "GameSite" e um `svg` com `aria-hidden="true"`.
  - Existe uma `nav` com `aria-label="Estilos"` contendo 6 links, o primeiro "Soulslike" com `href="/estilo/soulslike"` e o último "Corrida" com `href="/estilo/corrida"`.
- [ ] **Passo 2: Rodar o teste.** Esperado: FALHA.
- [ ] **Passo 3: Implementar.** Use `.glass` com `sticky top-0`. O ícone é um controle de jogo estilizado em SVG, com o degradê da marca. A linha de atalhos fica abaixo da busca, com rolagem lateral no celular (`overflow-x-auto`, sem barra visível).
- [ ] **Passo 4: Rodar `npx vitest run`.** Esperado: PASSA.
- [ ] **Passo 5: Commit.** `"feat(visual): cabeçalho de vidro com atalhos de estilos"`.

---

### Task 6: Página do jogo com fundo desfocado e galeria

**Arquivos:**
- Criar: `src/components/Gallery.tsx` (`"use client"`)
- Modificar: `src/app/jogo/[slug]/page.tsx`
- Testar: `src/components/__tests__/Gallery.test.tsx`, `src/app/jogo/__tests__/page.test.tsx`

**Interfaces:**
- Consome: `GameDetail`, `ratingTone`.
- Produz: `<Gallery images={string[]} title={string} />`. Mostra miniaturas como botões (`aria-label="Abrir imagem N de M"`). Clicar abre um `div` com `role="dialog"`, `aria-modal="true"` e `aria-label="Imagens de <title>"`, com os botões "Imagem anterior", "Próxima imagem" e "Fechar".

- [ ] **Passo 1: Escrever os testes que devem falhar.**
  - Clicar na miniatura 2 abre o diálogo mostrando a imagem 2 (`img` com `src` da 2ª). "Próxima imagem" mostra a 3ª; a tecla `ArrowLeft` volta para a 2ª.
  - **Atenção 3:** Esc fecha o diálogo e o foco volta para a miniatura 2 (`document.activeElement`). Com 1 imagem, o diálogo não tem os botões "Imagem anterior" nem "Próxima imagem".
  - Com `images=[]`, não renderiza nada.
  - Página do jogo: a nota tem `data-tone`, e as imagens são renderizadas pela `Gallery` (existe um botão "Abrir imagem 1 de 1"). Os testes atuais da página continuam passando.
- [ ] **Passo 2: Rodar `npx vitest run src/components/__tests__/Gallery.test.tsx src/app/jogo`.** Esperado: FALHA.
- [ ] **Passo 3: Implementar.** O fundo da página do jogo usa `heroUrl` em `fixed`/`absolute`, ocupando a largura, com `blur-2xl`, `scale-110` e `opacity-40` sob um degradê para `zinc-950`. Capa e informações ficam num painel `.glass` `rounded-2xl`. O trailer fica acima da galeria. A galeria trava a rolagem do `body` enquanto está aberta e devolve o foco ao fechar.
- [ ] **Passo 4: Rodar `npx vitest run`.** Esperado: PASSA.
- [ ] **Passo 5: Commit.** `"feat(visual): página do jogo com fundo desfocado e galeria"`.

---

### Task 7: Esqueletos de carregamento, acabamento e conferência visual

**Arquivos:**
- Criar: `src/components/Skeletons.tsx`, `src/app/loading.tsx`, `src/app/jogo/[slug]/loading.tsx`, `src/app/estilo/[slug]/loading.tsx`
- Modificar: `src/components/SortTabs.tsx` (aba ativa com `.bg-brand-gradient`), `src/app/estilo/[slug]/page.tsx` e `src/app/busca/page.tsx` (títulos em `font-display`), `src/app/not-found.tsx` e `src/app/error.tsx` (botão com `.bg-brand-gradient`)
- Testar: `src/components/__tests__/Skeletons.test.tsx`

**Interfaces:**
- Produz: `<RowSkeleton />`, `<HeroSkeleton />` e `<GridSkeleton />`. Cada um tem `role="status"`, `aria-label="Carregando"` e blocos com `animate-pulse` (que o Tailwind desliga sozinho com `motion-reduce:animate-none`, quando adicionado).

- [ ] **Passo 1: Escrever os testes que devem falhar.** Cada esqueleto renderiza um elemento `role="status"` com nome "Carregando". O `GridSkeleton` mostra 12 blocos.
- [ ] **Passo 2: Rodar o teste.** Esperado: FALHA.
- [ ] **Passo 3: Implementar os esqueletos e os `loading.tsx`.** Página inicial: `HeroSkeleton` + 3 `RowSkeleton`. Página do jogo: banner + painel. Página do estilo: título + `GridSkeleton`. Faça também os acabamentos listados em **Arquivos**.
- [ ] **Passo 4: Rodar `npx vitest run`, `npx eslint src` e `npm run build`.** Esperado: os três sem erros.
- [ ] **Passo 5: Conferir o visual.** Com `npm run dev` (ou o servidor já em execução em `:3000`), abra `/`, `/jogo/elden-ring`, `/estilo/soulslike` e `/busca?q=souls` no navegador do usuário. Confira na largura do computador e em cerca de 390 px: carrossel, Top 10, setas e galeria. Peça a opinião do usuário.
- [ ] **Passo 6: Commit.** `"feat(visual): esqueletos de carregamento e acabamento"`.
