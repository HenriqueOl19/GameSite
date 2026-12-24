import { ImageResponse } from "next/og";
import { DefaultOgCard, OG_SIZE } from "@/lib/ogDefault";

export const alt = "SavePoint — jogos em alta, notas e onde comprar";
export const size = OG_SIZE;
export const contentType = "image/png";

/** Prévia padrão do site ao compartilhar um link. */
export default function OpenGraphImage() {
  return new ImageResponse(<DefaultOgCard />, size);
}
