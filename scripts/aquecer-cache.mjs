// Depois de cada deploy em produção o cache das páginas começa vazio: a primeira visita a cada jogo
// espera o IGDB (1 a 3 s). Este script visita a home, o Em alta e os jogos em alta, um por vez
// (sem apertar o limite do IGDB), para que as pessoas já recebam as páginas prontas.
// Uso: node scripts/aquecer-cache.mjs https://endereco-do-site [quantos-jogos]

/** Endereços /jogo/<slug> que aparecem no HTML, na ordem, sem repetir. */
export function gameLinks(html, limit) {
  const links = [];
  for (const m of html.matchAll(/href="(\/jogo\/[a-z0-9-]+)"/g)) {
    if (!links.includes(m[1])) links.push(m[1]);
    if (links.length >= limit) break;
  }
  return links;
}

export async function warmUp(base, { fetcher = fetch, limit = 24 } = {}) {
  const failed = [];
  let ok = 0;
  const visit = async (path) => {
    try {
      const res = await fetcher(base + path);
      if (res.ok) ok++;
      else failed.push(path);
      return res.ok ? res : null;
    } catch {
      failed.push(path);
      return null;
    }
  };
  await visit("/");
  const trending = await visit("/em-alta");
  const games = trending ? gameLinks(await trending.text(), limit) : [];
  for (const path of games) await visit(path);
  return { ok, failed };
}

if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith("aquecer-cache.mjs")) {
  const [base, limit] = process.argv.slice(2);
  if (base) {
    const { ok, failed } = await warmUp(base.replace(/\/$/, ""), { limit: Number(limit) || 24 });
    console.log(`Páginas aquecidas: ${ok}. Falharam: ${failed.length ? failed.join(", ") : "nenhuma"}.`);
  }
}
