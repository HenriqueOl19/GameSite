import { getStyle, HOME_STYLE_SLUGS } from "@/lib/catalog/styles";
import type { Style } from "@/lib/catalog/types";

export type NavItem = { href: string; label: string; description: string; icon: string };
export type NavGroup = { id: string; label: string; items: NavItem[] };

/** Grupos do menu do computador (cada um abre um painel). Ícones: caminhos SVG 24×24 de traço. */
export const NAV_GROUPS: NavGroup[] = [
  {
    id: "descobrir",
    label: "Descobrir",
    items: [
      { href: "/em-alta", label: "Em alta", description: "O que mais estão jogando agora", icon: "M12 3c1 3 4 4.5 4 8.5a4 4 0 0 1-8 0c0-1.5.6-2.6 1.5-3.5.2 1.5 1 2.3 2 2.5C11 8.5 11 5.5 12 3zM7 14.5a5 5 0 0 0 10 0" },
      { href: "/lancamentos", label: "Lançamentos", description: "Saindo agora e o que vem por aí", icon: "M4 7h16v13H4zM4 11h16M9 4v5M15 4v5" },
      { href: "/promocoes", label: "Promoções", description: "Descontos nas lojas, em reais", icon: "M3 12V4h8l10 10-8 8L3 12zM7.5 8.5h.01" },
      { href: "/melhores", label: "Melhores do ano", description: "O ranking dos mais bem avaliados de cada ano", icon: "M8 4h8v5a4 4 0 0 1-8 0V4zM8 6H5a3 3 0 0 0 3 3M16 6h3a3 3 0 0 1-3 3M12 13v4M8 20h8" },
      { href: "/franquias", label: "Franquias", description: "Todos os jogos de cada série, em ordem", icon: "M12 3l9 5-9 5-9-5 9-5zM3 13l9 5 9-5M3 17l9 5 9-5" },
      { href: "/desafio", label: "Que jogo é esse?", description: "Desafio diário: adivinhe o jogo pela capa", icon: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z" },
      { href: "/match", label: "Match de jogos", description: "Arraste capas e ganhe uma lista de jogos parecidos", icon: "M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" },
      { href: "/surpresa", label: "Me surpreenda", description: "Um jogo sorteado pelo seu gosto", icon: "M5 5h14v14H5zM9 9h.01M15 9h.01M12 12h.01M9 15h.01M15 15h.01" },
      { href: "/busca", label: "Busca com filtros", description: "Plataforma, duração, nota e mais", icon: "M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0M14 4v4M8 10v4M16 16v4" },
    ],
  },
  {
    id: "comunidade",
    label: "Comunidade",
    items: [
      { href: "/listas", label: "Listas", description: "Seleções de jogos feitas pela comunidade", icon: "M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01" },
      { href: "/clube", label: "Clube do mês", description: "Joguem o mesmo jogo e votem no próximo", icon: "M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM16 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM2 20a6 6 0 0 1 12 0M10 20a6 6 0 0 1 12 0" },
      { href: "/seguindo", label: "Seguindo", description: "O que as pessoas que você segue andam jogando", icon: "M15 19a6 6 0 0 0-12 0M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM19 8v6M22 11h-6" },
    ],
  },
];

/** Lista simples para o menu do celular. */
export const NAV_LINKS = [
  { href: "/", label: "Início" },
  ...NAV_GROUPS.flatMap((g) => g.items.map(({ href, label }) => ({ href, label }))),
  { href: "/minha-lista", label: "Minha lista" },
];

export const POPULAR_STYLES: Style[] = HOME_STYLE_SLUGS.flatMap((slug) => {
  const style = getStyle(slug);
  return style ? [style] : [];
});

export const isStylesPath = (path: string) => path === "/estilos" || path.startsWith("/estilo/");
