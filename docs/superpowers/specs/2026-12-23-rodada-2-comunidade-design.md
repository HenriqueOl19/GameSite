# Rodada 2 — Comunidade: "Útil", "Resolveu" e perfil público

Data: 2026-12-23. Aprovado pelo usuário ("pode seguir assim").

## Por quê
Rodada 2 de 6. As avaliações e o fórum já existem; esta rodada ajuda as melhores contribuições a aparecer
e dá identidade a quem participa.

## O que entra

### 1. Botão "Útil" (avaliações e respostas do fórum)
- Mostra `👍 Útil · N` (sem número quando N = 0). Pressionado = `aria-pressed="true"`.
- Só conectado vota; um voto por pessoa e item; clicar de novo desfaz.
- Não vale no próprio texto (botão não aparece; a API responde 403).
- Itens escondidos ou inexistentes: 404.
- Sem conta: mostra só o número, sem botão (como "Denunciar"). (Decisão do construtor.)
- Avaliações passam a abrir com **as mais úteis primeiro** (empate: mais novas). A paginação vira por posição
  (`?desde=N`, mesmo padrão do fórum); `next` passa a ser a posição seguinte ou null.
- Respostas do fórum continuam em ordem de envio (conversa).

### 2. "Resposta que resolveu"
- Só o autor do tópico marca uma resposta com "✓ Resolveu"; pode trocar ou desmarcar ("Desmarcar").
- Vale para qualquer etiqueta. O autor pode marcar a própria resposta, se achou a solução sozinho. (Decisão do construtor.)
- A resposta marcada ganha selo verde "Resolveu" e aparece também logo abaixo do tópico (destaque), além do lugar normal.
- Tópico apagado ou escondido não aceita marcar. A resposta precisa ser do tópico e estar visível.
- Se a resposta for apagada/escondida, o tópico deixa de estar resolvido (a consulta só considera a resposta visível).
- Na lista de tópicos (página do fórum e bloco na página do jogo): selo "Resolvido".

### 3. Perfil público `/u/<handle>`
- Handle = nome curto em slug + código: `ana-s-7k2p3x9q` (código = 8 primeiros caracteres do id da conta, minúsculos).
  A parte do nome é decorativa: a busca usa só o código; com nome desatualizado, a página redireciona para o handle atual.
- Mostra: foto, nome curto ("Ana S."), "Membro desde dez. de 2026" e abas **Avaliações** e **Tópicos** (até 50 de cada, mais novos primeiro,
  só visíveis; tópicos apagados não aparecem).
- **Lista dos jogos: desligada até a pessoa ligar** em /conta ("Mostrar minha lista no perfil público").
  Ligada, mostra contagens "N zerados · N jogando · N desejos · N quero jogar" e os jogos zerados (capa + nome, link para o jogo).
- Nomes nas avaliações e no fórum viram links para o perfil; o menu da conta e /conta ganham "Meu perfil".
- Perfil vazio: só o cabeçalho e "Ainda não participou da comunidade.". Código inexistente: 404 ("Perfil não encontrado").
- Perfis não vão para o sitemap e têm `noindex`.
- Página Privacidade ganha a seção "Perfil público".

## Fora desta rodada
Sininho/avisos (rodada 3), seguir pessoas, editar nome/foto do perfil (vêm do Google).

## Restrições
- Nunca expor e-mail. Nome sempre via `shortName`.
- Páginas continuam estáticas/ISR; dados carregam no navegador (padrão do fórum).
- Uso não comercial do IGDB.

## Abordagens
- **Escolhida:** tabelas novas pequenas — `helpful_votes(kind, target_id, user_id)` polimórfica para avaliações e respostas,
  `forum_topics.solution_reply_id`, `profile_settings(user_id, show_list)` — e handle derivado do id (sem tabela nem migração de dados).
- Descartada: contador `helpful_count` nas tabelas (mais rápido, mas exige manter em sincronia em voto/desfazer/exclusão de conta);
  com o volume atual, `count(*)` por subconsulta com índice basta.
- Descartada: handle escolhido pela pessoa (precisa de tela de edição, validação e unicidade; fica para depois se pedirem).

## Fica a cargo do construtor
Layout das abas do perfil, posição exata do botão "Útil", textos de erro curtos.
