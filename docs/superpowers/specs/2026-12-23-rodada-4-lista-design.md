# Rodada 4: ordem do backlog, recomendações, jogos curtos e retrospectiva — design

Aprovado pelo usuário em 2026-12-23 ("pode seguir assim").

## Por quê

A Minha lista guarda o que a pessoa quer jogar, mas não ajuda a decidir o próximo jogo, não sugere nada novo e não mostra o que ela já jogou no ano. Esta rodada dá ordem ao backlog, recomendações pelo gosto, um jeito de achar jogos curtos e a retrospectiva do ano.

## Objetivos

1. **Ordem do backlog** ("Quero jogar"): botões ↑ ↓ por jogo, selo "Próximo" no primeiro, seletor "Minha ordem" / "Mais curtos primeiro" / "Mais bem avaliados", tempo médio para zerar em cada jogo ("~12 h"). Jogo novo entra no fim.
2. **Recomendados para você**: fileira na Minha lista, até 12 jogos bem avaliados dos estilos favoritos, fora da lista, com o motivo ("Porque você curte Soulslike"). Sem conta funciona. Com menos de 3 jogos na lista, convite para salvar mais.
3. **Jogos curtos**: filtro "Duração" (até 5 h / 10 h / 20 h, tempo médio para zerar) na busca e nos filtros dos estilos; fileira "Curtinhos e bem avaliados" na página inicial.
4. **Retrospectiva do ano** em `/minha-lista/retrospectiva`: jogos zerados no ano, horas estimadas (soma do tempo médio), estilos e plataformas mais jogados, mês com mais jogos zerados, capas em grade, seletor de ano, "Compartilhar". Lê a lista do navegador; funciona sem conta.

## Fora do escopo

Arrastar e soltar, imagem para compartilhar a retrospectiva, horas reais jogadas (rodada 5, Steam).

## Dados

- `ListItem` ganha `finishedAt?` (ms, quando foi marcado "Zerei") e `position?` (ordem no "Quero jogar"). Passar a "Zerei" grava `finishedAt = agora`; sair de "Zerei" apaga. Passar a "Quero jogar" grava `position = agora` (fim da fila).
- Ordem efetiva do backlog: `position ?? addedAt`, crescente. Subir/descer troca a posição com o vizinho.
- Retrospectiva: ano de `finishedAt ?? addedAt` (aproximação para os já zerados antes desta rodada).
- Conta: colunas `finished_at bigint` e `position bigint` em `list_items` (`add column if not exists`); ida e volta pela sincronização atual.

## Tempo para zerar

- `getTemposParaZerar(ids)` (IGDB `game_time_to_beats`, campo `normally`) e rota `GET /api/tempos?ids=` (cache 1 dia, até 100 ids).
- Filtro de duração: consulta antes os `game_id` com `normally <= horas` e `count >= 2`, ordenados por `count`, até 1.000, e junta como `id = (...)` (como o Game Pass). Parâmetro `duracao=5|10|20`.

## Recomendações

`POST /api/recomendacoes {jogos: slugs}` → usa `gostoDosJogos` (estilos mais comuns) e busca jogos com nota ≥ 75, ≥ 20 avaliações, de um dos estilos, fora da lista, ordenados por número de avaliações; devolve `{games, reason}`. Cache por conjunto de estilos.

## Deixado para quem constrói

Visual exato, textos, faixas da retrospectiva.
