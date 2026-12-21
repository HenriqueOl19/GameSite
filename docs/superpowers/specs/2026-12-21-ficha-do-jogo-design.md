# GameSite — ficha completa do jogo (design)

Data: 2026-12-21

## Intenção

O usuário quer o site "MUITO completo". Esta rodada deixa a **página do jogo** responder às perguntas que um jogador brasileiro faz antes de decidir jogar:

- Do que se trata? (resumo em português)
- Roda no meu console? (plataformas)
- Tem em português?
- Pode para a idade de quem vai jogar? (classificação indicativa)
- Quanto tempo leva?
- Dá para jogar com amigos? (modos de jogo)

Os **ícones de plataforma nos cards** levam a pergunta "tem no meu console?" para as fileiras, sem precisar abrir o jogo.

## Objetivos (o que o usuário aprovou)

1. **Resumo traduzido para português** com o DeepL (plano gratuito). A tradução é feita **ao abrir a página e fica guardada**.
2. **Plataformas com ícones acesos e apagados**, numa faixa fixa com 5 famílias.
3. **"Tem em português?"**: interface, legendas e áudio em português do Brasil.
4. **Classificação indicativa brasileira** (ClassInd).
5. **Tempo para zerar.**
6. **Modos de jogo.**
7. **Ícones de plataforma nos cards** das fileiras, grades e busca.

## Fora do escopo (próxima rodada)

Filtros na página de estilo, lista "Quero jogar", calendário de lançamentos, onde comprar, franquias e DLCs, "Me surpreenda", app instalável (PWA), prévia ao compartilhar. Também ficam de fora a tradução de nomes de jogos e a tradução de outros textos do IGDB (por exemplo, `storyline`).

## O que faria isso fracassar

- **Afirmar o que o IGDB não sabe.** Se o IGDB não tem dados de idioma, o site diz "sem informação", nunca "não tem português". A mesma regra vale para tempo, classificação e modos: sem dado, a parte some.
- **A página do jogo quebrar ou travar** porque o DeepL está fora do ar, lento ou sem limite. Nesses casos, o resumo aparece em inglês e o resto da página não é afetado.
- **Gastar o limite gratuito à toa** (500 mil caracteres por mês): retraduzir o mesmo resumo, traduzir jogos que ninguém abre ou repetir a tradução numa falha.
- **Copiar logotipos oficiais.** Os ícones de plataforma são desenhos próprios e simples, que lembram a família sem reproduzir a arte da marca.
- Deixar o site mais lento ou quebrar a acessibilidade conquistada no visual premium.

## Restrições

- Nenhuma dependência nova no `package.json`.
- Uso não comercial do IGDB: sem anúncios e sem cobrança.
- A chave do DeepL fica só em variável de ambiente (`DEEPL_API_KEY`), em `.env.local` e no painel da Vercel. Nunca no código nem no Git.
- Todo texto da interface em pt-BR. Ícones em SVG inline.
- O `main` publica sozinho na Vercel: nada entra no `main` sem o usuário pedir.

## Abordagens consideradas para a tradução

1. **Traduzir ao abrir a página e guardar.** **Escolhida pelo usuário.** É simples, faz o que ele pediu e só gasta limite com jogos que alguém abre.
2. **Botão "Traduzir para português".** Economiza limite, mas o resumo deveria já aparecer em português.
3. **Traduzir com antecedência, em lote.** A primeira visita fica mais rápida, mas é bem mais complexo e gasta limite com jogos que talvez ninguém abra.

Os campos e valores do IGDB usados aqui (`platform_family`, `language_supports`, `age_ratings.organization`, `rating_category.rating`, `game_modes`, `game_time_to_beats`) foram conferidos em respostas reais em 2026-12-21.

Para os dados do IGDB (plataformas, idiomas, classificação, tempo, modos) só existe um jeito sensato: buscar junto com os dados do jogo, como o site já faz.

## Como funciona

### 1. Resumo em português

- **Serviço:** DeepL API Free. Endpoint `https://api-free.deepl.com/v2/translate`, cabeçalho `Authorization: DeepL-Auth-Key <chave>`, `source_lang=EN`, `target_lang=PT-BR`.
- **Quando:** na primeira vez que a página de um jogo é montada no servidor.
- **Guardar:** a tradução fica no cache de dados do Next (`unstable_cache`, o mesmo mecanismo do IGDB), com chave pelo **texto original** e validade de **30 dias** (2.592.000 s). Se o IGDB mudar o texto, a chave muda e o texto novo é traduzido.
- **Falhas não são guardadas no cache do DeepL.** Erro de rede, resposta 456 (limite do mês esgotado), 429 ou 5xx, ou chave ausente: o site mostra o resumo em inglês.
- **Quanto tempo o inglês fica no ar depois de uma falha (decisão minha):** até **24 h**. A página do jogo é regenerada no máximo uma vez por dia (`revalidate = 86400`), e o HTML guardado inclui o resumo do jeito que saiu. A nova tentativa de tradução acontece na próxima regeneração. Aceito isso porque falhas devem ser raras e, quando o limite do mês acaba, ele não volta antes de um dia mesmo. As alternativas (página dinâmica a cada visita ou mudar o modelo de cache do projeto) custam mais do que resolvem. A mesma regra vale para a consulta de tempo para zerar.
- **Sem chave configurada** (por exemplo, no computador de quem desenvolve sem a chave): resumo em inglês, sem erro.
- **Na tela:**
  - Traduzido: o resumo em português e, embaixo, em letra pequena e apagada, "Traduzido automaticamente pelo DeepL".
  - Fallback: o resumo em inglês e, embaixo, "Resumo original em inglês".
- **Não travar a página:** o resumo é um componente separado do servidor, dentro de um `Suspense` com um esqueleto de 3 linhas. Se o DeepL demorar, o resto da página pode aparecer antes. Um tempo-limite de **4 s** na chamada ao DeepL evita espera longa e cai no fallback.
- **Tamanho:** resumos com mais de 5.000 caracteres são enviados inteiros. O IGDB raramente passa disso, e o DeepL aceita bem mais.

### 2. Plataformas

**As 5 famílias, nesta ordem:**

| Família | Como reconhecer no IGDB |
|---|---|
| PC | plataforma 6 (Windows), 14 (Mac), 3 (Linux) |
| PlayStation | `platform_family = 1` |
| Xbox | `platform_family = 2` |
| Nintendo | `platform_family = 5` |
| Celular | plataforma 34 (Android), 39 (iOS) |

Qualquer outra plataforma (Sega, Atari, VR, navegador…) vai para a linha "Também em: …", com os nomes do IGDB.

**Na página do jogo**, a faixa fica no painel de informações, abaixo dos gêneros:

```
 Plataformas
 ┌──────┐ ┌───────────┐ ┌──────┐ ┌──────────┐ ┌─────────┐
 │  🖥  │ │    ⓅⓈ     │ │  Ⓧ   │ │    Ⓝ     │ │   📱    │
 │  PC  │ │PlayStation│ │ Xbox │ │ Nintendo │ │ Celular │
 │Windows│ │ PS4 · PS5 │ │      │ │ Switch 2 │ │         │
 └──────┘ └───────────┘ └──────┘ └──────────┘ └─────────┘
  aceso      aceso       apagado    aceso       apagado
 Também em: Google Stadia
```

- **Aceso:** ícone na cor da família, nome e, embaixo, as versões em que o jogo existe. As versões usam a abreviação do IGDB (`abbreviation`), por exemplo "PS4 · PS5", "Series X|S · XONE", "Switch 2". No PC, as versões são "Windows", "Mac" e "Linux".
- **Apagado:** cinza e transparente, sem versões. Leitores de tela anunciam "PlayStation: não disponível". O acesso anuncia "PlayStation: disponível em PS4, PS5".
- **Cores (minha escolha):** PlayStation `#2563eb` (azul), Xbox `#16a34a` (verde), Nintendo `#e11d48` (vermelho), PC `#22d3ee` (ciano do site), Celular `#a78bfa` (violeta do site). São tons do Tailwind próximos das cores das famílias, não as cores exatas das marcas.
- **Sem nenhuma plataforma no IGDB:** a faixa não aparece.
- **Só plataformas fora das 5 famílias** (um jogo de Mega Drive, por exemplo), **decisão minha:** os 5 ícones não aparecem, só a linha "Também em: …". Cinco ícones apagados não diriam nada útil sobre um jogo antigo.

**Nos cards:** uma fileira de ícones pequenos (14 px) **só das famílias disponíveis**, na ordem acima, abaixo da linha de gênero e ano. Os ícones ficam em cinza claro, sem cor, para não brigar com a capa e a nota. O link do card ganha o texto acessível "Disponível em: PC, PlayStation". Sem plataforma conhecida, a fileira some. As plataformas de "Também em" não aparecem no card.

### 3. "Tem em português?"

Dado do IGDB: `language_supports` com `language.locale` e `language_support_type` (1 = Áudio, 2 = Legendas, 3 = Interface). Só conta `pt-BR`. Valores conferidos no IGDB em 2026-12-21: locale `pt-BR` (idioma 21) e `pt-PT` (idioma 20). O Elden Ring vem com pt-BR em Interface (3) e Legendas (2).

```
 Em português
 ✔ Interface   ✔ Legendas   ✘ Áudio
```

- Cada item fica aceso (verde, com ✔) ou apagado (cinza, com ✘).
- **O jogo tem dados de idioma, mas nenhum em pt-BR:**
  - Se tiver `pt-PT`, aparece "Só em português de Portugal", com os itens de pt-PT.
  - Senão, aparece "Sem português".
- **Nenhum dado de idioma no IGDB:** "Sem informação de idiomas", em cinza. Nunca "Sem português".

### 4. Classificação indicativa

Dado do IGDB: `age_ratings` com `organization = 6` (ClassInd) e `rating_category.rating`.

- Selo quadrado com as cores oficiais da ClassInd:
  - L: verde `#0c9447`
  - 10: azul `#0f7dc2`
  - 12: amarelo `#f8c411`, com texto escuro
  - 14: laranja `#e67824`
  - 16: vermelho `#db2827`
  - 18: preto `#1d1815`, com borda clara
- Ao lado do selo: "Classificação indicativa" e o texto por extenso ("Não recomendado para menores de 16 anos"; para L, "Livre para todos os públicos").
- Aceita exatamente "L", "10", "12", "14", "16" e "18". São os 6 valores de `age_rating_categories` com `organization = 6`, conferidos no IGDB em 2026-12-21: Elden Ring = "16", Stardew Valley = "10", Mario Kart 8 Deluxe = "L". Qualquer outro valor é ignorado.
- **Sem classificação da ClassInd:** a parte some. As de outros países não aparecem.

### 5. Tempo para zerar

Dado do IGDB: endpoint `game_time_to_beats`, filtrado por `game_id`. Campos `hastily`, `normally` e `completely`, em segundos, e `count`. É uma consulta a mais por página de jogo, com o mesmo cache de 1 dia da página.

```
 Tempo para zerar
 História principal   História + extras   100%
      44 h                 115 h          173 h
 Com base em 29 jogadores
```

- Horas arredondadas para o inteiro mais próximo. Abaixo de 1 hora aparece "menos de 1 h".
- Um campo ausente ou zero esconde só aquela coluna.
- **Sem registro, ou com as três colunas vazias:** a parte some.
- Se a consulta falhar, a parte some e o resto da página aparece normalmente, sem cair na página de erro.

### 6. Modos de jogo

Dado do IGDB: `game_modes.id`. Nomes em pt-BR, cada um com um ícone próprio:

| id | Nome |
|---|---|
| 1 | Um jogador |
| 2 | Multiplayer |
| 3 | Cooperativo |
| 4 | Tela dividida |
| 5 | MMO |
| 6 | Battle royale |

Ids desconhecidos são ignorados. Sem nenhum modo, a parte some.

### Onde cada coisa fica na página do jogo

```
 ┌─ painel de vidro ───────────────────────────────────────┐
 │ [capa]  Nome do jogo  [94]                               │
 │         2022 · FromSoftware                              │
 │         (gêneros)                                        │
 │         Plataformas: [PC][PS][Xbox][Nintendo][Celular]   │
 │         Resumo em português…                             │
 │         Traduzido automaticamente pelo DeepL             │
 └──────────────────────────────────────────────────────────┘
 ┌ Em português ┐ ┌ Classificação ┐ ┌ Tempo p/ zerar ┐ ┌ Modos ┐
 └──────────────┘ └───────────────┘ └────────────────┘ └───────┘
   (4 cartões de vidro lado a lado no computador, empilhados no celular;
    os que não têm dado somem e os outros ocupam o espaço)
 Imagens e trailer
 Se você curtiu este, experimente
```

A linha de texto que hoje lista as plataformas ("PC (Microsoft Windows) · PlayStation 5…") é substituída pela faixa de ícones.

## Mudanças nos dados

- `GameSummary` ganha `platformFamilies` (lista das famílias disponíveis, na ordem fixa). Para isso, `GAME_SUMMARY_FIELDS` passa a pedir `platforms.id` e `platforms.platform_family`, e os `similar_games` também.
- `GameDetail` troca `platforms: string[]` por uma estrutura com as 5 famílias (disponível ou não, com as versões) e a lista "Também em". Ganha também:
  - `portuguese`: o estado de idioma descrito na seção 3;
  - `classInd`: o valor aceito ou `null`;
  - `gameModes`: os ids conhecidos;
  - `timeToBeat`: as horas e o `count`, ou `null`.
- `summary` continua sendo o texto original do IGDB. A tradução acontece num passo separado, no componente do resumo, para que o cache do IGDB e o do DeepL fiquem independentes.

## O que fica para quem constrói

- Os desenhos exatos dos ícones de plataforma e de modo de jogo, desde que sejam próprios e não cópias dos logotipos.
- Nomes de arquivos, componentes e funções.
- O visual exato dos cartões de vidro e o espaçamento, seguindo o estilo do visual premium.
- Como testar a chamada ao DeepL (com `fetch` simulado, como já é feito com o IGDB).

## Configuração que o usuário faz

1. Criar a conta no DeepL API Free e copiar a chave. A chave do plano gratuito termina em `:fx`.
2. Colocar `DEEPL_API_KEY=<chave>` no `.env.local`.
3. Cadastrar a mesma variável no painel da Vercel, em Settings → Environment Variables, e fazer um novo deploy.

Sem a chave, o site funciona normalmente, só com os resumos em inglês.
