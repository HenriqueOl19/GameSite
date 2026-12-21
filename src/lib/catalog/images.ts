export type ImageSize = "cover_big" | "cover_big_2x" | "screenshot_med" | "screenshot_big" | "1080p";

export function igdbImageUrl(imageId: string, size: ImageSize): string {
  return `https://images.igdb.com/igdb/image/upload/t_${size}/${imageId}.jpg`;
}

/** Troca o tamanho de uma URL da CDN do IGDB (ex.: miniatura de uma imagem 1080p). Outras URLs ficam iguais. */
export function resizeIgdbUrl(url: string, size: ImageSize): string {
  return url.replace(/(images\.igdb\.com\/igdb\/image\/upload\/)t_[a-z0-9_]+\//, `$1t_${size}/`);
}
