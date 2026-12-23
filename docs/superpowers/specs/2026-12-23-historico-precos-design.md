# Histórico de preços

Data: 2026-12-23. Aprovado pelo usuário ("pode seguir assim").

## Por quê
Hoje os preços são buscados na hora e descartados depois de 6 h. Guardar um preço por loja por dia permite mostrar
o histórico, o menor preço recente e o "preço normal" — e esse dado só existe a partir do dia em que começarmos.

## O que entra
- **Jogos acompanhados** (`price_watch`): os da lista/lista de desejos de contas, os de Em alta e Promoções, e todo jogo
  cujo preço for consultado no site (visita). Sem visita e fora de listas por 60 dias → sai do acompanhamento (o histórico fica).
- **Coleta diária**: Vercel Cron 1×/dia (`/api/cron/precos`, `0 9 * * *` UTC = 6h em Brasília), protegida por `CRON_SECRET`
  (`Authorization: Bearer`). Prioriza os jogos há mais tempo sem coleta; para perto de 240 s e continua no dia seguinte.
  Cada consulta de preço no site também grava o dia (via `after`, sem atrasar a resposta).
- **Tabela** `price_history(slug, store, day, final, initial, discount)`: 1 linha por loja por dia (o último valor do dia vale).
  Dia no fuso de Brasília.
- **Página do jogo**, abaixo dos preços: gráfico de linhas (uma por loja, 90 dias, tooltip com valor e data), "Menor preço em
  90 dias: R$ X na <loja>, em dd/mm", "Preço normal: R$ Y" (mediana dos preços cheios), selo "Menor preço dos últimos 90 dias"
  quando o menor preço de hoje empata com o mínimo. Com menos de 7 dias de dados: "Começamos a acompanhar este jogo em dd/mm."
  (sem gráfico). Sem dados: nada.
- **Lista de desejos**: etiqueta "Menor preço em 90 dias" no jogo cujo menor preço atual empata com o mínimo de 90 dias
  (e há pelo menos 7 dias de dados).

## Fora
"Costuma entrar em promoção em <mês>" (precisa de 1 ano). Alertas (rodada 3, sininho).

## Abordagens
- **Escolhida:** Postgres (Neon) já usado pela conta + Vercel Cron + gravação oportunista nas visitas.
- Descartada: só gravar em visitas (sem cron) — buracos nos jogos pouco visitados.
- Descartada: serviço externo de histórico (ex.: IsThereAnyDeal) — só PC, exige chave/termos e não cobre consoles.

## Restrições
Sem banco (DATABASE_URL ausente) tudo some sem erro. Nada comercial. `CRON_SECRET` definido pelo usuário na Vercel.
