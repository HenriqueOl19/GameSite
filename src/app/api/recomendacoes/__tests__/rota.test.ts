import { beforeEach, describe, expect, it, vi } from "vitest";

const c = vi.hoisted(() => ({ gosto: vi.fn(), recomendados: vi.fn() }));
vi.mock("@/lib/catalog/catalog", () => ({
  gostoDosJogos: (s: string[]) => c.gosto(s),
  getRecomendados: (id: number, exclude: string[], limit: number) => c.recomendados(id, exclude, limit),
}));

import { POST } from "../route";

const g = (slug: string) => ({ id: slug.length, slug, name: slug, coverUrl: null, year: 2020, rating: 90, genres: [], platformFamilies: [] });
const req = (body: unknown) => new Request("http://x/api/recomendacoes", { method: "POST", body: JSON.stringify(body) });

beforeEach(() => {
  c.gosto.mockReset();
  c.recomendados.mockReset();
});

describe("POST /api/recomendacoes", () => {
  it("estilos intercalados, com o motivo, sem repetir e sem jogos da lista", async () => {
    c.gosto.mockResolvedValue({ genreIds: [12, 5], exclude: [] });
    c.recomendados.mockImplementation(async (id: number) => (id === 12 ? [g("a"), g("ja-tenho"), g("b")] : [g("b"), g("c")]));
    const res = await POST(req({ jogos: ["ja-tenho", "x", "y"] }));
    const body = await res.json();
    expect(body.games.map((x: { slug: string; reason: string }) => [x.slug, x.reason])).toEqual([
      ["a", "Porque você curte RPG"],
      ["b", "Porque você curte Tiro"],
      ["c", "Porque você curte Tiro"],
    ]);
    expect(c.recomendados).toHaveBeenCalledWith(12, ["ja-tenho", "x", "y"], expect.any(Number));
  });

  it("o perfil manda: estilos curtidos entram primeiro e os dispensados saem", async () => {
    c.gosto.mockResolvedValue({ genreIds: [12, 5], exclude: [] });
    c.recomendados.mockImplementation(async (id: number) =>
      id === 10 ? [g("kart")] : id === 12 ? [{ ...g("rpg-de-tiro"), genres: ["RPG", "Tiro"] }, g("rpg")] : [g("fps")],
    );
    const res = await POST(req({ jogos: ["x", "y", "z"], gosta: ["corrida", "nao-existe"], evita: ["tiro"] }));
    const body = await res.json();
    expect(body.games.map((x: { slug: string; reason: string }) => [x.slug, x.reason])).toEqual([
      ["kart", "Porque você curte Corrida"],
      ["rpg", "Porque você curte RPG"],
    ]);
    expect(c.recomendados).not.toHaveBeenCalledWith(5, expect.anything(), expect.anything());
  });

  it("sem gosto ou dados inválidos", async () => {
    c.gosto.mockResolvedValue({ genreIds: [], exclude: [] });
    expect(await (await POST(req({ jogos: ["a", "b", "c"] }))).json()).toEqual({ games: [] });
    expect((await POST(req({ jogos: "x" }))).status).toBe(400);
    expect((await POST(req({ jogos: ["Bad Slug"] }))).status).toBe(400);
  });

  it("falha do catálogo: 503", async () => {
    c.gosto.mockRejectedValue(new Error("x"));
    expect((await POST(req({ jogos: ["a", "b", "c"] }))).status).toBe(503);
  });
});
