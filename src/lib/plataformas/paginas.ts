import { PLATFORM_FAMILIES, parsePlatform, platformSlug } from "@/lib/catalog/platforms";
import type { PlatformFamily } from "@/lib/catalog/types";

export type PlatformPage = {
  family: PlatformFamily;
  slug: string;
  /** "Jogos de {name}". */
  name: string;
  /** Com a preposição: "Em alta {where}". */
  where: string;
  intro: string;
};

const PAGES: Record<PlatformFamily, Omit<PlatformPage, "family" | "slug">> = {
  pc: { name: "PC", where: "no PC", intro: "Os jogos de computador (Windows, Mac e Linux) que estão em alta, os mais bem avaliados de todos os tempos e o que acabou de sair ou chega em breve." },
  playstation: { name: "PlayStation", where: "no PlayStation", intro: "Do PS5 aos clássicos: os jogos de PlayStation em alta, os mais bem avaliados de todos os tempos e os lançamentos." },
  xbox: { name: "Xbox", where: "no Xbox", intro: "Os jogos de Xbox em alta, os mais bem avaliados de todos os tempos e o que acabou de sair ou chega em breve." },
  nintendo: { name: "Nintendo", where: "nos consoles Nintendo", intro: "Do Switch aos clássicos: os jogos da Nintendo em alta, os mais bem avaliados de todos os tempos e os lançamentos." },
  mobile: { name: "celular", where: "no celular", intro: "Os jogos de Android e iPhone em alta, os mais bem avaliados de todos os tempos e o que acabou de sair ou chega em breve." },
};

const toPage = (family: PlatformFamily): PlatformPage => ({ family, slug: platformSlug(family), ...PAGES[family] });

export const PLATFORM_PAGES: PlatformPage[] = PLATFORM_FAMILIES.map(toPage);

/** A página da plataforma pelo endereço (/plataforma/nintendo); desconhecida, null. */
export function getPlatformPage(slug: string): PlatformPage | null {
  const family = parsePlatform(slug);
  return family ? toPage(family) : null;
}
