import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

function tokenResponse(token: string, expiresIn = 5000) {
  return new Response(JSON.stringify({ access_token: token, expires_in: expiresIn, token_type: "bearer" }), {
    status: 200,
  });
}

describe("getAccessToken", () => {
  beforeEach(() => {
    vi.resetModules();
    process.env.IGDB_CLIENT_ID = "cid";
    process.env.IGDB_CLIENT_SECRET = "secret";
  });
  afterEach(() => vi.unstubAllGlobals());

  it("pede o token à Twitch com client_credentials", async () => {
    const fetchMock = vi.fn().mockResolvedValue(tokenResponse("tok1"));
    vi.stubGlobal("fetch", fetchMock);
    const { getAccessToken } = await import("../token");

    await expect(getAccessToken()).resolves.toBe("tok1");
    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toContain("https://id.twitch.tv/oauth2/token");
    expect(String(url)).not.toContain("secret");
    expect(String(init.body)).toContain("client_id=cid");
    expect(String(init.body)).toContain("client_secret=secret");
    expect(String(init.body)).toContain("grant_type=client_credentials");
    expect(init.method).toBe("POST");
  });

  it("chamadas simultâneas compartilham um único pedido de token", async () => {
    const fetchMock = vi.fn().mockResolvedValue(tokenResponse("tok1"));
    vi.stubGlobal("fetch", fetchMock);
    const { getAccessToken } = await import("../token");

    const tokens = await Promise.all([getAccessToken(), getAccessToken(), getAccessToken()]);
    expect(tokens).toEqual(["tok1", "tok1", "tok1"]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("não guarda o token no cache de fetch do Next", async () => {
    const fetchMock = vi.fn().mockResolvedValue(tokenResponse("tok1"));
    vi.stubGlobal("fetch", fetchMock);
    const { getAccessToken } = await import("../token");

    await getAccessToken();
    expect(fetchMock.mock.calls[0][1].cache).toBe("no-store");
  });

  it("reaproveita o token enquanto ele é válido", async () => {
    const fetchMock = vi.fn().mockResolvedValue(tokenResponse("tok1"));
    vi.stubGlobal("fetch", fetchMock);
    const { getAccessToken } = await import("../token");

    await getAccessToken();
    await getAccessToken();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("forceRefresh busca um token novo", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(tokenResponse("tok1"))
      .mockResolvedValueOnce(tokenResponse("tok2"));
    vi.stubGlobal("fetch", fetchMock);
    const { getAccessToken } = await import("../token");

    await getAccessToken();
    await expect(getAccessToken({ forceRefresh: true })).resolves.toBe("tok2");
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("falha com mensagem clara sem credenciais", async () => {
    delete process.env.IGDB_CLIENT_ID;
    vi.stubGlobal("fetch", vi.fn());
    const { getAccessToken } = await import("../token");
    await expect(getAccessToken()).rejects.toThrow("IGDB_CLIENT_ID/IGDB_CLIENT_SECRET ausentes");
  });
});
