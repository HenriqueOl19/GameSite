import { GAME_SLUG } from "@/lib/catalog/slug";
/** Situações da Minha lista e a letra de cada uma no link compartilhado. */
export type SharedStatus = "quero" | "jogando" | "pausado" | "desejo" | "zerei";
export type SharedItem = { slug: string; status: SharedStatus };

export const MAX_SHARED = 100;
const CODE: Record<SharedStatus, string> = { quero: "q", jogando: "j", pausado: "p", desejo: "d", zerei: "z" };
const FROM_CODE: Record<string, SharedStatus> = { q: "quero", j: "jogando", p: "pausado", d: "desejo", z: "zerei" };
const SLUG = GAME_SLUG;

const toBase64Url = (text: string) => btoa(text).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
function fromBase64Url(value: string): string | null {
  if (!/^[A-Za-z0-9_-]+$/.test(value)) return null;
  try {
    return atob(value.replace(/-/g, "+").replace(/_/g, "/"));
  } catch {
    return null;
  }
}

/** "slug:q,slug:z" em base64url (os slugs do IGDB são ASCII). */
export function encodeListLink(items: SharedItem[]): string {
  return toBase64Url(items.slice(0, MAX_SHARED).map((i) => `${i.slug}:${CODE[i.status]}`).join(","));
}

/** Itens válidos do link (sem repetidos, até 100); link inválido ou vazio dá `null`. */
export function decodeListLink(value: string): SharedItem[] | null {
  const text = fromBase64Url(value);
  if (text === null) return null;
  const out: SharedItem[] = [];
  const seen = new Set<string>();
  for (const part of text.split(",")) {
    const [slug, code] = part.split(":");
    const status = Object.hasOwn(FROM_CODE, code) ? FROM_CODE[code] : undefined;
    if (!slug || !status || !SLUG.test(slug) || slug.length > 120 || seen.has(slug)) continue;
    seen.add(slug);
    out.push({ slug, status });
    if (out.length === MAX_SHARED) break;
  }
  return out.length ? out : null;
}
