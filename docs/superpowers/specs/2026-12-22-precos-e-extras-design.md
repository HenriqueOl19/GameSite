# Preços, vistos recentemente, lista compartilhada, "Me surpreenda" e SEO — Design

Aprovado pelo usuário em 2026-12-22 ("pode usar as fontes não oficiais, segue assim").

## Por quê
O site já tem busca, Minha lista e comparação. Esta rodada deixa ele mais útil no dia a dia (preço em reais, voltar a um jogo visto, passar a lista para outro aparelho, descobrir um jogo ao acaso) e mais fácil de achar e de compartilhar (Google, WhatsApp).

## Metas
1. **Vistos recentemente:** os últimos 12 jogos abertos, guardados no navegador. Uma fileira na home.
2. **Compartilhar a Minha lista:** um link com os jogos e as situações; quem abre vê a lista e pode juntar ou substituir a sua.
3. **Me surpreenda:** sorteia um jogo entre os que batem com os filtros da busca (ou entre os bem avaliados) e abre a página dele.
7. **Preços em reais em todas as plataformas:** Steam, GOG, Xbox, PlayStation, Nintendo e App Store, com desconto e menor preço.
9. **SEO e prévias:** mapa do site, robots, dados estruturados do jogo, imagem de prévia padrão e da comparação.

## Não metas
- Página "Promoções do momento" (exigiria consultar milhares de jogos).
- Histórico de preço, alerta de preço, Epic e Google Play (sem fonte de preço utilizável).
- Login ou sincronização em nuvem.

## Anti-metas
- Link de afiliado ou qualquer uso comercial (licença do IGDB).
- Uma loja fora do ar quebrar a página: o preço daquela loja só não aparece.
- Página do jogo ficar mais lenta: ela abre como hoje e os preços chegam depois.

## Restrições
- Nenhuma dependência nova. Interface em pt-BR. Ícones próprios em SVG. Tudo pelo teclado.
- Fontes de preço, todas sem chave, consultadas só no servidor, com cache de 6 horas (`revalidate: 21600`) e tempo limite curto:
  - **Steam:** `store.steampowered.com/api/appdetails?appids=ID&cc=br&filters=price_overview` (oficial).
  - **GOG:** `api.gog.com/products/ID/prices?countryCode=BR` (oficial).
  - **Xbox:** `displaycatalog.mp.microsoft.com/v7.0/products?bigIds=ID&market=BR&languages=pt-BR`, preço em `DisplaySkuAvailabilities[].Availabilities[].OrderManagementData.Price` (não oficial).
  - **PlayStation:** a página `store.playstation.com/pt-br/concept/ID` traz um JSON com `basePriceValue`/`discountedValue` em centavos e `currencyCode: "BRL"` (não oficial, leitura da página).
  - **Nintendo:** a página da loja (link do IGDB, tipo 24) traz o `nsuid` que começa com `7001`; o preço vem de `api.ec.nintendo.com/v1/price?country=BR&lang=pt&ids=NSUID` (não oficial).
  - **App Store:** `itunes.apple.com/lookup?id=ID&country=br` (oficial).
- Identificadores das lojas: o IGDB já entrega os links em `websites` e os ids em `external_games` (`external_game_source`: 1 Steam, 5 GOG, 11 Microsoft, 36 PlayStation Store US).
- O usuário aceitou que as fontes não oficiais podem parar de funcionar de vez em quando.

## Abordagens consideradas (preços)
- **(escolhida) Rota `/api/precos?jogo=slug` com cache de CDN de 6 h, lida no navegador.** A página do jogo continua estática (ISR de 24 h) e os preços se atualizam a cada 6 h.
- Buscar os preços no servidor dentro da página do jogo: os preços ficariam presos ao cache de 24 h da página e deixariam a geração mais lenta.
- Só lojas com API oficial: mais estável, mas sem preço nos consoles. O usuário recusou.

## Como fica

### 7. Preços
- **Página do jogo, "Onde comprar":** os links das lojas continuam vindo do servidor (funcionam sem JavaScript). Um componente de navegador busca `/api/precos?jogo=slug` e acrescenta em cada loja o preço ("R$ 178,42"), o preço antigo riscado e o desconto ("-35%") quando houver, ou "Grátis".
  - A loja mais barata ganha o selo "Menor preço" (com empate, todas).
  - Enquanto carrega, um traço discreto no lugar do preço; se falhar, nada.
  - Uma nota pequena: "Preços das lojas brasileiras, atualizados a cada 6 horas. Podem mudar."
  - Uma loja com preço mas sem link no IGDB (ex.: Xbox achado só pelo `external_games`) ganha o link a partir do id.
- **`/comparar`:** linha "Menor preço" com o menor preço de cada jogo e a loja ("R$ 178,42 na Steam"), com o destaque "Mais barato" no menor da linha. Na comparação os preços vêm do servidor (a página já é dinâmica).
- A rota devolve `{ prices: [{ store, label, url, final, initial, discountPercent, free }] }` em centavos, com `Cache-Control: public, s-maxage=21600, stale-while-revalidate=86400`; jogo inexistente dá 404; falha total dá lista vazia com `no-store`.

### 1. Vistos recentemente
- `localStorage` `gamesite:vistos` = `{ v: 1, jogos: [GameSummary & { viewedAt }] }`, no máximo 12, o mais recente primeiro, sem repetir.
- A página do jogo registra a visita (componente de navegador sem tela).
- Home: fileira "Vistos recentemente" logo depois do carrossel, só no navegador e só com 1 jogo ou mais, com um botão "Limpar".
- Mesmo tipo de store da Minha lista (não lido / vazio / com itens; dados inválidos contam como vazio).

### 2. Compartilhar a Minha lista
- Na `/minha-lista`, botão "Compartilhar lista": gera `/lista?l=…` (slugs e situações compactados em base64url: `slug:q|j|z` separados por vírgula), usa o menu de compartilhar do celular ou copia o link ("Link copiado!").
- Página `/lista?l=…` (servidor): título "Lista compartilhada", busca os jogos no IGDB por slug (uma consulta, até 100), mostra a grade agrupada pela situação, e os botões "Juntar à minha lista" e "Substituir a minha" (este pede confirmação). Depois de agir: "Pronto! Ver minha lista".
- Link inválido ou vazio: "Este link de lista não é válido." com link para a Minha lista.

### 3. Me surpreenda
- Rota `/surpresa?…` com os mesmos parâmetros da busca: conta os jogos que batem (`games/count`), sorteia uma posição entre os 500 mais populares desse filtro e redireciona para `/jogo/slug`. Sem filtros: nota 75+ com pelo menos 20 avaliações.
- Nenhum resultado: volta para `/busca` com os mesmos filtros e `surpresa=vazio`, que mostra "Nenhum jogo para sortear com esses filtros.".
- Botões "Me surpreenda" na `/busca` (usa os filtros atuais) e na home (perto do título).
- Links comuns (funcionam sem JavaScript), com `rel="nofollow"`.

### 9. SEO e prévias
- `metadataBase` no layout, com a URL de produção da Vercel (`VERCEL_PROJECT_PRODUCTION_URL`) e o endereço atual como reserva.
- `app/robots.ts`: libera tudo, exceto `/api/` e `/surpresa`; aponta o mapa do site.
- `app/sitemap.ts`: páginas fixas, todos os estilos e os jogos de Em alta, Lançamentos e Em breve (revalida a cada 6 h; se o IGDB falhar, só as páginas fixas).
- Página do jogo: `<script type="application/ld+json">` com `VideoGame` (nome, descrição, imagem, data, plataformas, gêneros, estúdio, nota `aggregateRating` só com avaliações).
- `app/opengraph-image.tsx`: imagem padrão 1200×630 com a marca e "Jogos em alta, notas e onde comprar".
- Comparação: a prévia aponta para `/api/og/comparar?jogos=…`, uma imagem com as capas lado a lado e "A × B × C".

## Decisões deixadas ao construtor
- Visual exato dos preços, do selo e da fileira, dentro do estilo escuro atual.
- Ordem das lojas (manter a ordem atual de "Onde comprar").

## Conferência de construtor
Feita pelo próprio autor (sem subagente), por economia: decidido que os preços na comparação vêm do servidor, que a lista compartilhada busca dados no IGDB (o link leva só slugs e situações), e que o limite da lista compartilhada é 100 jogos.
