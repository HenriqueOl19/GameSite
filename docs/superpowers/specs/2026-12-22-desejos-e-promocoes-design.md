# Lista de desejos, aviso de promoção e página de promoções — design

Aprovado pelo usuário em 2026-12-22 ("quarta seção, aviso no site e /promocoes desse jeito").

## Por quê

O usuário quer marcar jogos que pretende comprar e saber quando entram em promoção, e ter uma página com as promoções da semana filtrada por plataforma. O site não tem login: tudo que é pessoal fica no navegador.

## O que muda

1. **Lista de desejos** — quarta situação da Minha lista (`desejo`, "Lista de desejos", sentido "quero comprar"). "Quero jogar" passa a ser "já tenho, falta jogar". Mesmo botão ♡ (o menu ganha a opção), mesma lista no navegador, vai no link de compartilhar (letra `d`). Seção própria na Minha lista, entre "Quero jogar" e "Zerei".
2. **Aviso no site** — ao abrir qualquer página, o navegador confere os preços dos jogos da lista de desejos (até 30, pela rota `/api/precos`, que já tem cache de 6 h). Se algum tem desconto:
   - faixa abaixo do cabeçalho: "2 jogos da sua lista de desejos estão em promoção" + "Ver" (leva à seção) + fechar (fica fechada nesta sessão até mudar o conjunto de jogos em promoção);
   - selo "%" no link "Minha lista" do menu;
   - na seção, cada jogo em promoção mostra o melhor desconto: "-75% R$ 74,97 na Steam".
3. **Página `/promocoes`** — jogos com desconto entre os populares do site (Em alta + Sempre populares, ~150) e os destaques em promoção da Steam (lista pública `featuredcategories`, ligados ao IGDB pelo id da Steam). Os preços vêm das 6 lojas que o site já consulta. Filtro por plataforma (loja → plataforma: Steam/GOG = PC, PS Store = PlayStation, Xbox = Xbox, eShop = Nintendo, App Store = Celular) e ordem (maior desconto / menor preço). Item "Promoções" no menu. Lista calculada no servidor e guardada por 6 h (só quando há pelo menos uma promoção).

## Abordagens consideradas

- Desejos como marca separada (pode estar em "Quero jogar" e na lista de desejos) — mais flexível, mais botões. Escolhida: quarta situação.
- Aviso por notificação do navegador (precisa de banco de dados, rotina diária e, no iPhone, site instalado) — fica para uma segunda etapa. Escolhido: aviso dentro do site.
- Promoções só das listas das lojas — só Steam e GOG têm lista pública confiável; PS/Xbox/Nintendo ficariam de fora. Escolhido: populares do site em todas as lojas + destaques da Steam.

## Limites conhecidos

- No console, só entram jogos populares do site, não toda promoção da loja.
- O aviso só aparece quando a pessoa abre o site.
- GOG fica só pelos preços dos populares (a lista de promoções da GOG não filtrou de forma confiável no teste).

## Plano (execução direta, TDD)

1. Situação `desejo`: `lista.ts`, `listaLink.ts` (`d`), página `/lista`, seção na Minha lista (4 cartões no resumo).
2. Promoções da lista de desejos no navegador: hook com cache por sessão, faixa no layout, selo no menu, desconto na seção.
3. `getPromocoes()` no servidor: candidatos (populares + Steam), ids das lojas, preços com concorrência limitada, guardado 6 h.
4. Página `/promocoes` (filtros, ordem, carregando), link no menu, mapa do site.
