# Avaliações da comunidade — design

Data: 2026-12-23 · Branch: `avaliacoes` · Próximo projeto (spec à parte): fórum por jogo, que reaproveita a moderação daqui.

## Por quê

O GameSite tem conta (login com Google, lista salva no banco). O usuário quer que a comunidade avalie os jogos, com nota e justificativa, **só quem zerou o jogo**, e que nada nocivo ou fora do assunto seja publicado. É o primeiro passo para virar comunidade sem virar terra de ninguém.

## Objetivos

- Quem tem conta e marcou o jogo como **Zerei** dá de 1 a 5 estrelas e escreve por que (20 a 1.000 caracteres).
- Antes de publicar: regras simples barram o que obviamente não é avaliação; a moderação grátis da OpenAI barra conteúdo nocivo. Resposta em poucos segundos, com o motivo quando recusa (dá para reescrever).
- Qualquer visitante vê a média e as avaliações na página do jogo.
- Denúncias: 3 denúncias escondem a avaliação até o dono do site revisar em `/admin`.

## Não objetivos

Fórum (próximo spec), curtidas/"útil", respostas a avaliações, notificações, banir usuários, avaliação sem ter zerado, IA que julga se o texto é sobre o jogo (a moderação da OpenAI não faz isso; regras + denúncias cobrem).

## Anti-objetivos

- Publicar algo sem verificação (OpenAI fora do ar ⇒ não publica).
- Mostrar o e-mail de quem avalia.
- Chave da OpenAI no código ou no git.
- Página do jogo deixar de ser estática ou ficar lenta por causa das avaliações.

## Abordagens consideradas

1. **Regras simples + moderação OpenAI + denúncias (escolhida pelo usuário).** Custo zero; barra lixo óbvio e conteúdo nocivo; o fora do assunto que escapar sai por denúncia.
2. Só moderação OpenAI + denúncias: deixa passar "primeiro!!!", propaganda.
3. Aprovação manual de tudo: seguro, mas o dono vira gargalo e quem escreve espera.
(Antes disso, Claude Haiku julgando o assunto foi oferecido e recusado pelo custo: o usuário escolheu a moderação grátis da OpenAI.)

## Como funciona

### Quem pode avaliar
- Conectado **e** com o jogo na lista com status `zerei` (conferido no servidor, tabela `list_items`).
- Uma avaliação por pessoa por jogo; pode editar e apagar a sua.
- Se depois mudar o status do jogo ou tirá-lo da lista, a avaliação fica (decisão minha: a pessoa zerou de fato).
- Excluir a conta apaga as avaliações (cascade).

### Regras simples (servidor, antes da OpenAI) — mensagens em pt-BR
- Texto (após `trim`, espaços colapsados) entre 20 e 1.000 caracteres; pelo menos 4 palavras.
- Sem links (`http`, `www.`, domínios tipo `algo.com`/`.com.br`/`.gg`), e-mail ou telefone (8+ dígitos seguidos, com ou sem espaços/traços).
- Sem o mesmo caractere 6+ vezes seguidas ("kkkkkk", "!!!!!!", "aaaaaa").
- Não mais que 70% de letras maiúsculas (quando houver 20+ letras).
- Estrelas: inteiro de 1 a 5.

### Moderação (OpenAI)
- `POST https://api.openai.com/v1/moderations`, modelo `omni-moderation-latest`, entrada = texto; timeout 8 s; chave em `OPENAI_API_KEY` (só `.env.local` e Vercel).
- `results[0].flagged === true` ⇒ recusa com "Sua avaliação foi barrada por conter conteúdo ofensivo ou perigoso. Reescreva sem isso." (sem expor categorias).
- Erro/timeout ⇒ 503 "Não deu para verificar agora. Tente em alguns minutos." Nada é salvo.
- Sem `OPENAI_API_KEY` ⇒ avaliações desligadas para envio (a seção mostra as existentes; o botão Avaliar não aparece).
- Módulo isolado (`src/lib/moderacao/`) com `checkRules(text)` e `moderate(text)` para o fórum reaproveitar.

### Limite contra spam
- Até 10 envios (criar/editar, aprovados ou não) por pessoa por hora ⇒ 429 "Muitos envios. Tente daqui a pouco." Registro em tabela de tentativas, limpa as de mais de 1 dia.
- Denúncias: uma por pessoa por avaliação; não pode denunciar a própria.

### Denúncias e revisão
- Botão "Denunciar" (só conectado). Na 3ª denúncia a avaliação fica `hidden`: some para o público; o autor ainda a vê com o aviso "Em revisão".
- Editar uma avaliação escondida não a reexibe (decisão minha).
- `/admin` (client, `noindex`): só abre para e-mails em `ADMIN_EMAILS` (vírgulas, variável de ambiente). Lista as escondidas (jogo, nota, texto, nº de denúncias, data) com **Restaurar** (volta a `visible`, zera denúncias) e **Apagar**. Para os outros: 404.

### Na página do jogo
- Nova seção "Avaliações da comunidade" depois das fichas (`FichaCards`), componente client que busca `GET /api/avaliacoes?jogo=<slug>` (a página continua estática).
- Cabeçalho: média (1 casa, ex. 4,3) + estrelas + "N avaliações". Sem avaliações: "Ninguém avaliou ainda."
- Lista: 10 mais recentes, "Ver mais" carrega as próximas 10. Cada uma: foto e nome curto ("Ana S.", primeiro nome + inicial do último), estrelas, data, texto. Na sua: Editar / Apagar. Nas dos outros: Denunciar.
- Formulário (estrelas clicáveis com teclado + texto com contador): aparece para quem pode avaliar. Sem conta: "Entre para avaliar". Conectado sem ter zerado: "Marque o jogo como Zerei na sua lista para avaliar."
- Erros da moderação/regras aparecem no formulário (role=alert) sem perder o texto.

### Dados (Postgres, `scripts/conta.sql` + `npm run db:migrate`)
- `reviews(id bigserial pk, user_id text → "user"(id) on delete cascade, slug text, game_name text, stars smallint check 1–5, body text, status text check ('visible','hidden') default 'visible', created_at, updated_at, unique(user_id, slug))`, índice `(slug, status, created_at desc)`.
- `review_reports(review_id → reviews on delete cascade, user_id → "user" on delete cascade, created_at, pk(review_id, user_id))`.
- `submission_log(user_id → "user" on delete cascade, created_at)` para o limite por hora (o fórum reaproveita).

### Rotas
- `GET /api/avaliacoes?jogo=&antes=` público: `{average, count, reviews:[{id, author, image, stars, body, createdAt, mine, hidden?}], next?, me: {canReview, reason?, review?} | null, enabled}`.
- `PUT /api/avaliacoes` (criar/editar a sua: `{jogo, gameName, stars, body}`) → 200 com a avaliação, 400 regra (`{error, message}`), 403 não zerou, 422 barrada pela moderação, 429, 503.
- `DELETE /api/avaliacoes?jogo=` apaga a sua.
- `POST /api/avaliacoes/denunciar` `{id}` → 204.
- `GET/POST/DELETE /api/admin/avaliacoes` só admin.
- Todas as mudanças usam `withUser` (mesma origem, sessão, 503 se o banco cair).

### Privacidade
Atualizar `/privacidade`: a avaliação, o nome curto e a foto ficam públicos; o texto é enviado à OpenAI só para verificar conteúdo nocivo; a pessoa apaga a avaliação quando quiser.

## Configuração (usuário)
Criar conta na OpenAI, gerar `OPENAI_API_KEY`, pôr no `.env.local` e na Vercel; `ADMIN_EMAILS` com o próprio e-mail na Vercel e no `.env.local`; rodar `npm run db:migrate`; Redeploy.

## Fica para quem constrói
Visual das estrelas e da seção (seguindo o tema escuro), textos exatos de vazio/carregando, paginação por cursor, como medir "palavras", testes (regras puras, moderação com fetch simulado, banco com PGlite, rotas, componentes).
