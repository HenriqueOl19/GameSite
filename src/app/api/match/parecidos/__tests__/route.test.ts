import { beforeEach, describe, expect, it, vi } from "vitest";

const getParecidos = vi.hoisted(() => vi.fn());
vi.mock("@/lib/catalog/catalog", () => ({ getParecidos: (...a: unknown[]) => getParecidos(...a) }));

import { POST } from "../route";

const g = (slug: string, platformFamilies = ["pc"]) => ({ id: slug.length, slug, name: slug.toUpperCase(), coverUrl: null, year: 2020, rating: 80, genres: [], platformFamilies });
const req = (body: unknown) => new Request("http://x/api/match/parecidos", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });

beforeEach(() => {
  getParecidos.mockReset();
  getParecidos.mockResolvedValue([
    { source: "Hades", similar: [g("bastion"), g("hades"), g("ps-only", ["playstation"])] },
    { source: "Celeste", similar: [g("bastion")] },
  ]);
});

describe("/api/match/parecidos", () => {
  it("sugestões com o motivo, sem os já vistos", async () => {
    const body = await (await POST(req({ jogos: ["hades", "celeste"], excluir: ["hades"] }))).json();
    expect(body.suggestions.map((s: { game: { slug: string } }) => s.game.slug)).toEqual(["bastion", "ps-only"]);
    expect(body.suggestions[0].reason).toBe("Parecido com Hades e Celeste");
    expect(getParecidos).toHaveBeenCalledWith(["hades", "celeste"]);
  });

  it("filtra pelos consoles", async () => {
    const body = await (await POST(req({ jogos: ["hades"], excluir: [], plataformas: ["playstation", "atari"] }))).json();
    expect(body.suggestions.map((s: { game: { slug: string } }) => s.game.slug)).toEqual(["ps-only"]);
  });

  it("dados inválidos 400; usa no máximo os 20 últimos curtidos", async () => {
    expect((await POST(req({ jogos: "hades" }))).status).toBe(400);
    expect((await POST(req({ jogos: ["../x"] }))).status).toBe(400);
    const many = Array.from({ length: 30 }, (_, i) => `j${i}`);
    await POST(req({ jogos: many, excluir: [] }));
    expect(getParecidos.mock.calls[0][0]).toEqual(many.slice(-20));
  });

  it("IGDB fora: 503", async () => {
    getParecidos.mockReset();
    getParecidos.mockImplementation(async () => {
      throw new Error("igdb");
    });
    expect((await POST(req({ jogos: ["hades"], excluir: [] }))).status).toBe(503);
  });
});
