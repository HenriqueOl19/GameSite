# GameSite — página do jogo completa (design)

Data: 2026-12-21

## Intenção

O usuário quer o site "MUITO completo". Esta rodada continua a anterior ([ficha do jogo](2026-12-21-ficha-do-jogo-design.md)), no mesmo branch `ficha-do-jogo`. A página do jogo passa a responder a mais perguntas de quem decide o que jogar:

- Quando sai?
- A crítica e os jogadores gostaram?
- Onde compro?
- Que outros jogos da série e do estúdio existem?
- Tem expansão?
- Como é o jogo em movimento?

Ela também ganha um jeito fácil de compartilhar o jogo com amigos.

## Objetivos (o que o usuário aprovou)

1. **Situação do lançamento**, com contagem regressiva para jogos que ainda não saíram.
2. **Duas notas separadas** (crítica e jogadores), cada uma com a quantidade de avaliações.
3. **Onde comprar e links oficiais.**
4. **Fileira "Da mesma franquia".**
5. **Expansões, DLCs e remakes.**
6. **Fileira "Mais do mesmo estúdio".**
7. **Perspectiva e motor do jogo.**
8. **Vários trailers** com seletor por tipo.
9. **Botão "Compartilhar"** e **prévia bonita** no WhatsApp, Discord etc.

10. **Menu de navegação de verdade** no cabeçalho, com 3 páginas novas: **Em alta**, **Lançamentos** e **Todos os estilos**. Pedido depois, na mesma rodada, e aprovado.

Também entra o **fundo em luz ambiente**, já feito no commit `89ca612`: a arte desfocada de ponta a ponta, sem bordas.

## Fora do escopo

Preços e promoções (o IGDB não tem), links de afiliado (a licença não permite), avaliações escritas pelos usuários do site, contas e login, lista "Quero jogar", filtros, calendário, app instalável. A tradução de nomes de DLCs e de títulos de vídeos fora da tabela abaixo também fica de fora.

## O que faria isso fracassar

- **A página ficar pesada.** Vários iframes do YouTube carregando juntos, ou consultas extras atrasando a página. Os trailers carregam só a miniatura até o clique.
- **Afirmar o que não se sabe.** Contagem para jogo com data incerta, nota sem avaliações, loja que o IGDB não informa. Sem dado, a parte some.
- **Link errado ou perigoso.** Só aparecem links que o IGDB informa, sempre `https`, abrindo em nova aba com `rel="noopener noreferrer"`. Nada de afiliado.
- **Uma consulta extra falhar e derrubar a página.** As fileiras de franquia e de estúdio falham sozinhas, sem levar o resto junto.
- Copiar logotipos de lojas. Os ícones são desenhos próprios, como os de plataforma.

## Restrições

- Nenhuma dependência nova.
- IGDB não comercial: sem anúncios, sem cobrança, sem afiliados.
- Interface em pt-BR. Ícones em SVG inline. Tudo acessível pelo teclado e por leitores de tela.
- O `main` publica sozinho na Vercel: nada entra nele sem o usuário pedir.

## Abordagens

Só existe um jeito sensato para os dados: buscar no IGDB junto com o jogo, como o site já faz. São campos a mais na consulta do jogo, mais duas consultas extras (franquia e estúdio) feitas em paralelo com a do tempo para zerar, todas com o cache de 1 dia. Alternativas descartadas:

- **Carregar as fileiras no navegador, depois da página:** mais complexo e mais lento para quem abre.
- **Uma página separada por aba (trailers, DLCs…):** fragmenta o que o usuário quer ver numa página só.

## Como funciona

Valores do IGDB conferidos em respostas reais em 2026-12-21, com Elden Ring e Grand Theft Auto VI.

### 1. Situação do lançamento

Dados: `first_release_date` e `release_dates.date`, `release_dates.date_format`, `release_dates.y`, `release_dates.m`. Formatos de `date_format`:

| valor | formato |
|---|---|
| 0 | data exata |
| 1 | ano e mês |
| 2 | só o ano |
| 3–6 | trimestres 1 a 4 |
| 7 | a definir |

**Qual data vale (decisão minha, depois da revisão):**
1. Se existe `first_release_date`, ela é a data. O IGDB já a calcula como o lançamento mais cedo. O formato é o da `release_dates` com essa mesma `date`. Sem nenhuma correspondente, conta como data exata (formato 0). Isso cobre jogos antigos que têm `first_release_date` e nenhuma `release_dates`.
2. Sem `first_release_date`, vale a `release_dates` com a menor `date`. Se nenhuma tiver `date`, vale a que tiver `y` (o menor `y`, com o seu formato).
3. Sem nada disso, "Data a definir".

**Frases** (datas por extenso em pt-BR, no fuso UTC, porque o IGDB guarda o dia em UTC):

| Situação | Frase |
|---|---|
| Data exata no passado ou hoje | "Lançado em 25 de fevereiro de 2022" |
| Data exata no futuro | "Lança em 19 de novembro de 2027" + destaque "faltam 333 dias" ("falta 1 dia" no singular) |
| Só mês (formato 1), no futuro | "Previsto para novembro de 2027" |
| Só ano (formato 2), no futuro | "Previsto para 2027" |
| Trimestre (3–6), no futuro | "Previsto para o 1º trimestre de 2027" |
| Formato 7, ou sem nenhuma data | "Data a definir" |

Um formato impreciso (1 a 6) que já passou mostra "Lançado em 2022", só com o ano. A frase substitui o ano na linha "2022 · FromSoftware" do painel, que vira "Lançado em 25 de fevereiro de 2022 · FromSoftware". A contagem de dias é calculada quando a página é gerada, que acontece no máximo uma vez por dia. Ela pode atrasar até 1 dia, e isso é aceito.

### 2. Duas notas

Dados: `aggregated_rating` e `aggregated_rating_count` (crítica), `rating` e `rating_count` (jogadores).

- O selo único ao lado do nome sai. No lugar, duas pílulas abaixo do nome: "Crítica **97** · 10 análises" e "Jogadores **93** · 2.388 avaliações".
- As notas são arredondadas e usam as mesmas cores dos cards: verde ≥ 75, amarelo 50–74, vermelho < 50.
- Números de avaliações com separador de milhar pt-BR (2.388). Singular: "1 análise", "1 avaliação".
- Sem nota ou com contagem 0, a pílula some. Sem as duas, nada aparece.
- Os cards das fileiras continuam com a nota única de hoje (`total_rating`).

### 3. Onde comprar e links oficiais

Dados: `websites.url` e `websites.type`. A tabela de tipos foi conferida em `website_types`.

**Lojas, nesta ordem:**

| type | Rótulo |
|---|---|
| 13 | Steam |
| 16 | Epic Games Store |
| 17 | GOG |
| 23 | PlayStation Store |
| 22 | Xbox |
| 24 | Nintendo eShop |
| 12 | Google Play |
| 10 ou 11 | App Store (só um, mesmo que venham os dois) |
| 15 | itch.io |

**Links oficiais:** 1 "Site oficial" e 18 "Discord". Os outros tipos (Wikipédia, redes sociais, Twitch, wikis) não aparecem.

- Seção "Onde comprar" logo abaixo do painel: botões com o ícone próprio da loja e o rótulo. Os links oficiais ficam numa linha menor embaixo.
- Só URLs `https:`. Qualquer outra é ignorada. Lojas repetidas mostram só o primeiro link.
- **Versão brasileira da loja:** nos links da PlayStation Store e do Xbox, o trecho de idioma `/en-us/` (em qualquer caixa) vira `/pt-br/` ou `/pt-BR/`, respeitando a caixa original. Os outros links ficam como vieram.
- Abrem em nova aba, com `target="_blank"` e `rel="noopener noreferrer"`. O nome acessível avisa: "Steam (abre em nova aba)".
- Sem nenhuma loja e sem links oficiais, a seção some.

### 4. Da mesma franquia

- Franquia: `franchises[0].id`. Sem franquia, usa `collections[0].id`.
- Consulta: jogos `where franchises = (id)` (ou `collections = (id)`), com os filtros comuns do site (sem adultos, sem DLCs nem versões), excluindo o próprio jogo, `sort first_release_date desc`, `limit 20`.
- Fileira "Da mesma franquia". Os cards são os mesmos de hoje, com nota e ícones de plataforma.
- **Sem repetição com a seção de extras (decisão minha):** jogos que já aparecem em "Expansões e conteúdo extra" (por exemplo, um remake) não entram nesta fileira, nem na do estúdio.
- Sem franquia, ou com 0 jogos depois de excluir o atual, a fileira some.

### 5. Expansões, DLCs e remakes

Dados: `expansions`, `standalone_expansions`, `dlcs`, `remakes` e `remasters`, com `name`, `slug`, `cover.image_id` e `first_release_date`.

```
 Expansões e conteúdo extra
  Expansões                DLCs                  Remakes e remasterizações
  [capa] Shadow of the     [capa] Tarnished      [capa] Nome (ano)
         Erdtree (2024)           Pack (2022)
```

- Três grupos, cada um some se estiver vazio:
  - "Expansões", com `expansions` e `standalone_expansions`;
  - "DLCs";
  - "Remakes e remasterizações".
- Cada item é um mini-card horizontal (capa pequena, nome e ano) com link para a página dele no site.
- Até 12 itens por grupo, do mais recente para o mais antigo.
- Itens adultos não aparecem: a mesma regra do site, pelo tema 42.
- Sem nenhum grupo, a seção some.

### 6. Mais do mesmo estúdio

- Estúdio: a primeira empresa de `involved_companies` com `developer = true`. Hoje o site já usa o nome dela.
- Consulta: jogos `where involved_companies.company = (id) & involved_companies.developer = true`, com os filtros comuns, excluindo o próprio jogo, `sort total_rating_count desc`, `limit 20`.
- Fileira "Mais da {estúdio}", por exemplo "Mais da FromSoftware". Fica depois da fileira de franquia.
- **Sem repetição:** jogos que já estão na fileira de franquia não aparecem aqui.
- Sem estúdio, ou vazia depois de excluir, a fileira some.
- Se a consulta da franquia ou a do estúdio falhar, só aquela fileira some. A página não cai.

### 7. Perspectiva e motor

Dados: `player_perspectives.id` e `game_engines.name`.

| id | Perspectiva |
|---|---|
| 1 | Primeira pessoa |
| 2 | Terceira pessoa |
| 3 | Visão de cima / isométrica |
| 4 | Visão lateral |
| 5 | Texto |
| 6 | Sonoro |
| 7 | Realidade virtual |

- Uma linha pequena no painel, abaixo dos gêneros, com ícones próprios: "Terceira pessoa · Motor Dantelion".
- Vários valores são separados por " · ". O motor vem com o nome do IGDB, prefixado por "Motor". Ids de perspectiva desconhecidos são ignorados.
- Sem nenhum dos dois, a linha some.

### 8. Vários trailers

Dados: `videos.name` e `videos.video_id`.

**Tradução dos nomes:**

| IGDB | Na tela |
|---|---|
| Trailer | Trailer |
| Gameplay Trailer, Gameplay Video | Gameplay |
| Announcement Trailer | Anúncio |
| Teaser | Teaser |
| Launch Trailer | Lançamento |
| Release Date Trailer | Data de lançamento |
| Dev Diary | Diário de desenvolvimento |
| Cinematic Trailer | Cinemático |
| Game Intro | Abertura |
| Accolades Trailer | Elogios da crítica |
| Early Access Trailer | Acesso antecipado |

Qualquer outro nome, inclusive "undefined" ou vazio, vira "Vídeo".

- **Ordem das abas:** Anúncio, Trailer, Gameplay, Lançamento, Data de lançamento, Teaser, Cinemático, Elogios da crítica, Acesso antecipado, Diário de desenvolvimento, Abertura, Vídeo. Dentro do mesmo rótulo, a ordem do IGDB.
- Rótulos repetidos são numerados: "Trailer", "Trailer 2", "Trailer 3". No máximo 8 vídeos; `video_id` repetidos são descartados.
- **Seletor:** abas acessíveis (`role="tablist"`, setas ← → no teclado) acima do player. Com um vídeo só, não há abas.
- **Player:** mostra a miniatura do YouTube (`https://i.ytimg.com/vi/<id>/hqdefault.jpg`) com um botão grande ▶ "Assistir: <rótulo>". O iframe `youtube-nocookie.com/embed/<id>?autoplay=1` só é criado ao clicar. Trocar de aba volta para a miniatura do vídeo escolhido.
- Fica no lugar do trailer único de hoje, na seção "Imagens e trailer", que passa a se chamar "Trailers e imagens".

### 9. Compartilhar e prévia

**Botão "Compartilhar"** no painel, ao lado do resumo:

- Onde `navigator.share` existe (celular), abre o menu do aparelho com título e link da página.
- Senão, copia o link (`navigator.clipboard.writeText`) e mostra "Link copiado!" por 2 s, num aviso `role="status"`.
- Se a pessoa cancelar o menu do aparelho, nada acontece e nenhum erro aparece.

**Prévia** (`generateMetadata`):

- `openGraph`: título "Nome — GameSite", descrição e imagem. A imagem é a arte grande (`heroUrl`) ou, sem ela, a capa.
- `twitter.card = "summary_large_image"`.
- A descrição é o resumo em português quando houver tradução (a mesma função `traduzirResumo`, que já usa o cache), senão o original. São no máximo 200 caracteres, cortados na palavra, com "…".
- Sem resumo: "Veja notas, plataformas e onde jogar Nome no GameSite."

### Ordem final da página

```
 [fundo luz ambiente]
 painel: capa · nome · notas · lançamento · estúdio · gêneros · perspectiva/motor
         · plataformas · resumo · [Compartilhar]
 Onde comprar (+ links oficiais)
 4 cartões: português · classificação · tempo · modos
 Trailers e imagens (abas + player; galeria)
 Expansões e conteúdo extra
 Da mesma franquia
 Mais da {estúdio}
 Se você curtiu este, experimente
```

### 10. Menu de navegação e páginas novas

Hoje o cabeçalho tem o logo, a busca e uma fileira com 6 atalhos de estilo. Ela é substituída por um menu.

```
 Computador:
 [🎮 GameSite]  Início   Em alta   Lançamentos   Estilos ▾        [🔍 Buscar…]
                                                    │
               ┌────────────────────────────────────┴──────────────────────┐
               │ Populares: Soulslike · Roguelike · RPG · Metroidvania …   │
               │ Gêneros    │ Temas          │ Estilos                    │
               │ Ação       │ Mundo aberto   │ Soulslike                  │
               │ …          │ …              │ …        Ver todos →       │
               └───────────────────────────────────────────────────────────┘

 Celular:
 [🎮 GameSite]                                   [🔍] [☰]
```

**Itens do menu:**

| Item | Destino |
|---|---|
| Início | `/` |
| Em alta | `/em-alta` (nova) |
| Lançamentos | `/lancamentos` (nova) |
| Estilos ▾ | abre o painel de estilos |

- O item da página atual fica destacado: `aria-current="page"`, sublinhado com o degradê da marca. "Estilos" fica destacado em `/estilos` e em `/estilo/*`.
- **Painel "Estilos":**
  - É um botão com `aria-expanded` e `aria-controls`.
  - Ao abrir, mostra no topo os 6 de `HOME_STYLE_SLUGS` como "Populares", e abaixo três colunas com **todos** os estilos de `STYLES`, agrupados por `source`:
    - "Gêneros" (`genre`, hoje 23);
    - "Temas" (`theme`, 21);
    - "Estilos" (`keyword`, 14).
  - Cada coluna em ordem alfabética pt-BR. No pé, "Ver todos os estilos →" para `/estilos`.
  - Fecha com Esc (o foco volta ao botão), com clique fora e ao escolher um link.
  - É um painel de links, não um `role="menu"`: a navegação é pelo Tab normal.
- **Celular (abaixo de `md`):**
  - Os itens do menu dão lugar a um botão ☰ "Abrir menu".
  - O botão abre um painel lateral (`role="dialog"`, `aria-modal`, título "Menu") com: Início, Em alta, Lançamentos, Todos os estilos e os 6 populares.
  - Fecha com Esc, com o botão "Fechar menu", com clique no fundo e ao navegar. O foco volta ao ☰ e a rolagem da página fica travada enquanto está aberto.
  - No celular, a busca continua no cabeçalho como hoje.
- A fileira de atalhos de estilo sai do cabeçalho.

**Página "Em alta" (`/em-alta`):**
- Título "Em alta agora", com a frase "Os jogos lançados nos últimos 12 meses que mais gente está jogando agora."
- Grade com até **50** jogos de `getEmAlta(50)`, cada card numerado (1º, 2º…) como no Top 10. Se o ranking vier com menos, mostra os que houver, sem buracos na numeração.
- Mesmo cache da página inicial (6 h). Se o ranking falhar, cai na página de erro, como a inicial.

**Página "Lançamentos" (`/lancamentos`):**
- Duas seções:
  - **"Acabaram de sair":** jogos lançados nos **últimos 30 dias**, do mais popular para o menos popular. Usa o mesmo ranking de popularidade do "em alta", só com a janela de 30 dias. Até 24 jogos.
  - **"Em breve":** jogos com lançamento depois de hoje e até **180 dias** à frente, ordenados por `hypes` (expectativa no IGDB), maior primeiro. Até 24 jogos. Cada card mostra a frase de lançamento da seção 1 no lugar do ano ("19 de novembro" e "faltam 333 dias", ou "Previsto para 2027").
- Os filtros comuns do site valem nas duas. Uma seção vazia mostra "Nenhum jogo por aqui agora." Se uma consulta falhar, só aquela seção mostra "Não foi possível carregar agora.".
- Cache de 6 h.

**Página "Todos os estilos" (`/estilos`):**
- Título "Todos os estilos". Três seções (Gêneros, Temas, Estilos) com cartões de vidro em grade, um por estilo, levando a `/estilo/<slug>`.
- Cada cartão mostra o nome. Mostra também a descrição quando o estilo tem uma (hoje 6 dos 58 têm); senão, o tipo ("Gênero", "Tema" ou "Estilo").
- Página estática, sem consultas ao IGDB.

**Esqueletos de carregamento** para `/em-alta` e `/lancamentos`, com um único aviso "Carregando", como nas outras páginas.

## O que fica para quem constrói

- Os desenhos dos ícones de lojas, perspectivas e compartilhar, desde que próprios.
- Nomes de arquivos, componentes e funções.
- O estilo exato das pílulas, botões e mini-cards, seguindo o visual premium.
- Como dividir os campos novos entre a consulta do jogo e as consultas extras.
