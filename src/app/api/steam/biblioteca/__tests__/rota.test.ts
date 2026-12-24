import { beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({ resolveSteamId: vi.fn(), getOwnedGames: vi.fn(), getJogosPorSteamIds: vi.fn() }));
vi.mock("@/lib/steam/biblioteca", async (orig) => ({ ...(await orig<typeof import("@/lib/steam/biblioteca")>()), resolveSteamId: m.resolveSteamId, getOwnedGames: m.getOwnedGames }));
vi.mock("@/lib/catalog/catalog", () => ({ getJogosPorSteamIds: m.getJogosPorSteamIds }));

import { SteamError } from "@/lib/steam/biblioteca";
import { POST } from "../route";

const req = (body: unknown) => new Request("http://x/api/steam/biblioteca", { method: "POST", body: JSON.stringify(body), headers: { "content-type": "application/json" } });
const g = (id: number, slug: string) => ({ id, slug, name: slug, coverUrl: null, year: 2020, rating: 80, genres: [], platformFamilies: ["pc"] });

beforeEach(() => {
  for (const f of Object.values(m)) f.mockReset();
  m.resolveSteamId.mockResolvedValue("76561197960287930");
});

describe("POST /api/steam/biblioteca", () => {
  it("devolve os jogos achados (recentes primeiro, depois mais horas) e conta os não encontrados", async () => {
    m.getOwnedGames.mockResolvedValue([
      { appid: 1, minutes: 50, recent: false },
      { appid: 2, minutes: 900, recent: false },
      { appid: 3, minutes: 10, recent: true },
      { appid: 4, minutes: 0, recent: false },
      { appid: 5, minutes: 30, recent: false },
    ]);
    m.getJogosPorSteamIds.mockResolvedValue(new Map([[1, g(1, "a")], [2, g(2, "b")], [3, g(3, "c")], [5, g(2, "b")]]));
    const res = await POST(req({ perfil: "https://steamcommunity.com/id/fulano" }));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.games.map((x: { game: { slug: string } }) => x.game.slug)).toEqual(["c", "b", "a"]);
    expect(body.games[1]).toMatchObject({ minutes: 900, recent: false });
    expect(body.total).toBe(5);
    expect(body.notFound).toBe(1);
  });

  it("link inválido: 400 sem chamar a Steam", async () => {
    const res = await POST(req({ perfil: "https://evil.com/x" }));
    expect(res.status).toBe(400);
    expect(m.resolveSteamId).not.toHaveBeenCalled();
  });

  it("perfil privado: 403 com motivo", async () => {
    m.getOwnedGames.mockRejectedValue(new SteamError("private"));
    const res = await POST(req({ perfil: "fulano" }));
    expect(res.status).toBe(403);
    expect((await res.json()).error).toBe("privado");
  });

  it("perfil inexistente: 404; Steam fora ou sem chave: 503", async () => {
    m.resolveSteamId.mockRejectedValueOnce(new SteamError("notFound"));
    expect((await POST(req({ perfil: "ninguem" }))).status).toBe(404);
    m.getOwnedGames.mockRejectedValueOnce(new SteamError("unavailable"));
    expect((await POST(req({ perfil: "fulano" }))).status).toBe(503);
    m.getOwnedGames.mockRejectedValueOnce(new Error("igdb"));
    expect((await POST(req({ perfil: "fulano" }))).status).toBe(503);
  });
});
