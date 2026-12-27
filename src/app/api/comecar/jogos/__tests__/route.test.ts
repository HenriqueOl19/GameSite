import { beforeEach, describe, expect, it, vi } from "vitest";

const explorarJogos = vi.fn();
vi.mock("@/lib/catalog/catalog", () => ({ explorarJogos: (f: unknown) => explorarJogos(f) }));

import { GET } from "../route";

const game = (id: number) => ({ id, slug: `j${id}`, name: `Jogo ${id}`, coverUrl: `c${id}.jpg`, year: 2020, rating: 90, genres: ["RPG"], platformFamilies: [] });
const get = (qs: string) => GET(new Request(`http://x/api/comecar/jogos${qs}`));

beforeEach(() => {
  explorarJogos.mockReset().mockResolvedValue({ games: [game(1), game(2)], hasMore: true });
});

describe("jogos famosos para a configuração do jogador", () => {
  it("busca os mais avaliados nos consoles pedidos e devolve só o necessário", async () => {
    const res = await get("?plataformas=nintendo.playstation");
    expect(explorarJogos).toHaveBeenCalledWith(expect.objectContaining({ mine: ["playstation", "nintendo"], sort: "populares", page: 1 }));
    expect(await res.json()).toEqual({ games: [
      { id: 1, slug: "j1", name: "Jogo 1", coverUrl: "c1.jpg" },
      { id: 2, slug: "j2", name: "Jogo 2", coverUrl: "c2.jpg" },
    ] });
    expect(res.headers.get("Cache-Control")).toContain("s-maxage");
  });

  it("sem consoles (ou com lixo), usa todas as plataformas", async () => {
    await get("?plataformas=lixo");
    expect(explorarJogos).toHaveBeenCalledWith(expect.objectContaining({ mine: [] }));
  });

  it("falha do IGDB vira 503 sem cache", async () => {
    explorarJogos.mockRejectedValue(new Error("x"));
    const res = await get("");
    expect(res.status).toBe(503);
    expect(res.headers.get("Cache-Control")).toBe("no-store");
  });
});
