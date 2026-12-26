import { PLATFORM_FAMILIES } from "@/lib/catalog/platforms";
import type { PlatformFamily } from "@/lib/catalog/types";

/** As plataformas conhecidas do valor, sem repetir, na ordem do site. */
export function parsePlatforms(v: unknown): PlatformFamily[] {
  if (!Array.isArray(v)) return [];
  return PLATFORM_FAMILIES.filter((f) => v.includes(f));
}
