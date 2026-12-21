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
    expect(String(url)).toContain("grant_type=client_credentials");
    expect(String(url)).toContain("client_id=cid");
    expect(String(url)).toContain("client_secret=secret");
    expect(init.method).toBe("POST");
  });

  it("guarda o token no cache compartilhado do Next por 1 dia", async () => {
    const fetchMock = vi.fn().mockResolvedValue(tokenResponse("tok1"));
    vi.stubGlobal("fetch", fetchMock);
    const { getAccessToken } = await import("../token");

    await getAccessToken();
    const init = fetchMock.mock.calls[0][1];
    expect(init.cache).toBe("force-cache");
    expect(init.next).toEqual({ revalidate: 86400 });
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
    expect(fetchMock.mock.calls[1][1].cache).toBe("no-store");
  });

  it("falha com mensagem clara sem credenciais", async () => {
    delete process.env.IGDB_CLIENT_ID;
    vi.stubGlobal("fetch", vi.fn());
    const { getAccessToken } = await import("../token");
    await expect(getAccessToken()).rejects.toThrow("IGDB_CLIENT_ID/IGDB_CLIENT_SECRET ausentes");
  });
});
