# GameSite — catálogo de jogos em alta (design)

Data: 2026-12-21

## Intenção

Um site em português para gamers que querem saber **o que jogar em seguida**. Ele atende a duas necessidades:

1. **Descobrir o que está em alta agora**, segundo o ranking de popularidade do IGDB.
2. **Achar jogos parecidos** com um jogo que a pessoa jogou e curtiu ("joguei Elden Ring") ou com um estilo de que ela gosta ("soulslike").

Todos os dados vêm da API do IGDB (https://api-docs.igdb.com/). Primeiro vem o site; um app de celular pode vir depois.

## Objetivos

- Página inicial em formato de **vitrine, estilo loja**: o jogo nº 1 em alta em destaque, seguido de fileiras de capas.
- Uma **busca única no cabeçalho**, que aceita tanto nome de jogo quanto estilo e sugere os dois enquanto a pessoa digita.
- **Página do jogo** com os jogos parecidos.
- **Página do estilo** com os jogos daquele estilo.
- Site rápido e com boa aparência, no ar com hospedagem gratuita.

## Fora da primeira versão

Contas de usuário, favoritos, listas pessoais, comentários, preços e links de lojas, recomendações personalizadas e o app de celular. *(Proposta minha; o usuário não se opôs.)*

## O que faria o projeto fracassar, mesmo funcionando

- Mostrar como "em alta" jogos que claramente não estão em alta (ranking velho ou mal escolhido).
- Expor a chave do IGDB no navegador.
- Estourar o limite do IGDB e quebrar o site quando houver mais visitantes.
- Ser lento a ponto de a vitrine parecer vazia ao carregar.

## Restrições

- **Autenticação:** é preciso uma conta Twitch com app registrado (tipo *Confidential*) para obter o Client ID e o Client Secret. O token é obtido com `POST https://id.twitch.tv/oauth2/token` (client_credentials) e dura cerca de 60 dias. Cada chamada envia `Client-ID` e `Authorization: Bearer <token>`.
- **Nada de chamadas pelo navegador:** o IGDB bloqueia CORS e o segredo precisa ficar no servidor. Todas as chamadas passam pelo nosso servidor.
- **Limite:** 4 requisições por segundo e no máximo 8 simultâneas; acima disso o IGDB responde 429.
- **Licença:** a API é gratuita apenas para uso **não comercial** (Twitch Developer Service Agreement). Uso comercial exige parceria (partner@igdb.com). O projeto parte do uso não comercial: sem anúncios e sem cobrança.
- **Ambiente:** a máquina de desenvolvimento ainda não tem Node.js, que precisa ser instalado.

## Abordagens consideradas

1. **Next.js (React), com site e servidor no mesmo projeto e hospedagem na Vercel.** **Escolhida pelo usuário.** É o caminho mais curto até um site bonito no ar, e o futuro app em React Native reaproveita a linguagem. O custo é instalar o Node.js.
2. **ASP.NET Core (C#).** Aproveitaria o .NET já instalado, mas a hospedagem gratuita é menos simples e o caminho até o app é mais trabalhoso.
3. **Python (FastAPI) com site em HTML/JS simples.** É leve, mas são duas peças separadas para hospedar, com menos ajuda pronta para montar a interface.

## As telas

### Página inicial (vitrine)

```
┌ GameSite ─────────────────── [🔍 Jogo ou estilo…] ┐
│ ┌───────────────────────────────────────────────┐ │
│ │ #1 EM ALTA   Nome do jogo                     │ │
│ │ gênero · nota                                 │ │
│ └───────────────────────────────────────────────┘ │
│ EM ALTA AGORA        [capa][capa][capa][capa] →   │
│ EM ALTA EM SOULSLIKE [capa][capa][capa][capa] →   │
│ EM ALTA EM ROGUELIKE [capa][capa][capa][capa] →   │
└───────────────────────────────────────────────────┘
```

- O destaque é o jogo mais popular, com imagem grande (arte ou screenshot), nome, gênero e nota. Clicar leva à página do jogo.
- A fileira "Em alta agora" traz os próximos jogos do ranking, cerca de 20, com rolagem lateral.
- As fileiras "Em alta em <estilo>" seguem uma **lista fixa de estilos definida por nós**, igual para todos os visitantes. A primeira lista sugerida é Soulslike, Roguelike, RPG, Metroidvania, Tiro e Corrida; o construtor pode ajustá-la conforme o que o IGDB oferece. Cada fileira traz os jogos do estilo ordenados por popularidade.
- A fileira **"Sempre populares"** (decisão do usuário) reúne os jogos mais jogados que ficam fora do "em alta" por serem antigos, como Minecraft, GTA V e Fortnite. Ela vem depois das fileiras de estilo.

### Busca (cabeçalho, em todas as páginas)

- Uma caixa só. Enquanto a pessoa digita, aparecem sugestões em dois grupos: **Jogos** (com capa e ano) e **Estilos**.
- Escolher um jogo leva à página do jogo. Escolher um estilo leva à página do estilo.
- Ao apertar Enter sem escolher nada, a pessoa vai para uma página de resultados com os dois grupos. *(Proposta minha.)*

### Página do jogo (aprovada pelo usuário)

- Nome, nota, ano, desenvolvedora, gêneros e temas (como etiquetas clicáveis que levam à página do estilo), plataformas e resumo.
- Imagens (screenshots) e o trailer (vídeo do YouTube, cujo ID vem do IGDB).
- No fim, a fileira **"Se você curtiu este, experimente"**, montada com os jogos semelhantes que o próprio IGDB indica (`similar_games`).

### Página do estilo

- Título e uma descrição curta do estilo.
- Uma grade de capas e botões de ordem: **Em alta agora** (padrão), **Mais bem avaliados** e **Lançamentos**.
- Paginação ou "carregar mais".

## Decisões técnicas já tomadas

- **O que é "em alta":** o endpoint `popularity_primitives` do IGDB (PopScore). Os tipos conhecidos são 1 = Visitas no IGDB, 2 = Quero jogar, 3 = Jogando e 4 = Jogado. A preferência é **3 (Jogando)**, porque mostra o que as pessoas estão jogando agora. Se esse sinal parecer pobre ou estranho, a alternativa é 1 (Visitas) ou uma combinação dos dois. Antes de fixar, é preciso confirmar os tipos atuais no endpoint `popularity_types`, já que o IGDB disse que adicionaria fontes como Steam e Twitch.
- **"Em alta" quer dizer "quente agora" (decisão do usuário).** Entram no ranking em alta, no destaque e nas fileiras de estilo apenas jogos **lançados nos últimos 12 meses**, ordenados pelo sinal de popularidade. Se o IGDB guardar histórico dos valores (por exemplo, pelo `calculated_at`), o construtor pode somar um critério de "subiu recentemente". Isso é opcional e não pode atrasar a primeira versão. Os jogos populares mais antigos vão para a fileira "Sempre populares".
- **O que é um "estilo" (decisão do usuário):** todos os **gêneros** e **temas** do IGDB, mais uma **seleção curada de palavras-chave** (soulslike, roguelike, metroidvania, cozy, survival, etc.; a lista final fica com o construtor, entre 10 e 20). Não entra qualquer palavra-chave do IGDB. Os estilos vivem numa tabela no próprio código, com nome em português, slug para a URL (`/estilo/soulslike`), o tipo de origem (gênero, tema ou palavra-chave) e o ID no IGDB. A descrição é opcional; quando falta, a página do estilo aparece sem ela. A busca de estilos filtra essa tabela localmente, sem chamar o IGDB. As etiquetas de gênero e tema na página do jogo levam à página do estilo correspondente.
- **Conteúdo adulto (decisão minha):** jogos com o tema "Erotic" (ou equivalente) ficam excluídos de todas as consultas: ranking, fileiras, busca, parecidos e páginas de estilo. Se só o tema não bastar, o construtor também pode usar a classificação etária.
- **App de celular (decisão minha):** esta versão não expõe uma API pública. Todo o acesso ao IGDB fica concentrado num módulo de dados próprio no servidor, que as páginas usam. Quando o app vier, basta colocar rotas de API na frente desse módulo.
- **Jogos parecidos:** vêm direto do campo `similar_games` do IGDB, sem algoritmo próprio nem IA nesta versão.
- **Servidor:** rotas de servidor do Next.js guardam o Client ID e o Secret em variáveis de ambiente, renovam o token e fazem todas as chamadas ao IGDB.
- **Cache:** as respostas do IGDB ficam guardadas no servidor. A sugestão é cerca de 6 horas para rankings e fileiras, cerca de 24 horas para dados de jogos e menos tempo para a busca. Assim o volume de visitantes não depende do limite de 4 req/s.
- **Imagens:** carregadas da CDN do IGDB (`images.igdb.com/igdb/image/upload/t_<tamanho>/<image_id>.jpg`), sem passar pelo nosso servidor.
- **Hospedagem:** Vercel, no plano gratuito.
- **Idioma da interface:** português. Os resumos dos jogos vêm do IGDB em inglês; ver "Deixado para o construtor".

## Integração com o IGDB

### Módulo de dados

- Todo o acesso ao IGDB fica num único módulo do servidor (por exemplo `lib/igdb/`), que nunca é importado por código do navegador. As páginas chamam funções com nomes do domínio, não consultas cruas:
  - `getEmAlta(limite)`: ranking em alta (destaque + fileira "Em alta agora").
  - `getSemprePopulares(limite)`: fileira "Sempre populares".
  - `getJogosDoEstilo(estilo, ordem, página)`: fileiras de estilo e página do estilo.
  - `getJogo(slug)`: página do jogo, com os parecidos.
  - `buscarJogos(termo)`: sugestões e página de resultados.
- As funções devolvem tipos próprios do site (por exemplo `JogoResumo` e `JogoDetalhe`), já com a URL da imagem pronta e a data convertida. O formato cru do IGDB não sai do módulo.
- A busca enquanto se digita precisa de uma rota interna (por exemplo `GET /api/busca?q=`), que só repassa para `buscarJogos`. Ela serve o próprio site e não conta como API pública.

### Credenciais e token

- Variáveis de ambiente: `IGDB_CLIENT_ID` e `IGDB_CLIENT_SECRET`, configuradas na Vercel e num `.env.local` fora do git.
- O token é pedido sob demanda (`POST https://id.twitch.tv/oauth2/token?client_id=…&client_secret=…&grant_type=client_credentials`), guardado em memória e renovado quando faltar pouco para `expires_in` vencer.
- Se uma chamada voltar 401, o módulo pede um token novo e repete a chamada **uma vez**.
- Na Vercel cada instância tem sua própria memória, então uma instância nova pede um token novo. Isso é aceitável. Guardar o token num cache compartilhado é opcional.

### Formato das chamadas

- `POST https://api.igdb.com/v4/<endpoint>`, com os headers `Client-ID`, `Authorization: Bearer <token>` e `Accept: application/json`. O corpo é texto Apicalypse, não JSON.
- Para evitar uma chamada por jogo, os dados relacionados vêm na mesma consulta com a notação de ponto (`cover.image_id`, `genres.name`, `similar_games.cover.image_id`).
- Se o endpoint `/multiquery` estiver disponível, ele pode juntar várias consultas numa requisição (útil na vitrine). Isso fica a critério do construtor, depois de confirmar na documentação.
- **Limite:** todas as chamadas passam por uma fila única que respeita 4 req/s e no máximo 8 simultâneas. Uma resposta 429 é repetida com espera crescente, com no máximo 3 tentativas.
- **Filtros comuns** a todas as consultas de listagem: excluir o tema adulto (confirmar o ID de "Erotic" em `/themes`), excluir versões e edições (`version_parent = null`) e excluir DLCs, pacotes e expansões pelo campo de tipo de jogo (confirmar se o campo atual é `game_type` ou `category`).
- **Datas:** `first_release_date` é um timestamp Unix em segundos. "Últimos 12 meses" quer dizer `first_release_date >= agora - 365 dias`, calculado no servidor.
- **Imagens:** `https://images.igdb.com/igdb/image/upload/t_<tamanho>/<image_id>.jpg`. A sugestão é `t_cover_big` nas capas, `t_1080p` no destaque e nos screenshots e `t_thumb` nas sugestões da busca. Confirmar os nomes dos tamanhos em https://api-docs.igdb.com/#images.

### Consultas por tela

Esboços para orientar o construtor. Os nomes exatos dos campos devem ser conferidos na documentação.

**Em alta (vitrine):** duas etapas.
1. `popularity_primitives`: `fields game_id, value; where popularity_type = 3; sort value desc; limit 500;`
2. `games`: `where id = (<ids>) & first_release_date >= <há 12 meses> & <filtros comuns>;`, reordenando pela ordem da etapa 1. O primeiro é o destaque, e os próximos cerca de 20 formam a fileira.

**Sempre populares:** as mesmas etapas, com `first_release_date < <há 12 meses>`.

**Fileira e página do estilo:** o filtro depende da origem do estilo: `genres = (<id>)`, `themes = (<id>)` ou `keywords = (<id>)`. Por ordem:
- *Em alta agora:* cruzar os IDs da etapa 1 do ranking com o filtro do estilo.
- *Mais bem avaliados:* `sort total_rating desc; where total_rating_count > <mínimo>;`.
- *Lançamentos:* `sort first_release_date desc; where first_release_date <= <agora>;`.
- Paginação com `limit` e `offset`.

**Página do jogo:** `where slug = "<slug>";` com os campos `name, slug, summary, first_release_date, total_rating, genres.name, themes.name, platforms.name, involved_companies.company.name, involved_companies.developer, cover.image_id, screenshots.image_id, artworks.image_id, videos.video_id, similar_games.name, similar_games.slug, similar_games.cover.image_id`. Os parecidos também passam pelos filtros comuns, aplicados no módulo.

**Busca:** `search "<termo>"; fields name, slug, first_release_date, cover.image_id; where <filtros comuns>; limit 8;`. O termo é escapado (aspas e barras) antes de entrar na consulta. Os estilos são filtrados localmente, sem chamar o IGDB.

### Falhas

- Se o IGDB falhar ou demorar, o site serve a última resposta em cache, mesmo vencida, em vez de quebrar.
- Sem cache disponível, a fileira ou a página mostra uma mensagem amigável ("Não foi possível carregar agora"), e o resto da página continua funcionando.
- Um jogo inexistente (slug sem resultado) leva à página 404.

### Testes

- Os testes do módulo usam respostas do IGDB gravadas como arquivos de exemplo e não chamam a API real.
- Um script manual (fora da suíte automática) faz uma chamada real para conferir credenciais, IDs de tipos e temas e nomes de campos antes de fixá-los no código.

## Deixado para o construtor

- A estrutura de pastas, as bibliotecas de interface e estilo e a escolha entre o App Router e o Pages Router do Next.js.
- Os tempos exatos de cache e a estratégia de renovação.
- Como juntar popularidade e estilo nas fileiras. Por exemplo: buscar os N jogos mais populares e filtrar por estilo, ou buscar os jogos do estilo e ordenar pelo valor de popularidade.
- A escolha final do tipo de popularidade, dentro do critério acima.
- O critério da fileira "Sempre populares": por exemplo, os mais jogados lançados há mais de 12 meses.
- Qual nota mostrar (do IGDB, da crítica ou combinada), o que conta como "Lançamentos" e a exclusão de DLCs, pacotes e edições do ranking.
- O que mostrar quando faltam dados (sem capa, sem nota, sem parecidos).
- O visual final: o esboço é escuro, com capas em destaque, mas não é definitivo.
- Se o resumo em inglês aparece como está ou ganha tradução. A recomendação é deixar como está nesta versão.
