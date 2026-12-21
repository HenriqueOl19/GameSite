# GameSite — visual "loja escura premium" (design curto)

Data: 2026-12-21

## Intenção

Deixar o site mais bonito e com cara de loja de jogos caprichada, **só no visual**. As páginas, os dados e as funções continuam os mesmos.

## Objetivos (o que o usuário aprovou)

- **Destaque da página inicial em carrossel** com os 5 jogos mais em alta. Cada um mostra a arte em tela larga, a capa ao lado, a nota, os gêneros e um botão "Ver jogo". Troca sozinho a cada 6 s e tem pontinhos para navegar.
- **"Em alta agora" no formato Top 10**, com números grandes atrás de cada capa.
- **Fileiras com setas** no computador e bordas que esmaecem, indicando que há mais jogos de lado.
- **Cards** com cantos mais arredondados e efeito de "levantar" com brilho ao passar o mouse. A nota fica colorida (verde, amarelo ou vermelho) e o gênero aparece embaixo do nome.
- **Cabeçalho** com vidro fosco, logo com ícone e atalhos de estilos logo abaixo (Soulslike, RPG, Roguelike…).
- **Página do jogo** com a arte desfocada ocupando o fundo, as informações num painel de vidro e uma galeria de imagens que abre em tela cheia.
- **Acabamento:** fonte de título com mais personalidade, degradê roxo-azulado nos detalhes, esqueletos animados durante o carregamento e ajustes finos no celular.

## Fora do escopo

Funções novas (contas, favoritos, filtros), mudanças nas consultas ao IGDB além do necessário para o visual, e tema claro.

## O que faria isso fracassar

- O site ficar mais lento ou pesado. Animações e imagens não podem atrasar a primeira pintura.
- Perder acessibilidade: o carrossel precisa poder ser pausado e respeitar "reduzir movimento"; setas e galeria precisam funcionar no teclado.
- Copiar a identidade visual de uma loja existente. A direção é própria.

## Abordagens consideradas

1. **Retoques pontuais** (cores, espaçamentos, sombras): é barato, mas não entrega a sensação de "loja premium".
2. **Loja escura premium com Tailwind e componentes próprios.** **Escolhida.** Entrega tudo o que foi aprovado sem dependências novas e mantém o site leve.
3. **Biblioteca de componentes e de animação** (por exemplo, shadcn/ui ou Framer Motion): é mais rápida de compor, mas pesa no navegador e é mais do que esse visual precisa.

## Decisões minhas (para conferir)

- Nada de bibliotecas novas. Carrossel, setas e galeria são componentes próprios, em CSS e React.
- **Fonte de título:** Space Grotesk via `next/font`. O texto continua em Geist.
- **Degradê** de violeta (`violet-500`) a ciano (`cyan-400`) em detalhes: logo, botão principal, aba ativa e números do Top 10.
- **Cores da nota:** verde a partir de 75, amarelo de 50 a 74, vermelho abaixo de 50.
- **Gênero nos cards em pt-BR,** usando a tabela de estilos. Isso exige trazer também o ID do gênero na consulta resumida.
- **O carrossel mostra as posições 1–5 e o Top 10 mostra as posições 1–10.** A repetição é intencional, como nas vitrines de loja. Qualquer card entra em "Sempre populares" e nas fileiras de estilo sem números.
- **Carrossel:** pausa ao passar o mouse ou focar, tem botão de pausar, não troca sozinho com "reduzir movimento" e as setas do teclado funcionam.
- **Galeria:** abre em tela cheia ao clicar, com setas e Esc. O foco volta para a miniatura ao fechar.
- **Atalhos de estilos no cabeçalho:** os mesmos 6 estilos da página inicial, com rolagem lateral no celular.
- **Esqueletos:** arquivos `loading.tsx` para a página inicial, a do jogo e a do estilo.

## Deixado para o construtor

Medidas exatas, sombras e tempos de animação, dentro da direção acima. Ícones em SVG inline.
