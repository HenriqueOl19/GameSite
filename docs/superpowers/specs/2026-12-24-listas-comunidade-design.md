# Listas da comunidade — design

Aprovado pelo usuário em 2026-12-24 ("pode seguir assim").

## Por quê

Trazer gente pelo Google com páginas que respondem buscas como "melhores jogos co-op", e dar motivo para voltar e compartilhar.

## Objetivos

- Com conta, criar listas em `/listas/nova`: título (5–80), descrição (até 1000, opcional), 2–100 jogos (busca para adicionar), setas para ordenar, comentário opcional por jogo (até 300), "lista numerada", visibilidade Pública / Só eu. Até 50 listas por pessoa.
- Regras + moderação OpenAI (como o fórum), no limite de envios por hora compartilhado.
- Página `/listas/<id>-<slug>` pronta no servidor (Google lê): autor com link do perfil, descrição, jogos na ordem com comentários (números se numerada), curtidas; "Curtir", "Compartilhar", "Salvar estes jogos na Minha lista", "Denunciar"; dono vê "Editar" e "Excluir". Slug errado redireciona para o certo.
- `/listas`: abas "Em alta" (curtidas nos últimos 30 dias, depois total) e "Novas"; cards com mosaico de 4 capas, título, autor, nº de jogos, curtidas. Link "Listas" no menu.
- Página do jogo: "Aparece nas listas" (até 6 públicas, mais curtidas). Perfil: seção "Listas" (públicas; na própria conta também "Só eu" e as curtidas).
- 3 denúncias escondem; /admin ganha a aba "Listas" (restaurar/apagar). Excluir a conta apaga as listas.
- Sitemap com as listas públicas; título, descrição e imagem de compartilhamento (mosaico) por lista.

## Fora do escopo

Comentários em listas, seguir listas, colaborar em lista, notificações de curtida.

## Abordagens

1. **Página da lista pronta no servidor (escolhida):** lê o banco no servidor com `revalidate`; editar/curtir chama `revalidatePath('/listas/[id]', 'page')`. O Google lê tudo.
2. Carregar no navegador (como fórum e perfil): mais simples, mas o Google não vê o conteúdo — perde o motivo principal.

## Como

- Tabelas `community_lists`, `community_list_items`, `list_likes`, `list_reports` em `scripts/conta.sql` (on delete cascade pelo usuário).
- Jogos guardados com o resumo (como `list_items.game`), sem consultar o IGDB para mostrar a lista.
- "Aparece nas listas" e o perfil carregam no navegador (não regeram páginas de jogo).

## Deixado para quem constrói

Visual, textos, paginação (24 por página).
