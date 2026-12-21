export type ImageSize = "cover_big" | "screenshot_big" | "1080p";

export function igdbImageUrl(imageId: string, size: ImageSize): string {
  return `https://images.igdb.com/igdb/image/upload/t_${size}/${imageId}.jpg`;
}
