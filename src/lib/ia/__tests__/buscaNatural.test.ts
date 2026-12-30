import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
// Simula o unstable_cache do Next: guarda o resultado por (keyParts + argumentos) e não guarda erros.
const cacheStore = new Map<string, unknown>();
vi.mock("next/cache", () => ({
  unstable_cache:
    (fn: (...a: unknown[]) => Promise<unknown>, keyParts: string[]) =>
    async (...args: unknown[]) => {
      const key = JSON.stringify([keyParts, args]);
      if (cacheStore.has(key)) return cacheStore.get(key);
      const value = await fn(...args);
      cacheStore.set(key, value);
      return value;
    },
}));

const gemini = (obj: unknown, status = 200) =>
  new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(obj) }] } }] }), { status });

async function load() {
  return import("../buscaNatural");
}

describe("pedido em linguagem natural", () => {
  it("limpa o texto: espaços, quebras de linha e tamanho máximo", async () => {
    const { cleanPedido, PEDIDO_MAX } = await load();
    expect(cleanPedido("  jogo   curto\n\npra  Switch ")).toBe("jogo curto pra Switch");
    expect(cleanPedido("a".repeat(500))).toHaveLength(PEDIDO_MAX);
    expect(cleanPedido(undefined)).toBe("");
  });

  it("transforma a resposta da IA nos filtros da busca, só com valores conhecidos", async () => {
    const { aiToParams } = await load();
    expect(
      aiToParams({
        entendi: "Jogos cooperativos e curtos no Nintendo, no estilo aconchegante.",
        plataforma: "nintendo",
        estilo: "cozy",
        amigos: "sofa",
        duracao: 10,
        nota: 80,
        pt: true,
        ordem: "nota",
      }),
    ).toEqual({
      entendi: "Jogos cooperativos e curtos no Nintendo, no estilo aconchegante.",
      params: "plataforma=nintendo&estilo=cozy&nota=80&pt=1&amigos=sofa&duracao=10&ordem=nota",
    });
  });

  it("ignora valores inventados pela IA e não aceita resposta sem explicação", async () => {
    const { aiToParams } = await load();
    expect(aiToParams({ entendi: "Algo", plataforma: "dreamcast", estilo: "nao-existe", nota: 75, duracao: 3, amigos: "x", de: 1700, q: "" })).toEqual({
      entendi: "Algo",
      params: "",
    });
    expect(aiToParams({ plataforma: "pc" })).toBeNull();
    expect(aiToParams("texto solto")).toBeNull();
    expect(aiToParams(null)).toBeNull();
  });

  it("descarta o texto livre quando a IA põe nele plataforma, estilo ou o pedido inteiro", async () => {
    const { aiToParams } = await load();
    expect(aiToParams({ entendi: "Jogos de RPG", q: "playstation", estilo: "rpg" })?.params).toBe("estilo=rpg");
    expect(aiToParams({ entendi: "Jogos indie", q: "plataforma indie dos anos 2010 no switch", plataforma: "nintendo" })?.params).toBe(
      "plataforma=nintendo",
    );
    expect(aiToParams({ entendi: "Jogos", q: "jogos de terror" })?.params).toBe("");
    expect(aiToParams({ entendi: "Jogos da série", q: "Hollow Knight" })?.params).toBe("q=Hollow+Knight");
  });

  it("anos fora de ordem são trocados e a explicação é cortada se vier enorme", async () => {
    const { aiToParams } = await load();
    const r = aiToParams({ entendi: "x".repeat(400), de: 2022, ate: 2015, q: "Zelda" });
    expect(r?.params).toBe("q=Zelda&de=2015&ate=2022");
    expect(r?.entendi.length).toBeLessThanOrEqual(200);
  });
});

describe("interpretarPedido (Gemini)", () => {
  beforeEach(() => {
    vi.resetModules();
    cacheStore.clear();
    process.env.GEMINI_API_KEY = "chave-teste";
    delete process.env.GEMINI_MODEL;
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    delete process.env.GEMINI_API_KEY;
  });

  it("manda só o texto do pedido, com a chave no cabeçalho (nunca na URL), e devolve os filtros", async () => {
    const fetchMock = vi.fn().mockResolvedValue(gemini({ entendi: "Jogos de terror.", estilo: "terror" }));
    vi.stubGlobal("fetch", fetchMock);
    const { interpretarPedido } = await load();
    const r = await interpretarPedido("quero um jogo de terror", "1.1.1.1");
    expect(r).toEqual({ ok: true, entendi: "Jogos de terror.", params: "estilo=terror" });
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent");
    expect(String(url)).not.toContain("chave-teste");
    expect(init.headers["x-goog-api-key"]).toBe("chave-teste");
    const body = JSON.parse(init.body);
    expect(body.contents).toEqual([{ role: "user", parts: [{ text: "quero um jogo de terror" }] }]);
    expect(body.generationConfig.responseMimeType).toBe("application/json");
  });

  it("o mesmo pedido (mesmo com maiúsculas e espaços diferentes) usa a resposta guardada", async () => {
    const fetchMock = vi.fn().mockImplementation(async () => gemini({ entendi: "Jogos de terror.", estilo: "terror" }));
    vi.stubGlobal("fetch", fetchMock);
    const { interpretarPedido } = await load();
    await interpretarPedido("Jogo de TERROR", "1.1.1.1");
    await interpretarPedido("  jogo de terror ", "2.2.2.2");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("sem chave configurada, nem tenta", async () => {
    delete process.env.GEMINI_API_KEY;
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const { interpretarPedido } = await load();
    expect(await interpretarPedido("jogo de terror", "1.1.1.1")).toEqual({ ok: false, motivo: "indisponivel" });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("se o Google recusar (limite do dia, fora do ar) ou responder lixo, avisa e não guarda o erro", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response("{}", { status: 429 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: "não é json" }] } }] })))
      .mockResolvedValueOnce(gemini({ entendi: "Jogos de terror.", estilo: "terror" }));
    vi.stubGlobal("fetch", fetchMock);
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const { interpretarPedido } = await load();
    expect(await interpretarPedido("jogo de terror", "1.1.1.1")).toEqual({ ok: false, motivo: "indisponivel" });
    expect(await interpretarPedido("jogo de terror", "1.1.1.1")).toEqual({ ok: false, motivo: "indisponivel" });
    expect(await interpretarPedido("jogo de terror", "1.1.1.1")).toMatchObject({ ok: true });
  });

  it("se o Google estiver sobrecarregado (503), tenta mais uma vez antes de desistir", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response("{}", { status: 503 }))
      .mockResolvedValueOnce(gemini({ entendi: "Jogos de terror.", estilo: "terror" }))
      .mockResolvedValueOnce(new Response("{}", { status: 503 }))
      .mockResolvedValueOnce(new Response("{}", { status: 503 }));
    vi.stubGlobal("fetch", fetchMock);
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const { interpretarPedido } = await load();
    expect(await interpretarPedido("jogo de terror", "1.1.1.1")).toMatchObject({ ok: true });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(await interpretarPedido("jogo de luta", "1.1.1.1")).toEqual({ ok: false, motivo: "indisponivel" });
    expect(fetchMock).toHaveBeenCalledTimes(4);
  });

  it("cada pessoa tem um limite de pedidos por minuto", async () => {
    let n = 0;
    vi.stubGlobal("fetch", vi.fn().mockImplementation(async () => gemini({ entendi: `Pedido ${n++}` })));
    const { interpretarPedido, PEDIDOS_POR_MINUTO } = await load();
    for (let i = 0; i < PEDIDOS_POR_MINUTO; i++) expect(await interpretarPedido(`pedido ${i}`, "9.9.9.9")).toMatchObject({ ok: true });
    expect(await interpretarPedido("mais um", "9.9.9.9")).toEqual({ ok: false, motivo: "limite" });
    expect(await interpretarPedido("mais um", "8.8.8.8")).toMatchObject({ ok: true });
  });

  it("diz se a IA está ligada (tem chave)", async () => {
    const { iaDisponivel } = await load();
    expect(iaDisponivel()).toBe(true);
    delete process.env.GEMINI_API_KEY;
    expect(iaDisponivel()).toBe(false);
  });

  it("pedido vazio não chama a IA", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const { interpretarPedido } = await load();
    expect(await interpretarPedido("   ", "1.1.1.1")).toEqual({ ok: false, motivo: "vazio" });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
