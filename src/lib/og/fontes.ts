// Peças comuns das imagens para compartilhar (cartão de jogador, tier list).
import { PIXELS } from "@/components/Cris";

/** O Cris em SVG (data URI): o gerador de imagem não aceita SVG inline com muitos elementos de forma confiável. */
export function crisUri(): string {
  const rects = PIXELS.map(([x, y, w, h, fill]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"/>`).join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 12 14" shape-rendering="crispEdges">${rects}</svg>`;
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
}

/** Baixa uma fonte do Google Fonts em TTF. Se não vier a tempo, o cartão sai na fonte padrão. */
async function googleFont(family: string, weight: number, text?: string): Promise<ArrayBuffer | null> {
  try {
    const query = `family=${family.replace(/ /g, "+")}:wght@${weight}${text ? `&text=${encodeURIComponent(text)}` : ""}`;
    const css = await (await fetch(`https://fonts.googleapis.com/css2?${query}`, { signal: AbortSignal.timeout(2500) })).text();
    const url = css.match(/src: url\((.+?)\) format\('(?:opentype|truetype)'\)/)?.[1];
    if (!url) return null;
    const res = await fetch(url, { signal: AbortSignal.timeout(2500) });
    return res.ok ? await res.arrayBuffer() : null;
  } catch {
    return null;
  }
}

type Font = { name: string; data: ArrayBuffer; weight: 400 | 600 | 700; style: "normal" };

/** As fontes do site: Pixelify só nos títulos (só as letras de `pixelText`) e Atkinson no resto. */
export async function loadFonts(pixelText: string): Promise<{ fonts: Font[]; pixel: string | undefined; body: string | undefined }> {
  const [pixel, regular, bold] = await Promise.all([
    googleFont("Pixelify Sans", 600, pixelText),
    googleFont("Atkinson Hyperlegible", 400),
    googleFont("Atkinson Hyperlegible", 700),
  ]);
  const fonts: Font[] = [];
  if (regular) fonts.push({ name: "Atkinson", data: regular, weight: 400, style: "normal" });
  if (bold) fonts.push({ name: "Atkinson", data: bold, weight: 700, style: "normal" });
  // A pixel só entra junto com a do texto; sozinha, ela viraria a fonte de tudo.
  const body = regular ? "Atkinson" : undefined;
  if (pixel && body) fonts.push({ name: "Pixelify", data: pixel, weight: 600, style: "normal" });
  return { fonts, pixel: pixel && body ? "Pixelify" : undefined, body };
}
