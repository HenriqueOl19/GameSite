# Busca com filtros, Minha lista e Comparar — design

**Data:** 2026-12-22 · **Branch:** `busca-lista-comparar` (sai de `correcoes-rank-e-menu`)

## Intenção

Fazer o GameSite deixar de ser só vitrine e virar uma ferramenta para **decidir o que jogar**. O público é quem procura um jogo por gosto ("RPG no Switch com legenda em português e nota alta"), guarda o que interessa para depois e fica em dúvida entre dois ou três títulos.

## Objetivos

1. **Busca com filtros combinados** (`/busca`): texto opcional mais filtros de plataforma, estilo, ano, nota mínima, português e classificação indicativa máxima; escolha de ordem; tudo guardado na URL.
2. **Minha lista sem login:** salvar jogos como *Quero jogar*, *Jogando* ou *Zerei*, guardados no navegador, com a página `/minha-lista`.
3. **Comparar 2 ou 3 jogos** (`/comparar?jogos=a,b,c`): um botão "Comparar" em **qualquer card** e na página do jogo, uma barra fixa no rodapé que junta até 3 jogos, e uma tabela lado a lado com o melhor de cada linha destacado.

## Fora do escopo

- Login, contas ou sincronização entre aparelhos. A lista do celular e a do computador são separadas, e a página avisa isso.
- Preços, recomendações automáticas, notas próprias.
- Mudanças nas outras páginas além dos botões nos cards e na página do jogo.

## O que não pode acontecer

- Botões dentro dos cards que quebrem o link do card (botão dentro de `<a>`) ou que roubem o clique de quem só quer abrir o jogo.
- Diferença de renderização entre servidor e navegador: o estado salvo só existe no navegador, então o HTML do servidor mostra sempre o estado "não salvo / não comparando" e o navegador atualiza depois.
- Perder a lista por causa de um dado corrompido no navegador: um valor inválido é ignorado e o site continua funcionando.

## Restrições

- Next.js 16 (App Router, `cacheComponents: false`), React 19, Tailwind 4 e Vitest. Nenhuma dependência nova.
- IGDB: uso não comercial, consultas por `igdbQuery` com cache e `baseFilters()`. Sem anúncios e sem afiliados.
- pt-BR em tudo, uso completo pelo teclado e SVGs próprios.

## Abordagens consideradas

- **Comparar:** (a) um botão em qualquer card ou página, com uma barra no rodapé — **escolhida pelo usuário**, por ser mais flexível; (b) comparar só a partir da Minha lista — mais simples, mas obriga a salvar antes.
- **Onde guardar a lista:** (a) `localStorage` do navegador — **escolhida**, porque não precisa de login nem de servidor; (b) conta com banco de dados — fica para depois.
- **Filtros:** (a) consultados no servidor e guardados na URL (`?plataforma=…&estilo=…`) — **escolhida**, porque dá para compartilhar, funciona sem JavaScript e reaproveita o cache; (b) filtrar no navegador uma lista já baixada — limitado ao que foi baixado.

## 1. Busca com filtros (`/busca`)

**Tela (de cima para baixo):**
- O título é "Buscar jogos", ou "Resultados para "{texto}"" quando há texto.
- Um formulário (GET, funciona sem JavaScript) com:
  - **Texto** (opcional).
  - **Plataforma:** Todas / PC / PlayStation / Xbox / Nintendo / Celular.
  - **Estilo:** um seletor com todos os estilos de `styles.ts`, agrupados em Gêneros, Temas e Estilos.
  - **Ano:** campos "de" e "até", de 1980 ao ano atual mais 2.
  - **Nota mínima:** Qualquer / 60 / 70 / 80 / 90.
  - **Português:** a caixa "Com português (interface, legenda ou áudio)".
  - **Classificação até:** Qualquer / L / 10 / 12 / 14 / 16 / 18.
  - **Ordenar:** Mais populares / Melhor nota / Mais recentes.
  - Os botões "Buscar" e "Limpar filtros".
- Acima da grade ficam os filtros ativos, em etiquetas removíveis (cada uma é um link sem aquele filtro).
- A grade de cards tem 30 por página, com "Carregar mais" (`&pagina=N`), como na página de estilo.
- Quando há texto, aparecem também os estilos encontrados, como hoje.

**URL:** `q`, `plataforma` (slugs de `platformSlug`), `estilo` (slug), `de`, `ate`, `nota`, `pt=1`, `classificacao` (L, 10, 12, 14, 16 ou 18), `ordem` (`populares` | `nota` | `recentes`) e `pagina`. Valores inválidos são ignorados em silêncio.

**Consulta ao IGDB** (`explorarJogos(filtros, pagina)` em `catalog.ts`), usando `baseFilters()` com:
- plataforma por `platformWhere()`;
- estilo por `styleWhereClause()`;
- ano: `first_release_date >= 1º de janeiro de "de"` e `< 1º de janeiro de ("até" + 1)`, em UTC;
- nota: `total_rating >= N`;
- português: `language_supports.language = 21`, o pt-BR;
- classificação: `age_ratings.rating_category = (ids até o escolhido)`. Os ids conferidos são 28 = L, 29 = 10, 30 = 12, 31 = 14, 32 = 16 e 33 = 18. Jogos sem ClassInd ficam de fora quando esse filtro está ligado.
- ordem: populares = `total_rating_count desc`, nota = `total_rating desc` (com `total_rating_count >= 5` para fugir de notas com poucos votos), recentes = `first_release_date desc` (com `first_release_date <= hoje`).

Com texto, o IGDB usa `search "…"`, que **não aceita `sort`**: a ordem vira "relevância", e o seletor de ordem fica desativado, com a dica "Com texto, a ordem é por relevância". Sem texto e sem filtro, a página mostra os mais populares.

A consulta busca 31 itens e mostra 30, e o 31º indica que há mais. O cache é `REVALIDATE.search`. Se o IGDB falhar, aparece "Não foi possível carregar os jogos agora.", e o formulário continua lá.

A caixa de busca do topo continua igual: a sugestão ao digitar segue como está, e Enter leva a `/busca?q=…`.

Verificado em 2026-12-22: a combinação gênero + família de plataforma + `language_supports.language` + `total_rating` + ano funciona numa consulta só.

## 2. Minha lista

**Dados no navegador** (`localStorage`, chave `gamesite:lista`):
```
{ "v": 1, "jogos": { "<slug>": { "id", "slug", "name", "coverUrl", "year", "rating", "genres", "platformFamilies", "status": "quero" | "jogando" | "zerei", "addedAt": 1766400000000 } } }
```
- Os dados são lidos e gravados por um módulo pequeno, com testes.
- Há um "store" com `useSyncExternalStore`, que atualiza entre componentes e entre abas pelo evento `storage`.
- No servidor e na primeira renderização, o estado é sempre "vazio".
- Um JSON inválido ou uma versão desconhecida contam como lista vazia, e nada quebra.
- O `localStorage` indisponível (modo privado) funciona só em memória, sem erro.
- Cada item guarda **todos os campos de `GameSummary`**, para os cards da lista ficarem iguais aos do resto do site sem consultar o IGDB. É uma foto do momento em que o jogo foi salvo: a nota pode ficar um pouco desatualizada, e isso é aceito.
- O store tem **três estados**: *não lido* (no servidor e na primeira renderização), *vazio* e *com itens*. Enquanto não leu, a `/minha-lista` mostra um esqueleto (sem "Sua lista está vazia" piscando), e o selo do menu não aparece.

**Na página do jogo:** um botão "♡ Salvar na lista" no painel, ao lado de "Compartilhar".
- Ele abre um menu pequeno com Quero jogar / Jogando / Zerei e, se o jogo já está salvo, "Remover da lista".
- Salvo, o botão mostra a situação ("✓ Jogando").
- O menu abre e fecha pelo teclado, e Esc fecha e devolve o foco ao botão.

**Nos cards:** um botão redondo pequeno, com um coração, no canto superior esquerdo da capa (o canto direito é da nota).
- O clique salva como "Quero jogar", ou remove se o jogo já está salvo.
- O nome acessível é "Salvar Elden Ring na lista" ou "Remover Elden Ring da lista".
- O botão aparece ao passar o mouse ou ao focar o card, e fica sempre visível em telas de toque e quando o jogo está salvo.

**Página `/minha-lista`:**
- O título é "Minha lista".
- Abas "Todos (N)", "Quero jogar (N)", "Jogando (N)" e "Zerei (N)", no padrão de abas acessível.
- Grade de cards com os dados guardados (sem consultar o IGDB). Cada card tem um seletor de situação e um "Remover".
- Vazia: "Sua lista está vazia. Use o ♡ nos jogos para salvar." com um link para "Em alta".
- Uma nota discreta: "A lista fica salva neste navegador. Em outro aparelho, a lista é outra."
- A página é um Client Component dentro de uma página estática (sem dados do servidor).

**No menu:** "Minha lista" entra no menu do computador (depois de Lançamentos) e no menu do celular. O número de jogos aparece como selo, mas só no navegador.

## 3. Comparar

**Seleção** (`localStorage`, chave `gamesite:comparar`):
- Formato: `{ "v": 1, "jogos": [{ id, slug, name, coverUrl }] }`, com no máximo 3, na ordem em que foram adicionados.
- Usa o mesmo tipo de "store" da Minha lista.

**Botão "Comparar":**
- **Nos cards:** um botão redondo pequeno abaixo do coração, com um ícone de balança.
  - O nome acessível é "Comparar Elden Ring" ou "Tirar Elden Ring da comparação".
  - Com 3 já escolhidos, um 4º clique não adiciona e mostra o aviso "Você já escolheu 3 jogos. Tire um para adicionar outro." num `role="status"` da barra.
- **Na página do jogo:** um botão "Comparar" ao lado de "Salvar na lista".

**Barra de comparação:**
- Fica fixa no rodapé, em todas as páginas, e aparece com 1 jogo ou mais.
- Mostra miniaturas dos escolhidos, cada uma com um "×" para tirar, e lugares vazios tracejados até 3.
- Tem o texto "Escolha mais 1 jogo para comparar" quando há só 1, o botão "Comparar agora" (link para `/comparar?jogos=a,b,c`, ativo com 2 ou mais) e "Limpar".
- Na página `/comparar` ela não aparece.
- No celular ocupa a largura toda e tem a altura mínima necessária. A página ganha um espaço embaixo para a barra não cobrir conteúdo.

**Página `/comparar?jogos=slug1,slug2,slug3`:**
- No servidor, busca `getJogo` de cada slug em paralelo (com cache). No máximo 3, ignorando slugs inválidos e repetidos.
- Com menos de 2 jogos válidos: "Escolha pelo menos 2 jogos para comparar. Use o botão ⚖ nos cards." com um link para "Em alta".
- **Tabela** (uma coluna por jogo):
  - Cabeçalho com capa e nome (link para o jogo) e um "Tirar" que gera o link sem aquele jogo.
  - Linhas: Nota da crítica · Nota dos jogadores · Lançamento · Estúdio · Plataformas (ícones) · Português (o texto do cartão "Em português?") · Classificação (selo ClassInd) · Tempo para zerar (história principal) · Modos de jogo · Estilos (primeiras tags).
- **Destaque do melhor:**
  - maior nota da crítica e maior nota dos jogadores;
  - menor tempo para zerar, com a etiqueta "mais curto" (mais curto não é melhor para todo mundo, então só se informa);
  - mais plataformas, contando as **5 famílias** (PC, PlayStation, Xbox, Nintendo, Celular), as mesmas dos ícones da linha. Empates são comuns e todos recebem o destaque;
  - melhor suporte a português (pt-BR com áudio > pt-BR com legenda > pt-BR só interface > pt-PT > nenhum).
  - O destaque é um fundo suave mais um ícone com texto ("Maior nota"), não só cor.
  - Em caso de empate, todos os empatados recebem o destaque; um valor ausente não recebe.
- No celular, a tabela rola na horizontal, com a primeira coluna (o nome da linha) fixa.
- O título da aba é "Comparar: A × B × C — GameSite". A URL pode ser compartilhada, e quem abre vê a mesma comparação.
- Ao abrir `/comparar?jogos=…`, a seleção salva no navegador passa a ser a da URL, para que a barra e a página fiquem coerentes.

## 4. Cards

`GameCard` passa a ter um contêiner `relative` com o `Link` e, **ao lado dele, não dentro dele**, um Client Component `CardActions` posicionado por cima da capa (salvar e comparar).
- Os cards de "Minha lista" e da tabela de comparação usam os mesmos botões.
- O resto do card não muda: ranking, selo de contagem e ícones de plataforma.
- Na `/comparar`, o cabeçalho de cada coluna **não é um GameCard**: tem só o coração (salvar) e o link "Tirar", que muda a URL. Não há botão de comparar ali, então a seleção e a página não se desencontram.

## Decisões deixadas para quem implementa

- Nomes internos, divisão de arquivos e estilos visuais, seguindo o visual atual (vidro escuro, degradê violeta-ciano, cards arredondados).
- Animações sutis da barra, sem animação quando o sistema pede "reduzir movimento".
- Ícones próprios em SVG (coração, balança, ×).

## Decisões tomadas na revisão do documento

Estas foram decisões minhas, não pedidos explícitos do usuário.

1. Na `/comparar`, cada coluna tem só "salvar" e o link "Tirar", sem botão de comparar.
2. A Minha lista tem um estado "não lido", com esqueleto, para não piscar "lista vazia".
3. "Mais plataformas" conta as 5 famílias.
4. A lista guarda todos os campos do card (`GameSummary`) desde a versão 1.
