import { beforeEach, describe, expect, it, vi } from "vitest";

const igdbQuery = vi.hoisted(() => vi.fn());
vi.mock("@/lib/igdb/client", () => ({ igdbQuery: (...a: unknown[]) => igdbQuery(...a) }));
vi.mock("@/lib/precos/assinaturas", () => ({ getGamePassIds: async () => new Set() }));

import { getLancadosEntre, getLancamentosDosEstilos } from "../catalog";

beforeEach(() => {
  igdbQuery.mockReset();
});

describe("getLancadosEntre", () => {
  it("só devolve jogos com dia exato, em lotes", async () => {
    igdbQuery.mockImplementation(async (_e: string, body: string) =>
      body.includes('"a"')
        ? [
            { id: 1, slug: "a", name: "A", cover: { image_id: "c1" }, first_release_date: 100, release_dates: [{ date: 100, date_format: 0 }] },
            { id: 2, slug: "b", name: "B", first_release_date: 200, release_dates: [{ date: 200, date_format: 1 }] },
          ]
        : [],
    );
    const slugs = ["a", "b", ...Array.from({ length: 250 }, (_, i) => `x${i}`)];
    const games = await getLancadosEntre(slugs, 50, 300);
    expect(games).toEqual([{ slug: "a", name: "A", coverUrl: expect.stringContaining("c1"), timestamp: 100 }]);
    expect(igdbQuery).toHaveBeenCalledTimes(2);
    const body = igdbQuery.mock.calls[0][1] as string;
    expect(body).toContain("first_release_date >= 50 & first_release_date <= 300");
    expect(body).toContain('slug = ("a","b"');
  });

  it("sem slugs não consulta", async () => {
    expect(await getLancadosEntre([], 0, 1)).toEqual([]);
    expect(igdbQuery).not.toHaveBeenCalled();
  });
});

describe("getLancamentosDosEstilos", () => {
  it("lançamentos do período nos gêneros pedidos, bem avaliados ou esperados, os mais esperados primeiro", async () => {
    igdbQuery.mockResolvedValue([{ id: 1, slug: "a", name: "A", genres: [{ id: 12, name: "Role-playing (RPG)" }], platforms: [{ id: 130, platform_family: 5 }] }]);
    const games = await getLancamentosDosEstilos([12, 10], 50, 300);
    expect(games.map((g) => [g.slug, g.genres])).toEqual([["a", ["RPG"]]]);
    const body = igdbQuery.mock.calls[0][1] as string;
    expect(body).toContain("first_release_date >= 50 & first_release_date <= 300");
    expect(body).toContain("genres = (12,10)");
    expect(body).toContain("(aggregated_rating >= 75 | hypes >= 20)");
    expect(body).toContain("sort hypes desc");
  });

  it("sem gêneros não consulta", async () => {
    expect(await getLancamentosDosEstilos([], 0, 1)).toEqual([]);
    expect(igdbQuery).not.toHaveBeenCalled();
  });
});
