import { ImageResponse } from "next/og";
import { AppIconArt } from "@/lib/appIcon";

const SIZES = ["192", "512"] as const;

export function isAppIconSize(s: string): s is (typeof SIZES)[number] {
  return (SIZES as readonly string[]).includes(s);
}

export const dynamicParams = false;
export function generateStaticParams() {
  return SIZES.map((size) => ({ size }));
}

/** PNGs do manifest (Android pede 192 e 512). */
export async function GET(_req: Request, { params }: { params: Promise<{ size: string }> }) {
  const { size } = await params;
  if (!isAppIconSize(size)) return new Response("Not found", { status: 404 });
  const px = Number(size);
  return new ImageResponse(<AppIconArt size={px} rounded={false} />, { width: px, height: px });
}
