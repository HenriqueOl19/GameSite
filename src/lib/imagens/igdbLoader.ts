"use client";

/**
 * Loader do next/image para as imagens do IGDB, sem passar pelo otimizador da Vercel (que tem cota):
 * o próprio IGDB serve cada imagem em vários tamanhos e em WebP. Escolhe o menor tamanho que cobre
 * a largura pedida. Endereços de fora do IGDB voltam como estão.
 */
const IGDB = /^(https:\/\/images\.igdb\.com\/igdb\/image\/upload\/)t_([a-z0-9_]+)\/([A-Za-z0-9_-]+)\.(?:jpg|jpeg|png|webp)$/;

// Larguras de cada tamanho do IGDB (capas em pé; arte e capturas deitadas).
const COVER: [number, string][] = [
  [90, "cover_small"],
  [400, "cover_big"], // 264 px de verdade: cobre até 400 com pouca ampliação
  [528, "cover_big_2x"],
];
const WIDE: [number, string][] = [
  [569, "screenshot_med"],
  [889, "screenshot_big"],
  [1280, "720p"],
  [1920, "1080p"],
];
const WIDE_TOKENS = new Set(WIDE.map(([, t]) => t).concat(["screenshot_huge"]));

const pick = (sizes: [number, string][], width: number) => (sizes.find(([w]) => w >= width) ?? sizes[sizes.length - 1])[1];

export default function igdbLoader({ src, width }: { src: string; width: number; quality?: number }): string {
  const m = IGDB.exec(src);
  if (!m) return src;
  const [, base, token, id] = m;
  const size = token.startsWith("cover") ? pick(COVER, width) : WIDE_TOKENS.has(token) ? pick(WIDE, width) : token;
  return `${base}t_${size}/${id}.webp`;
}
