# Fórum por jogo — design

Data: 2026-12-23 · Branch: `forum` · Reaproveita a moderação, as denúncias, o `/admin` e o limite de envios das avaliações (`docs/superpowers/specs/2026-12-23-avaliacoes-design.md`).

## Por quê

O usuário quer que as pessoas conversem sobre cada jogo (platina, dicas, bugs…), com posts **exclusivamente sobre o jogo** e sem conteúdo nocivo. Continua a ideia de comunidade das avaliações.

## Objetivos

- Fórum por jogo: tópicos com etiqueta (**Dicas, Platina/Conquistas, Bugs, Geral**) e respostas em sequência (sem aninhar).
- Qualquer pessoa lê; quem está conectado cria tópico e responde (não precisa ter zerado).
- Mesma verificação das avaliações antes de publicar: regras simples + moderação grátis da OpenAI; recusa mostra o motivo.
- Marcar **spoiler**: o texto fica borrado até clicar "Mostrar".
- Editar/apagar o que é seu; denúncias (3 escondem); revisão em `/admin`.

## Não objetivos

Avisos de resposta, curtidas, "melhor resposta", imagens, busca no fórum, respostas aninhadas, IA julgando se é sobre o jogo (regras + denúncias cobrem, como nas avaliações).

## Anti-objetivos

Publicar sem verificação; mostrar e-mail; página do jogo deixar de ser estática; excluir a conta deixar textos da pessoa no ar.

## Abordagens

1. **Mesmo modelo das avaliações (escolhida):** tabelas no Postgres da conta, rotas com `withUser`, leitura pelo navegador, `src/lib/moderacao` reaproveitado.
2. Fórum de terceiros embutido (ex.: Discourse, Giscus): outro login, outra moderação, sem a regra "só sobre o jogo" — descartado.
3. Respostas aninhadas estilo Reddit: confuso no celular, mais complexo — descartado.

## Como funciona

### Onde aparece
- Página do jogo: bloco **"Fórum"** depois das avaliações, com os 3 tópicos de atividade mais recente e o link **"Ver todos os tópicos"** (ou "Ninguém abriu um tópico ainda." + "Criar o primeiro tópico").
- `/jogo/<slug>/forum`: título "Fórum de <jogo>", filtros por etiqueta (Todos, Dicas, Platina/Conquistas, Bugs, Geral), botão "Novo tópico" (conectado) ou "Entre para participar.", lista de 20 por vez em ordem de **última atividade**, "Ver mais tópicos". Cada linha: etiqueta, título (borrado não — título nunca tem spoiler; ver abaixo), autor "Ana S.", nº de respostas, "há 2 horas".
- `/jogo/<slug>/forum/<id>`: o tópico (título, etiqueta, autor, data, texto) e as respostas em ordem de chegada, 50 por vez com "Ver mais respostas"; formulário de resposta no fim.
- Ambas as páginas seguem o padrão das páginas de crítica/jogadores (estáticas sob demanda, `revalidate` de 1 dia, dados do jogo do IGDB); tópicos e respostas vêm do navegador.

### Regras de texto (reaproveita `checkRules`, ganha a opção de mínimo de palavras)
- Título: 10–120 caracteres, ≥ 2 palavras, sem quebra de linha; **não** pode ter spoiler (aviso no formulário: "Não coloque spoiler no título.").
- Texto do tópico: 20–5.000 caracteres, ≥ 4 palavras.
- Resposta: 10–2.000 caracteres, ≥ 2 palavras ("Valeu, funcionou!" passa).
- Mesmas recusas: links, e-mail, telefone, caractere repetido, tudo em maiúsculas.
- Título e texto vão juntos numa chamada à OpenAI. Barrado: "Seu post foi barrado por conter conteúdo ofensivo ou perigoso. Reescreva sem isso." Fora do ar: "Não deu para verificar agora. Tente em alguns minutos." Sem `OPENAI_API_KEY`: só leitura.

### Spoiler
Caixa "Contém spoiler" no tópico e na resposta. Texto aparece borrado (`blur`, não selecionável, `aria-hidden` no conteúdo) com botão "Mostrar spoiler"; o leitor de tela anuncia "Spoiler escondido". Na lista de tópicos aparece a etiqueta "Spoiler".

### Editar e apagar
- O autor edita título, etiqueta, texto e spoiler do tópico, e texto/spoiler das respostas; edição passa pela verificação de novo e mostra "(editado)".
- Apagar tópico **sem respostas**: some. **Com respostas**: vira "[tópico apagado pelo autor]" (sem título/texto, sem autor) e as respostas ficam; não aceita respostas novas.
- Apagar resposta: some.
- Excluir a conta: as respostas da pessoa são apagadas; tópicos dela sem respostas somem, com respostas viram "[tópico apagado]" (gatilho no banco antes de apagar o usuário).

### Denúncias e `/admin`
- "Denunciar" em tópico e resposta (conectado, não o próprio, uma vez por pessoa). 3 denúncias ⇒ escondido. Autor vê "Em revisão…". Tópico escondido: para os outros, a página mostra "Este tópico está em revisão." sem respostas; some da lista.
- `/admin` ganha abas **Avaliações** e **Fórum**; o Fórum lista tópicos e respostas escondidos (jogo, título ou trecho, denúncias) com Restaurar e Apagar.

### Limite
20 envios por pessoa por hora **somando** avaliações e fórum (o limite das avaliações sobe de 10 para 20). Mensagem igual: "Muitos envios. Tente daqui a pouco."

### Dados (`scripts/conta.sql`)
- `forum_topics(id bigserial pk, slug, game_name, user_id text null → "user" on delete set null, tag check in ('dicas','platina','bugs','geral'), title, body, spoiler bool, status 'visible'|'hidden', deleted bool default false, reply_count int default 0, last_activity_at, created_at, updated_at, edited bool)`, índice `(slug, status, last_activity_at desc)`.
- `forum_replies(id bigserial pk, topic_id → forum_topics on delete cascade, user_id → "user" on delete cascade, body, spoiler, status, created_at, updated_at, edited bool)`, índice `(topic_id, id)`.
- `forum_reports(kind 'topic'|'reply', target_id bigint, user_id → "user" on delete cascade, created_at, pk(kind, target_id, user_id))`.
- Gatilho `before delete on "user"` para o anonimato descrito acima.
- `reply_count` e `last_activity_at` mudam ao responder/apagar resposta (só respostas visíveis contam).

### Privacidade
Nova seção "Fórum": tópicos e respostas ficam públicos com nome curto e foto; texto vai à OpenAI só para checar conteúdo nocivo; apague quando quiser; ao excluir a conta, os posts saem.

## Fica para quem constrói
Visual seguindo o tema escuro, "há 2 horas" (formatação relativa em pt-BR), paginação por offset, textos de carregando/erro, testes no padrão das avaliações (PGlite, rotas com mocks, componentes).
