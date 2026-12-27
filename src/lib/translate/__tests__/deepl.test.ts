import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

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

const ORIGINAL = "Rise, Tarnished.";

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), { status });
}

async function load() {
  return (await import("../deepl")).traduzirResumo;
}

describe("traduzirResumo", () => {
  beforeEach(() => {
    vi.resetModules();
    cacheStore.clear();
    cacheCalls.length = 0;
    process.env.DEEPL_API_KEY = "chave-de-teste:fx";
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    delete process.env.DEEPL_API_KEY;
  });

  it("dois pedidos do mesmo texto ao mesmo tempo (título e corpo da página) fazem uma só chamada", async () => {
    const fetchMock = vi.fn(async () => json({ translations: [{ text: "Erga-se, Maculado." }] }));
    vi.stubGlobal("fetch", fetchMock);
    const traduzirResumo = await load();
    const [a, b] = await Promise.all([traduzirResumo(ORIGINAL), traduzirResumo(ORIGINAL)]);
    expect(a.text).toBe("Erga-se, Maculado.");
    expect(b.text).toBe("Erga-se, Maculado.");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("traduz pelo DeepL gratuito, de inglês para português do Brasil", async () => {
    const fetchMock = vi.fn().mockResolvedValue(json({ translations: [{ text: "Levante-se, Maculado." }] }));
    vi.stubGlobal("fetch", fetchMock);
    const traduzirResumo = await load();

    await expect(traduzirResumo(ORIGINAL)).resolves.toEqual({ text: "Levante-se, Maculado.", translated: true });
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("https://api-free.deepl.com/v2/translate");
    expect(init.method).toBe("POST");
    expect(init.headers.Authorization).toBe("DeepL-Auth-Key chave-de-teste:fx");
    expect(JSON.parse(init.body)).toEqual({ text: [ORIGINAL], source_lang: "EN", target_lang: "PT-BR" });
    expect(init.signal).toBeInstanceOf(AbortSignal);
  });

  it("guarda a tradução por 30 dias e não chama o DeepL de novo para o mesmo texto", async () => {
    const fetchMock = vi.fn().mockResolvedValue(json({ translations: [{ text: "Levante-se, Maculado." }] }));
    vi.stubGlobal("fetch", fetchMock);
    const traduzirResumo = await load();

    await traduzirResumo(ORIGINAL);
    await traduzirResumo(ORIGINAL);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(cacheCalls[0].options).toEqual({ revalidate: 2592000 });
  });

  it.each([456, 429, 500])("com resposta %i mostra o original e não guarda a falha", async (status) => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(json({ message: "erro" }, status))
      .mockResolvedValueOnce(json({ translations: [{ text: "Levante-se, Maculado." }] }));
    vi.stubGlobal("fetch", fetchMock);
    const traduzirResumo = await load();

    await expect(traduzirResumo(ORIGINAL)).resolves.toEqual({ text: ORIGINAL, translated: false });
    await expect(traduzirResumo(ORIGINAL)).resolves.toEqual({ text: "Levante-se, Maculado.", translated: true });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("se o DeepL não responder a tempo (ou a rede falhar), mostra o original", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new DOMException("tempo esgotado", "TimeoutError")));
    const traduzirResumo = await load();
    await expect(traduzirResumo(ORIGINAL)).resolves.toEqual({ text: ORIGINAL, translated: false });
  });

  it("resposta sem tradução conta como falha", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(json({ translations: [] })));
    const traduzirResumo = await load();
    await expect(traduzirResumo(ORIGINAL)).resolves.toEqual({ text: ORIGINAL, translated: false });
  });

  it("sem DEEPL_API_KEY não chama o DeepL", async () => {
    delete process.env.DEEPL_API_KEY;
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const traduzirResumo = await load();
    await expect(traduzirResumo(ORIGINAL)).resolves.toEqual({ text: ORIGINAL, translated: false });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
