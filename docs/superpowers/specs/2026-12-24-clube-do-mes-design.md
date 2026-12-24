# Clube do jogo do mês — design

Aprovado pelo usuário em 2026-12-24 ("pode seguir assim"), com o site escolhendo os candidatos.

## Por quê
Criar comunidade e um motivo para voltar todo mês, aproveitando o fórum, a lista e os selos.

## Objetivos
- `/clube` no menu: jogo do mês (capa, tempo, preço, "Entrar no clube" → põe em Jogando), quantos entraram e quantos zeraram, 4 tópicos semanais, votação do próximo mês (dia 20 ao fim do mês, 4 candidatos, 1 voto trocável, % só depois de votar, empate → nota maior) e meses anteriores.
- Candidatos automáticos: nota boa, até ~15 h para zerar, estilos variados, sem repetir vencedores; /admin troca um candidato.
- Ver sem conta; entrar, votar e conversar com conta.
- Selos "Membro do clube" (zerou o jogo do mês dentro do mês) e "Clube fiel" (3 meses).
- Sininho para quem já entrou alguma vez: votação aberta e jogo novo.
- 1º mês: jogo escolhido pelo site, sem votação.

## Fora do escopo
E-mail, chat, prêmios, indicações da comunidade.

## Como
- Tudo pela data (fuso de Brasília), sem cron: ao abrir `/clube`, `ensureClub` cria o que falta (vencedor do mês, candidatos a partir do dia 20, tópico da semana) com `on conflict do nothing`.
- Tabelas: `club_months`, `club_candidates`, `club_votes`, `club_members`, `club_topics`; etiqueta `clube` no fórum (só o sistema usa), tópicos sem autor, mostrados como "Clube SavePoint".
- "Zerou no mês": item da lista (conta) com Zerei e `finished_at` dentro do mês. Os selos vêm do histórico público do clube + lista (funciona sem conta).

## Abordagens
1. **Lazy pela data (escolhida)**: sem depender do `CRON_SECRET`; a 1ª visita do mês faz o trabalho.
2. Cron diário: mais previsível, mas o `CRON_SECRET` não está configurado.
