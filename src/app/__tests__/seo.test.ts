import { beforeEach, describe, expect, it, vi } from "vitest";
import { STYLES } from "@/lib/catalog/styles";

const getEmAlta = vi.fn();
const getAcabaramDeSair = vi.fn();
const getEmBreve = vi.fn();
vi.mock("@/lib/catalog/catalog", () => ({
  getEmAlta: (...a: unknown[]) => getEmAlta(...a),
  getAcabaramDeSair: (...a: unknown[]) => getAcabaramDeSair(...a),
  getEmBreve: (...a: unknown[]) => getEmBreve(...a),
}));

import robots from "../robots";
import sitemap from "../sitemap";
import { SITE_URL } from "@/lib/site";

beforeEach(() => {
  getEmAlta.mockReset().mockResolvedValue([{ slug: "hades" }, { slug: "elden-ring" }]);
  getAcabaramDeSair.mockReset().mockResolvedValue([{ slug: "novo" }, { slug: "hades" }]);
  getEmBreve.mockReset().mockResolvedValue([{ slug: "futuro" }]);
});

describe("robots", () => {
  it("libera o site, bloqueia /api/ e /surpresa e aponta o mapa", () => {
    const r = robots();
    expect(r.rules).toMatchObject({ userAgent: "*", allow: "/", disallow: ["/api/", "/surpresa"] });
    expect(r.sitemap).toBe(`${SITE_URL}/sitemap.xml`);
  });
});

describe("sitemap", () => {
  it("traz páginas fixas, estilos e jogos sem repetir", async () => {
    const urls = (await sitemap()).map((e) => e.url);
    for (const p of ["", "/em-alta", "/lancamentos", "/estilos", "/busca"]) expect(urls).toContain(`${SITE_URL}${p}`);
    expect(urls).toContain(`${SITE_URL}/estilo/${STYLES[0].slug}`);
    expect(urls.filter((u) => u === `${SITE_URL}/jogo/hades`)).toHaveLength(1);
    expect(urls).toContain(`${SITE_URL}/jogo/futuro`);
    expect(urls).toContain(`${SITE_URL}/parecidos/hades`);
    expect(urls).not.toContain(`${SITE_URL}/minha-lista`);
    for (const p of ["/sobre", "/match", "/desafio", "/privacidade"]) expect(urls).toContain(`${SITE_URL}${p}`);
    for (const p of ["pc", "playstation", "xbox", "nintendo", "celular"]) expect(urls).toContain(`${SITE_URL}/plataforma/${p}`);
    for (const p of ["/franquias", "/franquia/the-legend-of-zelda", "/melhores", "/melhores/1990", `/melhores/${new Date().getUTCFullYear()}`]) expect(urls).toContain(`${SITE_URL}${p}`);
    expect(urls).not.toContain(`${SITE_URL}/melhores/1989`);
  });

  it("com o IGDB fora do ar, só as páginas fixas e os estilos", async () => {
    getEmAlta.mockRejectedValue(new Error("fora"));
    getAcabaramDeSair.mockRejectedValue(new Error("fora"));
    getEmBreve.mockRejectedValue(new Error("fora"));
    const urls = (await sitemap()).map((e) => e.url);
    expect(urls).toContain(SITE_URL);
    expect(urls.some((u) => u.includes("/jogo/"))).toBe(false);
  });
});

describe("SITE_URL", () => {
  it("não termina com barra", () => {
    expect(SITE_URL).toMatch(/^https:\/\/[^/]+$/);
  });
});
