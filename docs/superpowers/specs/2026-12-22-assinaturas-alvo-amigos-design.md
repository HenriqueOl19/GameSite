# Selos de assinatura, preço-alvo e jogar com amigos — design

Aprovado pelo usuário em 2026-12-22 ("pode seguir assim").

## 1. Selos Game Pass / PS Plus

- Game Pass: listas públicas do catálogo no Brasil (`catalog.gamepass.com/sigls/v2`, console `f6f1f99f-…` e PC `fdd9e2a7-…`), comparadas com o id do Xbox do jogo. Guardadas por 6 h.
- PS Plus: a página do jogo na PS Store (pt-br) traz `"type":"UPSELL_PS_PLUS_GAME_CATALOG"` quando o jogo está no catálogo Extra/Premium. Guardado por 6 h.
- Página do jogo: selos em "Onde comprar" ("Incluso no Game Pass", "Incluso no PS Plus Extra"), vindos da mesma rota dos preços.
- Comparação: linha "Assinaturas" (mesma espera de até 3 s dos preços).
- Busca: caixa "Incluso no Game Pass" (`gp=1`). PS Plus sem filtro: não há lista pública.

## 2. Preço-alvo na lista de desejos

- Campo "Avisar abaixo de R$" em cada jogo da seção Lista de desejos; vazio = sem alvo. Mostra "Hoje: R$ X na Loja" (menor preço).
- Com alvo: avisa quando o menor preço ≤ alvo (mesmo sem promoção). Sem alvo: avisa em qualquer desconto (como antes).
- Salvo no navegador junto do jogo; não vai no link de compartilhar.

## 3. Jogar com amigos

- Página do jogo: cartão "Jogar com amigos" a partir de `multiplayer_modes` (máximos entre plataformas): cooperativo online até N, no mesmo sofá até N (offline coop ou tela dividida), campanha em cooperativo, entrar a qualquer momento. Some se não houver nada.
- Busca: filtro "Com amigos" (`amigos=coop|sofa|online`): `game_modes = (3)`; `(multiplayer_modes.offlinecoop = true | multiplayer_modes.splitscreen = true)`; `(multiplayer_modes.onlinecoop = true | multiplayer_modes.onlinemax > 1)` (conferidos no IGDB).
- Home: fileira "Para jogar com amigos" (cooperativos mais populares).
