import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getOwnedGames, parseSteamProfile, resolveSteamId, SteamError } from "../biblioteca";

const ID = "76561197960287930";

describe("parseSteamProfile", () => {
  it("aceita link com nome, link com número, só o número e só o nome", () => {
    expect(parseSteamProfile("https://steamcommunity.com/id/fulano/")).toEqual({ vanity: "fulano" });
    expect(parseSteamProfile("steamcommunity.com/profiles/76561197960287930/games")).toEqual({ steamid: ID });
    expect(parseSteamProfile(` ${ID} `)).toEqual({ steamid: ID });
    expect(parseSteamProfile("Fulano_99")).toEqual({ vanity: "Fulano_99" });
  });

  it("recusa links de outros sites e textos inválidos", () => {
    expect(parseSteamProfile("https://evil.com/id/fulano")).toBeNull();
    expect(parseSteamProfile("")).toBeNull();
    expect(parseSteamProfile("nome com espaço")).toBeNull();
    expect(parseSteamProfile("a".repeat(65))).toBeNull();
  });
});

describe("chamadas à Steam", () => {
  const fetchMock = vi.fn();
  beforeEach(() => {
    vi.stubGlobal("fetch", fetchMock);
    vi.stubEnv("STEAM_API_KEY", "chave-teste");
  });
  afterEach(() => {
    fetchMock.mockReset();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it("resolve o nome do perfil no número da conta", async () => {
    fetchMock.mockResolvedValueOnce(Response.json({ response: { success: 1, steamid: ID } }));
    expect(await resolveSteamId({ vanity: "fulano" })).toBe(ID);
    expect(String(fetchMock.mock.calls[0][0])).toContain("ResolveVanityURL");
    expect(await resolveSteamId({ steamid: ID })).toBe(ID);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("nome que não existe vira erro notFound", async () => {
    fetchMock.mockResolvedValueOnce(Response.json({ response: { success: 42, message: "No match" } }));
    await expect(resolveSteamId({ vanity: "ninguem" })).rejects.toMatchObject({ code: "notFound" });
  });

  it("devolve os jogos com minutos e se jogou nas últimas 2 semanas", async () => {
    fetchMock.mockResolvedValueOnce(
      Response.json({ response: { game_count: 2, games: [{ appid: 10, playtime_forever: 600, playtime_2weeks: 30 }, { appid: 20, playtime_forever: 0 }, { appid: "x" }] } }),
    );
    expect(await getOwnedGames(ID)).toEqual([
      { appid: 10, minutes: 600, recent: true },
      { appid: 20, minutes: 0, recent: false },
    ]);
  });

  it("perfil privado (resposta sem jogos) vira erro private", async () => {
    fetchMock.mockResolvedValueOnce(Response.json({ response: {} }));
    await expect(getOwnedGames(ID)).rejects.toMatchObject({ code: "private" });
  });

  it("sem chave, erro unavailable sem chamar a Steam", async () => {
    vi.stubEnv("STEAM_API_KEY", "");
    await expect(getOwnedGames(ID)).rejects.toBeInstanceOf(SteamError);
    await expect(getOwnedGames(ID)).rejects.toMatchObject({ code: "unavailable" });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
