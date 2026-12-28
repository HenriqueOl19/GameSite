export type ImageSize = "cover_big" | "cover_big_2x" | "screenshot_med" | "screenshot_big" | "1080p";

export function igdbImageUrl(imageId: string, size: ImageSize): string {
  return `https://images.igdb.com/igdb/image/upload/t_${size}/${imageId}.jpg`;
}

/** Troca o tamanho de uma URL da CDN do IGDB (ex.: miniatura de uma imagem 1080p). Outras URLs ficam iguais. */
export function resizeIgdbUrl(url: string, size: ImageSize): string {
  return url.replace(/(images\.igdb\.com\/igdb\/image\/upload\/)t_[a-z0-9_]+\//, `$1t_${size}/`);
}

/** Como resizeIgdbUrl, mas pedindo a versão WebP (bem mais leve) que o IGDB também serve. */
export function igdbWebp(url: string, size: ImageSize): string {
  const resized = resizeIgdbUrl(url, size);
  return resized === url && !/images\.igdb\.com\//.test(url) ? url : resized.replace(/\.(?:jpe?g|png)$/, ".webp");
}
