import type { MetadataRoute } from "next";
import { bestYears } from "@/lib/catalog/anos";
import { getAcabaramDeSair, getEmAlta, getEmBreve } from "@/lib/catalog/catalog";
import { FRANQUIAS } from "@/lib/catalog/franquias";
import { STYLES } from "@/lib/catalog/styles";
import type { Db } from "@/lib/conta/dados";
import { getPool } from "@/lib/conta/db";
import { PLATFORM_PAGES } from "@/lib/plataformas/paginas";
import { sitemapLists } from "@/lib/listas/dados";
import { listPath } from "@/lib/listas/slug";
import { SITE_URL } from "@/lib/site";

export const revalidate = 21600;

const FIXED: { path: string; changeFrequency: "daily" | "weekly"; priority: number }[] = [
  { path: "", changeFrequency: "daily", priority: 1 },
  { path: "/em-alta", changeFrequency: "daily", priority: 0.9 },
  { path: "/lancamentos", changeFrequency: "daily", priority: 0.9 },
  { path: "/lancamentos/calendario", changeFrequency: "daily", priority: 0.7 },
  { path: "/promocoes", changeFrequency: "daily", priority: 0.8 },
  { path: "/estilos", changeFrequency: "weekly", priority: 0.6 },
  { path: "/franquias", changeFrequency: "weekly", priority: 0.6 },
  { path: "/melhores", changeFrequency: "weekly", priority: 0.6 },
  { path: "/busca", changeFrequency: "weekly", priority: 0.5 },
  { path: "/listas", changeFrequency: "daily", priority: 0.7 },
  { path: "/clube", changeFrequency: "daily", priority: 0.7 },
  { path: "/match", changeFrequency: "weekly", priority: 0.6 },
  { path: "/desafio", changeFrequency: "daily", priority: 0.6 },
  { path: "/sobre", changeFrequency: "weekly", priority: 0.4 },
  { path: "/privacidade", changeFrequency: "weekly", priority: 0.3 },
];

/** Páginas fixas, estilos e os jogos das listas principais. Se o IGDB falhar, sai sem os jogos. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const lists = await Promise.allSettled([getEmAlta(100, now), getAcabaramDeSair(60, now), getEmBreve(60, now)]);
  const slugs = new Set<string>();
  for (const r of lists) if (r.status === "fulfilled") for (const g of r.value) if (g.slug) slugs.add(g.slug);
  const pool = getPool();
  const community = pool ? await sitemapLists(pool as unknown as Db).catch(() => []) : [];

  return [
    ...FIXED.map(({ path, changeFrequency, priority }) => ({ url: `${SITE_URL}${path}`, lastModified: now, changeFrequency, priority })),
    ...PLATFORM_PAGES.map((p) => ({ url: `${SITE_URL}/plataforma/${p.slug}`, changeFrequency: "daily" as const, priority: 0.8 })),
    ...FRANQUIAS.map((f) => ({ url: `${SITE_URL}/franquia/${f.slug}`, changeFrequency: "weekly" as const, priority: 0.6 })),
    // De 1990 em diante: antes disso há poucos jogos com avaliações suficientes.
    ...bestYears(now).filter((y) => y >= 1990).map((y) => ({ url: `${SITE_URL}/melhores/${y}`, changeFrequency: "weekly" as const, priority: 0.6 })),
    ...STYLES.map((s) => ({ url: `${SITE_URL}/estilo/${s.slug}`, changeFrequency: "weekly" as const, priority: 0.6 })),
    ...[...slugs].map((slug) => ({ url: `${SITE_URL}/jogo/${slug}`, changeFrequency: "weekly" as const, priority: 0.7 })),
    ...[...slugs].map((slug) => ({ url: `${SITE_URL}/parecidos/${slug}`, changeFrequency: "weekly" as const, priority: 0.6 })),
    ...community.map((l) => ({ url: `${SITE_URL}${listPath(l.id, l.title)}`, lastModified: new Date(l.updatedAt), changeFrequency: "weekly" as const, priority: 0.6 })),
  ];
}
