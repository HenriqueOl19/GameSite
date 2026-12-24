# Rodada 5: importar a biblioteca da Steam — design

Aprovado pelo usuário em 2026-12-24 ("pode seguir assim").

## Por quê

Quem tem dezenas ou centenas de jogos na Steam não vai salvar um por um. A importação enche a Minha lista de uma vez e traz as horas jogadas de verdade, que a retrospectiva passa a usar.

## Objetivos

- Botão "Importar da Steam" na Minha lista (também com a lista vazia) abre uma janela: a pessoa cola o link do perfil (`steamcommunity.com/id/<nome>`, `steamcommunity.com/profiles/<17 dígitos>`, só o número ou só o nome) e clica em "Buscar jogos".
- Resultado em três grupos com a seção sugerida: jogados nas últimas 2 semanas → Jogando; nunca abertos (0 min) → Quero jogar; o resto → sem seção (a pessoa escolhe, inclusive Zerei). Cada jogo: capa, nome, horas na Steam, caixinha e seletor de seção. "Marcar todos" e "Importar N jogos".
- Jogos que já estão na lista mantêm a seção (só atualizam as horas). Jogos da Steam fora do catálogo aparecem só contados ("12 não encontrados").
- Horas na Steam guardadas em cada jogo (`steamMinutes`), mostradas na lista ("42 h na Steam"); a retrospectiva usa as horas reais quando houver e o tempo médio no resto.
- Funciona sem conta (navegador); com conta, vai junto pela sincronização.
- Perfil privado ou sem jogos visíveis: aviso explicando que "Detalhes dos jogos" precisa estar público, com o link https://steamcommunity.com/my/edit/settings.

## Fora do escopo

Entrar com a Steam (OpenID), conquistas, detectar "zerado", importação automática periódica.

## Restrições

- Chave `STEAM_API_KEY` só no servidor (`.env.local` e Vercel, criada pelo usuário). Sem ela, a rota responde 503 e a janela explica que a importação está indisponível.
- Uso não comercial; nada de guardar a biblioteca no servidor além do que a pessoa importar para a lista.

## Abordagens

1. **Colar o link do perfil (escolhida):** funciona sem login, só precisa da chave.
2. Entrar com a Steam: mais fácil para a pessoa, mas o Better Auth não tem a Steam pronta e só serviria para quem tem conta.

## Como

- `POST /api/steam/biblioteca {perfil}`: resolve o perfil (`ISteamUser/ResolveVanityURL` para nomes), busca `IPlayerService/GetOwnedGames` (`include_played_free_games=1`), acha os jogos no IGDB por `external_games` (fonte Steam = 1), devolve `{games: [{game, minutes, recent}], notFound, total}`. Erros: 400 link inválido, 404 perfil não encontrado, 403 `privado`, 503 sem chave ou falha. Até 2.000 jogos por importação.
- Banco: `list_items.steam_minutes bigint` (`add column if not exists`); ida e volta pela sincronização. Importar com conta usa a rota de sincronizar (uma chamada, não uma por jogo).

## Deixado para quem constrói

Visual da janela, textos, limites de tela.
