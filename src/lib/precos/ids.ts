import type { StoreIds } from "./types";

type Raw = Record<string, unknown>;
const records = (v: unknown): Raw[] => (Array.isArray(v) ? v.filter((x): x is Raw => typeof x === "object" && x !== null) : []);

function httpsUrl(v: unknown): URL | null {
  if (typeof v !== "string") return null;
  try {
    const u = new URL(v);
    return u.protocol === "https:" ? u : null;
  } catch {
    return null;
  }
}

const SAFE_ID = /^[A-Za-z0-9_-]{1,40}$/;
const safeId = (v: unknown) => (typeof v === "string" && SAFE_ID.test(v) ? v : null);

// external_game_source do IGDB
const SOURCE = { steam: 1, gog: 5, microsoft: 11, playstation: 36 } as const;
// website type do IGDB
const SITE = { appStore: [10, 11], steam: [13], gog: [17], xbox: [22], playstation: [23], nintendo: [24] } as const;

/** Ids de cada loja: o link oficial (websites) primeiro; o jogo externo (external_games) completa. */
export function mapStoreIds(raw: unknown): StoreIds {
  const r = (raw ?? {}) as Raw;
  const sites = records(r.websites).flatMap((w) => {
    const url = httpsUrl(w.url);
    return typeof w.type === "number" && url ? [{ type: w.type, url }] : [];
  });
  const site = (types: readonly number[]) => sites.find((s) => types.includes(s.type))?.url ?? null;
  const externals = (source: number) => records(r.external_games).filter((e) => e.external_game_source === source);
  const external = (source: number) => externals(source)[0];
  // A Microsoft tem várias edições por jogo; a que tem link da loja do Xbox é a do console.
  const xboxExt = externals(SOURCE.microsoft).sort((a, b) => Number(/xbox\.com/.test(String(b.url))) - Number(/xbox\.com/.test(String(a.url))))[0];

  const steamSite = site(SITE.steam)?.pathname.match(/^\/app\/(\d+)/)?.[1];
  const steamExt = external(SOURCE.steam)?.uid;
  const steamRaw = steamSite ?? (typeof steamExt === "string" && /^\d+$/.test(steamExt) ? steamExt : null);

  const xboxSite = site(SITE.xbox)?.pathname.match(/\/([A-Z0-9]{12})\/?$/i)?.[1] ?? null;
  const psSite = site(SITE.playstation)?.pathname.match(/\/concept\/(\d+)/)?.[1] ?? null;
  const appStore = site(SITE.appStore)?.pathname.match(/\/id(\d+)/)?.[1] ?? null;

  const gogExt = external(SOURCE.gog);
  const gogUrl = site(SITE.gog) ?? httpsUrl(gogExt?.url);

  return {
    steam: steamRaw ? Number(steamRaw) : null,
    gog: gogExt && typeof gogExt.uid === "string" && /^\d+$/.test(gogExt.uid) ? gogExt.uid : null,
    gogUrl: gogUrl?.href ?? null,
    xbox: xboxSite ?? safeId(xboxExt?.uid),
    playstation: (() => {
      const uid = external(SOURCE.playstation)?.uid;
      return typeof uid === "string" && /^\d+$/.test(uid) ? uid : psSite;
    })(),
    // O servidor busca esta página: só o domínio da Nintendo (os links do IGDB são editáveis).
    nintendoUrl: (() => {
      const u = site(SITE.nintendo);
      return u && (u.hostname === "nintendo.com" || u.hostname.endsWith(".nintendo.com")) ? u.href : null;
    })(),
    appStore,
  };
}
