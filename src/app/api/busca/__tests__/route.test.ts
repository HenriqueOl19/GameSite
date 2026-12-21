import { beforeEach, describe, expect, it, vi } from "vitest";

const buscarJogos = vi.fn();
vi.mock("@/lib/catalog/catalog", () => ({ buscarJogos: (q: string) => buscarJogos(q) }));

import { GET } from "../route";

const req = (q?: string) => new Request(`http://localhost/api/busca${q === undefined ? "" : `?q=${encodeURIComponent(q)}`}`);

describe("GET /api/busca", () => {
  beforeEach(() => {
    buscarJogos.mockReset();
  });

  it("sem termo devolve listas vazias e não consulta o IGDB", async () => {
    const res = await GET(req(""));
    expect(await res.json()).toEqual({ games: [], styles: [] });
    expect(buscarJogos).not.toHaveBeenCalled();
  });

  it("devolve jogos e estilos, com cache de 1 hora", async () => {
    buscarJogos.mockResolvedValue([{ id: 1, slug: "dark-souls", name: "Dark Souls" }]);
    const res = await GET(req("souls"));
    const body = await res.json();
    expect(body.games[0].slug).toBe("dark-souls");
    expect(body.styles).toContainEqual({ slug: "soulslike", name: "Soulslike" });
    expect(res.headers.get("Cache-Control")).toContain("s-maxage=3600");
  });

  it("se o IGDB falhar, ainda devolve os estilos", async () => {
    buscarJogos.mockRejectedValue(new Error("fora do ar"));
    const res = await GET(req("souls"));
    const body = await res.json();
    expect(body.games).toEqual([]);
    expect(body.styles.length).toBeGreaterThan(0);
    expect(res.headers.get("Cache-Control")).toBe("no-store");
  });
});
