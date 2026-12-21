# Página de notas do jogo — design curto

**Pedido:** ao clicar nas notas (Crítica / Jogadores) da página do jogo, abrir uma página própria, "bem bonita e estilizada", sobre as avaliações.

**Limite dos dados:** o IGDB só dá nota e quantidade (crítica: `aggregated_rating(_count)`; jogadores: `rating(_count)`), sem textos de avaliação. A API pública de avaliações da Steam não respondeu. Por isso a página é sobre as **notas** e manda para onde ler as análises.

**Abordagens consideradas:** (1) página "Notas" visual com os dados que já temos — **escolhida pelo usuário**; (2) avaliações escritas no próprio site (precisa banco, login e moderação — fora do escopo); (3) raspar avaliações da Steam (frágil, só PC).

## O que a página mostra (`/jogo/<slug>/notas`)
- Cabeçalho com capa pequena, nome, "← Voltar para o jogo".
- Dois medidores grandes (anel SVG): Crítica e Jogadores, com a nota, o veredito ("Aclamado" ≥ 90, "Bem avaliado" 75–89, "Misto" 50–74, "Mal avaliado" < 50), cor igual às faixas do site e a contagem ("10 análises", "2.388 avaliações"). Lado sem nota: "Ainda sem nota".
- Frase de comparação: "Crítica e jogadores concordam" (diferença ≤ 5) ou "A crítica gostou mais (+N pontos)" / "Os jogadores gostaram mais (+N pontos)". Só com as duas notas.
- Gráfico "Comparado com jogos parecidos": barras horizontais com a nota geral (`total_rating`) do jogo e dos jogos da mesma franquia e do mesmo estúdio que têm nota (sem repetidos), do maior para o menor, até 10 barras; o jogo atual em destaque (cor da marca), os outros em cinza; nome e número escritos em cada barra; cada barra é link para o jogo. Some se não houver outros jogos com nota.
- "Onde ler as análises": links externos (nova aba) — crítica: busca no OpenCritic; jogadores: avaliações da Steam (`<url da loja>#app_reviews_hash`) quando há Steam, senão busca no Metacritic.
- Sem nenhuma nota: mensagem "Este jogo ainda não tem notas." e os links.

## Regras
- Mesmos dados e cache de `getJogo` (nenhuma consulta nova). ISR 24 h, `generateStaticParams` vazio. Jogo inexistente → 404. Título "Notas de {Nome} — GameSite".
- Na página do jogo, as pílulas de nota viram um link para `/jogo/<slug>/notas` com nome acessível "Ver as notas em detalhe".
- pt-BR, teclado, SVG próprios, sem dependências novas, sem afiliados.
