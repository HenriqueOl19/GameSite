import { PLATFORM_LABEL } from "@/lib/catalog/platforms";
import { getStyle } from "@/lib/catalog/styles";
import type { PlatformFamily } from "@/lib/catalog/types";
import type { Gosto } from "./gosto";

export type FitReason = { tone: "bom" | "ruim"; text: string };
export type Fit = { verdict: "combina" | "talvez-nao" | null; reasons: FitReason[] };
export type FitGame = { slug: string; styleSlugs: string[]; platformFamilies: PlatformFamily[]; similarSlugs: string[] };

const join = (names: string[]) => (names.length <= 1 ? names.join("") : `${names.slice(0, -1).join(", ")} e ${names.at(-1)}`);
const styleNames = (slugs: string[]) => slugs.map((s) => getStyle(s)?.name).filter((n): n is string => !!n);

/** O jogo combina com o perfil (consoles, estilos curtidos/dispensados, jogos amados)? Com os motivos. */
export function gameFit(game: FitGame, gosto: Gosto, platforms: PlatformFamily[]): Fit {
  const reasons: FitReason[] = [];
  let taste = false;

  if (platforms.length > 0) {
    const mine = platforms.filter((f) => game.platformFamilies.includes(f));
    if (mine.length > 0) reasons.push({ tone: "bom", text: `Sai no seu ${join(mine.slice(0, 2).map((f) => PLATFORM_LABEL[f]))}` });
    else reasons.push({ tone: "ruim", text: "Não sai nos seus consoles" });
  }
  if (gosto.amados.some((a) => a.slug === game.slug)) {
    reasons.push({ tone: "bom", text: "Você marcou como um dos jogos que amou" });
    taste = true;
  }
  if (gosto.naoCurti.includes(game.slug)) reasons.push({ tone: "ruim", text: "Você marcou como “não curti”" });

  const liked = styleNames(gosto.gosta.filter((s) => game.styleSlugs.includes(s)));
  if (liked.length > 0) {
    reasons.push({ tone: "bom", text: `${liked.length === 1 ? "Estilo" : "Estilos"} que você curte: ${join(liked)}` });
    taste = true;
  }
  const avoided = styleNames(gosto.evita.filter((s) => game.styleSlugs.includes(s)));
  if (avoided.length > 0) reasons.push({ tone: "ruim", text: `${avoided.length === 1 ? "Estilo" : "Estilos"} que você dispensa: ${join(avoided)}` });

  const loved = gosto.amados.filter((a) => game.similarSlugs.includes(a.slug));
  if (loved.length > 0) {
    reasons.push({ tone: "bom", text: `Parecido com ${join(loved.slice(0, 2).map((a) => a.name))}, que você amou` });
    taste = true;
  }

  const verdict = reasons.some((r) => r.tone === "ruim") ? "talvez-nao" : taste ? "combina" : null;
  return { verdict, reasons };
}
