import type { StyleSort } from "./catalog";
import { FRIENDS_LABEL, filtersToParams, usesMyConsoles, type SearchFilters } from "./filtros";
import { PLATFORM_LABEL } from "./platforms";

export type FilterChip = { label: string; href: string };

/** Endereço da página do estilo com a ordem, os filtros (sem nome do jogo nem estilo) e a página. */
export function styleHref(basePath: string, sort: StyleSort, f: SearchFilters, page = 1): string {
  const filters = filtersToParams({ ...f, q: "", style: null, sort: "populares" }, { page });
  return `${basePath}?ordem=${sort}${filters ? `&${filters}` : ""}`;
}

function yearLabel(from: number | null, to: number | null): string {
  if (from !== null && to !== null) return from === to ? `Em ${from}` : `De ${from} a ${to}`;
  return from !== null ? `A partir de ${from}` : `Até ${to}`;
}

/** Uma etiqueta por filtro ativo; o link leva à mesma página sem aquele filtro. */
export function activeChips(basePath: string, sort: StyleSort, f: SearchFilters): FilterChip[] {
  const chip = (label: string, without: Partial<SearchFilters>): FilterChip => ({ label, href: styleHref(basePath, sort, { ...f, ...without }) });
  const chips: FilterChip[] = [];
  if (f.platform) chips.push(chip(PLATFORM_LABEL[f.platform], { platform: null }));
  else if (usesMyConsoles(f)) chips.push(chip("Seus consoles", { allPlatforms: true }));
  if (f.from !== null || f.to !== null) chips.push(chip(yearLabel(f.from, f.to), { from: null, to: null }));
  if (f.minRating !== null) chips.push(chip(`Nota ${f.minRating}+`, { minRating: null }));
  if (f.maxAge) chips.push(chip(f.maxAge === "L" ? "Livre" : `Até ${f.maxAge} anos`, { maxAge: null }));
  if (f.friends) chips.push(chip(FRIENDS_LABEL[f.friends], { friends: null }));
  if (f.portuguese) chips.push(chip("Com português", { portuguese: false }));
  if (f.gamePass) chips.push(chip("Game Pass", { gamePass: false }));
  if (f.maxHours) chips.push(chip(`Até ${f.maxHours} h`, { maxHours: null }));
  return chips;
}
