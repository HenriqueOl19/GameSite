import type { PlatformAvailability, PlatformFamily } from "./types";

/** As 5 famílias mostradas na faixa da página do jogo, nesta ordem. */
export const PLATFORM_FAMILIES: PlatformFamily[] = ["pc", "playstation", "xbox", "nintendo", "mobile"];

export const PLATFORM_LABEL: Record<PlatformFamily, string> = {
  pc: "PC",
  playstation: "PlayStation",
  xbox: "Xbox",
  nintendo: "Nintendo",
  mobile: "Celular",
};

// PC e celular não têm `platform_family` no IGDB: são reconhecidos pelo id da plataforma.
const BY_PLATFORM_ID: Record<number, { family: PlatformFamily; version: string }> = {
  6: { family: "pc", version: "Windows" },
  14: { family: "pc", version: "Mac" },
  3: { family: "pc", version: "Linux" },
  34: { family: "mobile", version: "Android" },
  39: { family: "mobile", version: "iOS" },
};

const BY_FAMILY_ID: Record<number, PlatformFamily> = { 1: "playstation", 2: "xbox", 5: "nintendo" };

type RawPlatform = { id?: unknown; name?: unknown; abbreviation?: unknown; platform_family?: unknown };

const text = (v: unknown): string | null => (typeof v === "string" && v.length > 0 ? v : null);
const int = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? v : null);

function rawPlatforms(raw: unknown): RawPlatform[] {
  const list = (raw as { platforms?: unknown } | null | undefined)?.platforms;
  return Array.isArray(list) ? (list.filter((p) => p && typeof p === "object") as RawPlatform[]) : [];
}

/** Separa as plataformas do jogo nas 5 famílias (com as versões) e no resto ("Também em"). */
export function mapPlatforms(raw: unknown): { platforms: PlatformAvailability[]; otherPlatforms: string[] } {
  const versions = new Map<PlatformFamily, string[]>(PLATFORM_FAMILIES.map((f) => [f, []]));
  const otherPlatforms: string[] = [];
  const add = (list: string[], value: string | null) => {
    if (value && !list.includes(value)) list.push(value);
  };

  for (const p of rawPlatforms(raw)) {
    const id = int(p.id);
    const known = id !== null ? BY_PLATFORM_ID[id] : undefined;
    if (known) {
      add(versions.get(known.family)!, known.version);
      continue;
    }
    const familyId = int(p.platform_family);
    const family = familyId !== null ? BY_FAMILY_ID[familyId] : undefined;
    if (family) add(versions.get(family)!, text(p.abbreviation) ?? text(p.name));
    else add(otherPlatforms, text(p.name));
  }

  return {
    platforms: PLATFORM_FAMILIES.map((family) => {
      const list = versions.get(family)!;
      return { family, available: list.length > 0, versions: list };
    }),
    otherPlatforms,
  };
}

/** Só as famílias em que o jogo existe, na ordem fixa (para os ícones dos cards). */
export function platformFamiliesOf(raw: unknown): PlatformFamily[] {
  return mapPlatforms(raw)
    .platforms.filter((p) => p.available)
    .map((p) => p.family);
}
