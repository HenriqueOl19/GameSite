import { ImageResponse } from "next/og";
import { AppIconArt } from "@/lib/appIcon";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

/** O iOS arredonda os cantos sozinho: fundo cheio. */
export default function AppleIcon() {
  return new ImageResponse(<AppIconArt size={180} rounded={false} />, size);
}
