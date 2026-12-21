import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const getAccessToken = vi.fn();
vi.mock("../token", () => ({ getAccessToken: (o?: unknown) => getAccessToken(o) }));

// Simula o unstable_cache do Next: guarda o resultado por (keyParts + argumentos) e não guarda erros.
const cacheStore = new Map<string, unknown>();
const cacheCalls: { keyParts: string[]; options: unknown }[] = [];
vi.mock("next/cache", () => ({
  unstable_cache:
    (fn: (...a: unknown[]) => Promise<unknown>, keyParts: string[], options: unknown) =>
    async (...args: unknown[]) => {
      cacheCalls.push({ keyParts, options });
      const key = JSON.stringify([keyParts, args]);
      if (cacheStore.has(key)) return cacheStore.get(key);
      const value = await fn(...args);
      cacheStore.set(key, value);
      return value;
    },
}));

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), { status });
}

describe("igdbQuery", () => {
  beforeEach(() => {
    vi.resetModules();
    getAccessToken.mockReset().mockResolvedValue("tok");
    cacheStore.clear();
    cacheCalls.length = 0;
    process.env.IGDB_CLIENT_ID = "cid";
    process.env.IGDB_CLIENT_SECRET = "secret";
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it("faz POST no endpoint com os cabeçalhos e o corpo Apicalypse", async () => {
    const fetchMock = vi.fn().mockResolvedValue(json([{ id: 1 }]));
    vi.stubGlobal("fetch", fetchMock);
    const { igdbQuery } = await import("../client");

    await expect(igdbQuery("games", "fields name;", { revalidate: 60 })).resolves.toEqual([{ id: 1 }]);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("https://api.igdb.com/v4/games");
    expect(init.method).toBe("POST");
    expect(init.body).toBe("fields name;");
    expect(init.headers["Client-ID"]).toBe("cid");
    expect(init.headers.Authorization).toBe("Bearer tok");
  });

  it("guarda a resposta no cache do Next pela consulta (endpoint + corpo), não pelo token", async () => {
    const fetchMock = vi.fn().mockResolvedValue(json([{ id: 1 }]));
    vi.stubGlobal("fetch", fetchMock);
    const { igdbQuery } = await import("../client");

    await igdbQuery("games", "fields name;", { revalidate: 60 });
    getAccessToken.mockResolvedValue("outro-token");
    await igdbQuery("games", "fields name;", { revalidate: 60 });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(cacheCalls[0].keyParts).toContain("igdb");
    expect(cacheCalls[0].options).toEqual({ revalidate: 60 });
  });

  it("respostas em cache não esperam na fila do limite de 4/s", async () => {
    vi.useFakeTimers();
    const fetchMock = vi.fn().mockImplementation(async () => json([{ id: 1 }]));
    vi.stubGlobal("fetch", fetchMock);
    const { igdbQuery } = await import("../client");

    await igdbQuery("games", "x;", { revalidate: 60 });
    const results = await Promise.all(Array.from({ length: 10 }, () => igdbQuery("games", "x;", { revalidate: 60 })));
    expect(results).toHaveLength(10);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("erros não ficam guardados no cache", async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(json({}, 500)).mockResolvedValue(json([{ id: 9 }]));
    vi.stubGlobal("fetch", fetchMock);
    const { igdbQuery } = await import("../client");

    await expect(igdbQuery("games", "x;", { revalidate: 60 })).rejects.toThrow();
    await expect(igdbQuery("games", "x;", { revalidate: 60 })).resolves.toEqual([{ id: 9 }]);
  });

  it("com 401 renova o token e tenta de novo uma vez", async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(json({}, 401)).mockResolvedValueOnce(json([{ id: 2 }]));
    vi.stubGlobal("fetch", fetchMock);
    getAccessToken.mockResolvedValueOnce("old").mockResolvedValueOnce("new");
    const { igdbQuery } = await import("../client");

    await expect(igdbQuery("games", "x;", { revalidate: 1 })).resolves.toEqual([{ id: 2 }]);
    expect(getAccessToken).toHaveBeenLastCalledWith({ forceRefresh: true });
    expect(fetchMock.mock.calls[1][1].headers.Authorization).toBe("Bearer new");
  });

  it("com 429 tenta de novo com espera crescente (1 s, depois 2 s)", async () => {
    vi.useFakeTimers();
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(json({}, 429))
      .mockResolvedValueOnce(json({}, 429))
      .mockResolvedValueOnce(json([{ id: 3 }]));
    vi.stubGlobal("fetch", fetchMock);
    const { igdbQuery } = await import("../client");

    const p = igdbQuery("games", "x;", { revalidate: 1 });
    await vi.advanceTimersByTimeAsync(999);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    await vi.advanceTimersByTimeAsync(1999);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    await vi.advanceTimersByTimeAsync(1);
    await expect(p).resolves.toEqual([{ id: 3 }]);
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it("com 429 desiste depois de 3 tentativas", async () => {
    vi.useFakeTimers();
    const fetchMock = vi.fn().mockImplementation(async () => json({}, 429));
    vi.stubGlobal("fetch", fetchMock);
    const { igdbQuery, IgdbError } = await import("../client");

    const p = igdbQuery("games", "x;", { revalidate: 1 }).catch((e) => e);
    await vi.advanceTimersByTimeAsync(10000);
    const err = await p;
    expect(err).toBeInstanceOf(IgdbError);
    expect(err.status).toBe(429);
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it("lança IgdbError com o status quando falha", async () => {
    const fetchMock = vi.fn().mockResolvedValue(json({}, 500));
    vi.stubGlobal("fetch", fetchMock);
    const { igdbQuery, IgdbError } = await import("../client");

    const err = await igdbQuery("games", "x;", { revalidate: 1 }).catch((e) => e);
    expect(err).toBeInstanceOf(IgdbError);
    expect(err.status).toBe(500);
  });

  it("falha com mensagem clara sem credenciais", async () => {
    delete process.env.IGDB_CLIENT_ID;
    vi.stubGlobal("fetch", vi.fn());
    const { igdbQuery } = await import("../client");
    await expect(igdbQuery("games", "x;", { revalidate: 1 })).rejects.toThrow(
      "IGDB_CLIENT_ID/IGDB_CLIENT_SECRET ausentes",
    );
  });
});
