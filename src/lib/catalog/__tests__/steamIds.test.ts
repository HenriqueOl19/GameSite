import { beforeEach, describe, expect, it, vi } from "vitest";

const igdbQuery = vi.fn();
vi.mock("@/lib/igdb/client", () => ({ igdbQuery: (e: string, b: string, o: unknown) => igdbQuery(e, b, o) }));
vi.mock("@/lib/precos/assinaturas", () => ({ getGamePassIds: async () => [] }));

import { getJogosPorSteamIds } from "../catalog";

const raw = (id: number, slug: string) => ({ id, slug, name: slug, cover: null, first_release_date: 1600000000, genres: [], platforms: [{ id: 6 }] });

beforeEach(() => {
  igdbQuery.mockReset();
});

describe("getJogosPorSteamIds", () => {
  it("acha os jogos pelo id da Steam, em lotes de 500, e liga cada appid ao jogo", async () => {
    const appIds = Array.from({ length: 700 }, (_, i) => i + 1);
    igdbQuery.mockImplementation(async (endpoint: string, body: string) => {
      if (endpoint === "external_games") return body.includes('"1"') && !body.includes('"501"') ? [{ game: 100, uid: "1" }, { game: 200, uid: "2" }] : [{ game: 100, uid: "600" }];
      return [raw(100, "hades"), raw(200, "celeste")];
    });
    const map = await getJogosPorSteamIds(appIds);
    const ext = igdbQuery.mock.calls.filter((c) => c[0] === "external_games");
    expect(ext).toHaveLength(2);
    expect(ext[0][1]).toContain("external_game_source = 1");
    expect(map.get(1)?.slug).toBe("hades");
    expect(map.get(2)?.slug).toBe("celeste");
    expect(map.get(600)?.slug).toBe("hades");
    expect(map.has(3)).toBe(false);
  });

  it("sem ids, não consulta nada", async () => {
    expect((await getJogosPorSteamIds([])).size).toBe(0);
    expect(igdbQuery).not.toHaveBeenCalled();
  });
});
