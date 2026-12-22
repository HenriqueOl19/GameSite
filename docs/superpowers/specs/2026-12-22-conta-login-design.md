# Conta com login (Google e Discord) e dados na nuvem — design

Aprovado pelo usuário em 2026-12-22 ("pode seguir com Google e Discord"), sobre a proposta: entrar com Google/Discord, a conta guarda o que hoje fica no navegador, primeiro login junta o que já está no navegador, "Excluir minha conta", página de privacidade.

## Por quê

Hoje a Minha lista (situação, data, preço-alvo) e os vistos recentemente ficam só no navegador: trocar de aparelho ou limpar o navegador perde tudo. É também a base para avisos com o site fechado e histórico de preço.

## Decisões

- **Login**: Google e Discord, sem senha e sem serviço de e-mail. Biblioteca **Better Auth** 1.7 (estável, suporta Next 16; o Auth.js v5 segue em beta e hoje é mantido pela mesma equipe, que recomenda o Better Auth para projetos novos). Sessão guardada no banco, cookie httpOnly.
- **Banco**: Postgres da Neon, criado pelo usuário no painel da Vercel (Storage → Neon), variável `DATABASE_URL`. Driver `pg`.
- **Tabelas**: as do Better Auth (`user`, `session`, `account`, `verification`) e duas nossas, apagadas junto com o usuário (`on delete cascade`):
  - `list_items(user_id, slug, status, added_at, target, game jsonb, updated_at)`
  - `recent_views(user_id, slug, viewed_at, game jsonb)`
  Criadas por `npm run db:migrate` (lê `.env.local`, não imprime segredos).
- **Sem conta configurada** (faltam variáveis): o site funciona como hoje e o botão "Entrar" não aparece.
- **Páginas continuam estáticas**: a sessão é lida no navegador (`GET /api/conta`), nunca no layout.
- **Sincronização**:
  - 1º login neste navegador: o que está no navegador vai para a conta (regra abaixo). Depois, navegador = cópia da conta.
  - Regra de conflito no 1º login: jogo só no navegador → entra na conta; jogo nos dois → fica a versão da conta, mas o preço-alvo do navegador entra se a conta não tiver um. Vistos: junta os dois, os 12 mais recentes.
  - Visitas seguintes: a conta substitui a cópia do navegador.
  - Cada mudança (salvar, trocar situação, preço-alvo, remover, ver jogo, limpar vistos) é enviada na hora; falha de rede não desfaz a mudança local.
  - **Sair** apaga a cópia local (computador compartilhado). **Excluir minha conta** apaga tudo no banco e no navegador.
- A comparação (passageira) e o aviso fechado continuam só no navegador.
- **Contas Google e Discord com o mesmo e-mail** viram a mesma conta (vinculação do Better Auth com provedores confiáveis).
- **Privacidade (LGPD)**: guarda nome, e-mail e foto do provedor + os jogos. Página `/privacidade`; exclusão de conta na página `/conta`.

## O que o usuário configura (passo a passo na entrega)

`DATABASE_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL` (só local: `http://localhost:3000`), `GOOGLE_CLIENT_ID/SECRET`, `DISCORD_CLIENT_ID/SECRET`, no `.env.local` e na Vercel. Redirecionamentos: `<site>/api/auth/callback/google` e `/discord`.

## Plano (execução direta, TDD)

1. Servidor: conexão, Better Auth, rota `/api/auth/[...all]`, script de migração.
2. Dados da conta no servidor (`dados.ts`) e rotas `/api/conta` (status+dados, sincronizar, lista, vistos).
3. Navegador: sincronização (`nuvem.ts`), ganchos em lista/vistos, `AccountSync` no layout.
4. Interface: botão Entrar/menu da conta no cabeçalho (e no menu do celular), páginas `/conta` e `/privacidade`.
