# Rodada 1 — Alcance: prévia por jogo e instalar como app

Data: 2026-12-23. Aprovado pelo usuário ("pode seguir assim, só o sininho e junta o login").

## Por quê
Primeira de 6 rodadas para deixar o portal "excelente". Esta rodada melhora como o site aparece fora dele:
no WhatsApp/Discord ao compartilhar um jogo, e na tela inicial do celular.

## O que entra
1. **Prévia por jogo.** Ao colar `/jogo/<slug>` em um app de mensagem, aparece um cartão 1200×630 gerado pelo
   Next (`opengraph-image` no segmento do jogo): capa à esquerda, nome, ano e nota da crítica (se houver),
   "GAMESITE" no topo, nas cores do site (fundo escuro com brilhos roxo/ciano, como a prévia geral).
   Sem capa: só o texto. Jogo inexistente: a prévia geral.
   Para o arquivo valer, `generateMetadata` da página do jogo deixa de definir `openGraph.images`/`twitter.images`
   (pela regra do Next 16, `images` explícito, mesmo vazio, sobrepõe o arquivo).
2. **Instalar como app (PWA).** `manifest` com nome "GameSite", `display: standalone`, fundo e tema `#09090b`,
   ícones PNG 192 e 512 (o controle do logo em degradê roxo→ciano sobre fundo escuro), mais `icon` e `apple-icon`
   gerados do mesmo desenho. Sem service worker / modo offline (catálogo depende da internet).
3. **Aviso de erro no login** (branch `login-erro`, já feito e testado) entra no mesmo PR.

## Fora desta rodada
Rodadas 2–6 (comunidade, sininho, lista, Steam, monitoramento). Avisos por e-mail ficam fora: só o sininho.

## Restrições
Uso não comercial do IGDB (sem anúncios/afiliados). Páginas continuam estáticas/ISR.

## Abordagens
- **Escolhida:** convenções de arquivo do Next (`opengraph-image.tsx`, `manifest.ts`, `icon.tsx`, `apple-icon.tsx`)
  com `ImageResponse` — já usado na prévia geral, sem dependências novas.
- Descartada: PNGs estáticos desenhados à mão em `public/` (ícones ficariam fora de sincronia com o logo em SVG);
  biblioteca de PWA (next-pwa) — traria service worker que não queremos.

## Fica a cargo do construtor
Layout exato do cartão, rota dos ícones 192/512 (route handler estático).
