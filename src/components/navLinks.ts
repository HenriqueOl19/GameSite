import { getStyle, HOME_STYLE_SLUGS } from "@/lib/catalog/styles";
import type { Style } from "@/lib/catalog/types";

export const NAV_LINKS = [
  { href: "/", label: "Início" },
  { href: "/em-alta", label: "Em alta" },
  { href: "/lancamentos", label: "Lançamentos" },
  { href: "/promocoes", label: "Promoções" },
  { href: "/listas", label: "Listas" },
  { href: "/clube", label: "Clube" },
  { href: "/minha-lista", label: "Minha lista" },
] as const;

export const POPULAR_STYLES: Style[] = HOME_STYLE_SLUGS.flatMap((slug) => {
  const style = getStyle(slug);
  return style ? [style] : [];
});

export const isStylesPath = (path: string) => path === "/estilos" || path.startsWith("/estilo/");
