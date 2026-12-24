# Metas e conquistas — design

Aprovado pelo usuário em 2026-12-24 ("pode seguir assim").

## Por quê

Fazer quem já usa voltar sempre: marcar "Zerei", ver a meta andar, ganhar selos.

## Objetivos

- Página `/minha-lista/conquistas` (botão na Minha lista).
- **Meta do ano**: quantos jogos zerar (sugestões 12, 24, 52); barra "9 de 24 zerados em 2027" e ritmo ("no ritmo" / "faltam N para acompanhar o ano"); parabéns ao bater; dá para trocar.
- **Sequência**: meses seguidos com pelo menos um jogo zerado, e o recorde.
- **Desafio do mês**: um por mês, muda sozinho; cumprido ou não; selo "Desafiante" a cada 3 cumpridos.
- **~20 selos de jogo** com ícone, nome, dica e progresso.
- Aviso "Selo desbloqueado" ao abrir o site depois de ganhar um selo novo (primeira vez: sem enxurrada de avisos).
- Perfil público: selos de jogo junto aos de comunidade se a lista estiver à mostra; a meta só se a pessoa quiser.
- Funciona sem conta (lista do navegador); a meta vai para a conta quando conectado.

## Fora do escopo

Prêmios, ranking entre pessoas, notificações por e-mail.

## Como

- Motor puro em `src/lib/conquistas/` (serve no navegador e no servidor), a partir dos itens da lista, tempos para zerar e data atual.
- Meta: `localStorage` `gamesite:metas`; conta: tabela `user_goals (user_id, year, target)` + `profile_settings.show_goal`; rota `/api/conta/metas`. A conta vence; sem meta na conta, a do navegador sobe.
- "Limpou a fila" = Quero jogar vazio com 10+ jogos zerados (a lista não guarda histórico da fila).
- Desafios do passado são recalculados pelos jogos zerados em cada mês.
- Perfil: sem os selos que dependem do tempo para zerar (o servidor não busca tempos ali).

## Abordagens

1. **Calcular tudo da lista, no navegador (escolhida)**: funciona sem conta, sem tabela de selos.
2. Guardar selos no servidor: precisaria de conta e de recalcular a cada mudança.
