import { describe, expect, it } from "vitest";
// O script roda no GitHub Actions depois de cada deploy (scripts/aquecer-cache.mjs).
import { gameLinks, warmUp } from "../../../../scripts/aquecer-cache.mjs";

describe("aquecer o cache depois do deploy", () => {
  it("tira os jogos da página Em alta, na ordem e sem repetir", () => {
    const html = `<a href="/jogo/elden-ring">E</a><a href="/jogo/hades--1">H</a><a href="/jogo/elden-ring">E</a><a href="/jogo/x/critica">c</a><a href="/estilo/rpg">r</a>`;
    expect(gameLinks(html, 10)).toEqual(["/jogo/elden-ring", "/jogo/hades--1"]);
    expect(gameLinks(html, 1)).toEqual(["/jogo/elden-ring"]);
  });

  it("visita uma página por vez e conta as que deram certo, sem parar nas que falham", async () => {
    const seen: string[] = [];
    const fetcher = async (url: string) => {
      seen.push(url);
      if (url.endsWith("/em-alta")) return { ok: true, text: async () => `<a href="/jogo/a">a</a><a href="/jogo/b">b</a>` };
      return { ok: !url.endsWith("/jogo/b"), text: async () => "" };
    };
    const result = await warmUp("https://site.test", { fetcher: fetcher as unknown as typeof fetch, limit: 5 });
    expect(seen).toEqual(["https://site.test/", "https://site.test/em-alta", "https://site.test/jogo/a", "https://site.test/jogo/b"]);
    expect(result).toEqual({ ok: 3, failed: ["/jogo/b"] });
  });
});
