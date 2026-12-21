# Avaliações da Steam na página de notas — design curto

**Pedido:** mostrar o texto de avaliações de jogadores (o usuário aprovou a proposta: seção na página de notas, em português, das mais úteis).

**Fonte:** `GET https://api.steampowered.com/IUserReviewsService/GetAppReviews/v1/?input_json=…` (sem chave; substitui o antigo `appreviews`). Testado em 2026-12-21: `languages: ["brazilian"]` devolve avaliações em pt-BR e um resumo (`total_reviews`, `total_positive`, `total_negative`, `review_score_desc`).

**Abordagens:** (1) seção na página de notas, servidor busca e guarda em cache 24 h — **escolhida**; (2) buscar no navegador (CORS da Steam e sem cache — descartada); (3) traduzir avaliações em inglês pelo DeepL (gasta cota — fora por ora).

## O que aparece
- Só para jogos com loja Steam (appid tirado da URL `store.steampowered.com/app/<id>`).
- Seção "O que os jogadores dizem na Steam": resumo em pt-BR ("Muito positivas"), "N% recomendam" com barra, "48.913 avaliações em português".
- Até 6 cards das mais úteis: "Recomenda"/"Não recomenda" com ícone, horas jogadas quando avaliou, data por extenso, texto (até 600 caracteres, cortado na palavra, "…"), "N pessoas acharam útil", link "Ver na Steam (abre em nova aba)" para a avaliação.
- Rodapé: "Ver todas as avaliações na Steam (abre em nova aba)" e "Avaliações de jogadores da Steam".
- Sem Steam, falha, demora (> 5 s) ou nenhuma avaliação em português: a seção não aparece; o resto da página não espera (Suspense com esqueleto).

## Regras
- Busca no servidor, cache de 24 h por appid; falha não fica em cache.
- Texto tratado como texto puro (sem HTML), quebras de linha mantidas; marcações BBCode da Steam (`[b]`, `[spoiler]`…) removidas.
