# Rodada 3: sininho de avisos, seguir jogo e calendário — design

Aprovado pelo usuário em 2026-12-23 ("pode seguir assim").

## Por quê

Hoje o site só avisa algo enquanto a pessoa está com ele aberto (faixa de promoções calculada no navegador), e quem cria um tópico no fórum nunca fica sabendo das respostas. A rodada 3 dá um lugar fixo para os avisos — o sininho — e duas formas novas de pedir aviso: seguir um jogo e o "Me avise" do calendário de lançamentos. O usuário escolheu **só o sininho, sem e-mail**.

## Objetivos

- Sininho no cabeçalho, só para quem entrou na conta, com número de não lidos, lista dos últimos avisos e página `/avisos`.
- Quatro tipos de aviso:
  1. **Preço-alvo**: um jogo da lista de desejos chegou ao alvo. Avisa uma vez; só avisa de novo se o preço passar do alvo e voltar.
  2. **Respostas**: alguém respondeu ao seu tópico; sua resposta foi marcada como a que resolveu.
  3. **Lançamento**: no dia em que sai um jogo que você segue ou que está na sua lista de desejos (só jogos com dia exato).
  4. **Novo tópico** no fórum de um jogo que você segue.
- Botão "Seguir" na página do jogo; lista dos seguidos em /conta, com "Deixar de seguir".
- Página `/lancamentos/calendario`: próximos 6 meses agrupados por mês e dia, filtro de plataforma, "Me avise" (= seguir) em cada jogo, grupos "Sem dia definido" no mês e "Mais para frente" para trimestre/ano.

## Fora do escopo (não-objetivos)

E-mail, notificação push, avisos de adiamento/mudança de data, avisos para quem não tem conta, configurações por tipo de aviso.

## Restrições

- Vercel Hobby: a tarefa agendada roda **uma vez por dia**. Avisos de preço e de lançamento saem uma vez por dia (pela manhã, junto da coleta de preços, na mesma rota `/api/cron/precos`). Avisos de resposta e de novo tópico saem na hora.
- Uso não comercial do IGDB (sem anúncios, sem cobrança).
- Nada de segredo no código; banco é o Neon de produção.

## Abordagem

Avisos guardados no banco (tabela `notifications`), criados por quem causa o evento: as rotas do fórum (respostas, solução, novo tópico) e a tarefa diária (preço-alvo, lançamentos). O navegador só lê. Alternativas descartadas: calcular tudo no navegador (não funciona com o site fechado nem para respostas de outras pessoas) e uma segunda tarefa agendada só para avisos (o plano grátis já usa a sua para os preços; rodar as duas na mesma chamada é mais simples).

## Como funciona

**Dados**
- `notifications(id, user_id, kind, dedupe_key, text, href, image, created_at, read_at)` com `unique(user_id, dedupe_key)`: um aviso repetido não entra duas vezes. Apagados após 90 dias pela tarefa diária.
- `game_follows(user_id, slug, name, cover_url, created_at)`, chave `(user_id, slug)`. Ao seguir, o servidor confirma o jogo no IGDB (não confia no navegador).
- `price_alert_state(user_id, slug)`: existe enquanto o alvo está "atingido e já avisado"; some quando o preço do dia passa do alvo.
- Tudo com `on delete cascade` no usuário.

**Chaves de não repetir**: `resposta:<id>`, `solucao:<idResposta>`, `topico:<id>`, `lancamento:<slug>`, `alvo:<slug>:<dia>`.

**Tarefa diária** (depois da coleta de preços, que passa a parar aos 200 s):
- Preço-alvo: para cada item `desejo` com alvo, o menor preço de hoje em `price_history` (só se houver preço hoje). Atingiu e não está em `price_alert_state` → aviso "Hades II chegou a R$ 59,90 (seu alvo: R$ 60,00)" e grava o estado. Passou do alvo → apaga o estado.
- Lançamentos: junta os slugs seguidos e os da lista de desejos, pergunta ao IGDB quais têm `first_release_date` entre 2 dias atrás e hoje (fuso de São Paulo) e precisão de dia, e avisa quem segue ou tem na lista de desejos ("Jogo X já foi lançado" no dia, a chave evita repetir).
- Limpeza dos avisos com mais de 90 dias.

**Fórum**: ao criar resposta, avisa o autor do tópico (se não for ele mesmo). Ao marcar solução, avisa o autor da resposta (se não for o dono do tópico). Ao criar tópico, avisa quem segue o jogo (menos o autor). Falha ao avisar nunca quebra a publicação.

**Sininho**: componente no cabeçalho, ao lado do botão da conta, só com sessão. Busca `GET /api/avisos` (últimos 20 + não lidos) ao carregar, a cada 5 minutos com a aba visível e ao voltar para a aba. Abrir o painel não marca como lido; o botão "Marcar como lidos" e o clique num aviso marcam. Página `/avisos` com até 100 avisos.

**Seguir**: `FollowButton` na página do jogo e no calendário ("Me avise" / "✓ Avisaremos"). Sem sessão, chama o mesmo login do botão da conta. Estado dos seguidos carregado uma vez por sessão.

**Calendário**: consulta IGDB dos próximos 180 dias, ordenada por data, até 500 jogos, com filtro de interesse para não encher de jogos desconhecidos (decisão do construtor, conferida com dados reais). Página estática revalidada a cada 6 h, com link a partir de Lançamentos.

## Deixado para quem constrói

Textos exatos, visual do painel, critério de interesse do calendário, tamanho dos lotes do IGDB.
