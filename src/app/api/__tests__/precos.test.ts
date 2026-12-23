import { beforeEach, describe, expect, it, vi } from "vitest";
import { FULL } from "@/app/jogo/__tests__/fixture";

const getJogo = vi.fn();
const getPrecos = vi.fn();
vi.mock("@/lib/catalog/catalog", () => ({ getJogo: (s: string) => getJogo(s) }));
vi.mock("@/lib/precos/precos", () => ({ getPrecos: (ids: unknown) => getPrecos(ids) }));
const getAssinaturas = vi.fn();
vi.mock("@/lib/precos/assinaturas", () => ({ getAssinaturas: (ids: unknown) => getAssinaturas(ids) }));

const remember = vi.fn();
vi.mock("@/lib/precos/lembrar", () => ({ rememberPrices: (...a: unknown[]) => remember(...a) }));
vi.mock("next/server", () => ({ after: (fn: () => unknown) => void fn() }));

import { GET } from "../precos/route";

const call = (qs: string) => GET(new Request(`http://localhost/api/precos${qs}`));
const STEAM = { store: "steam", label: "Steam", url: "https://store.steampowered.com/app/1", final: 100, initial: 200, discountPercent: 50, free: false };

beforeEach(() => {
  getJogo.mockReset();
  getPrecos.mockReset();
  getAssinaturas.mockReset();
  getAssinaturas.mockResolvedValue([]);
  remember.mockReset();
});

describe("GET /api/precos guarda o preço do dia", () => {
  it("com preço, registra para o histórico depois de responder", async () => {
    getJogo.mockResolvedValue(FULL);
    getPrecos.mockResolvedValue([STEAM]);
    await call("?jogo=elden-ring");
    expect(remember).toHaveBeenCalledWith({ slug: FULL.slug, name: FULL.name, storeIds: FULL.storeIds }, [STEAM]);
  });
  it("sem preço, não registra", async () => {
    getJogo.mockResolvedValue(FULL);
    getPrecos.mockResolvedValue([]);
    await call("?jogo=elden-ring");
    expect(remember).not.toHaveBeenCalled();
  });
});

describe("GET /api/precos", () => {
  it("sem jogo ou jogo inexistente dá 404", async () => {
    expect((await call("")).status).toBe(404);
    getJogo.mockResolvedValue(null);
    expect((await call("?jogo=nada")).status).toBe(404);
  });

  it("devolve os preços com cache de 6 horas", async () => {
    getJogo.mockResolvedValue(FULL);
    getPrecos.mockResolvedValue([STEAM]);
    const res = await call("?jogo=elden-ring");
    expect(getPrecos).toHaveBeenCalledWith(FULL.storeIds);
    expect(await res.json()).toEqual({ prices: [STEAM], subscriptions: [] });
    expect(res.headers.get("Cache-Control")).toContain("s-maxage=21600");
  });

  it("traz as assinaturas do jogo; assinatura que falha some", async () => {
    getJogo.mockResolvedValue(FULL);
    getPrecos.mockResolvedValue([STEAM]);
    getAssinaturas.mockResolvedValue(["game-pass"]);
    expect((await (await call("?jogo=elden-ring")).json()).subscriptions).toEqual(["game-pass"]);
    getAssinaturas.mockRejectedValue(new Error("fora"));
    expect((await (await call("?jogo=elden-ring")).json())).toEqual({ prices: [STEAM], subscriptions: [] });
  });

  it("falha do IGDB dá lista vazia sem cache", async () => {
    getJogo.mockRejectedValue(new Error("fora"));
    const res = await call("?jogo=elden-ring");
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ prices: [], subscriptions: [] });
    expect(res.headers.get("Cache-Control")).toBe("no-store");
  });

  it("jogo com lojas mas sem nenhum preço (lojas fora do ar) não fica no cache", async () => {
    getJogo.mockResolvedValue(FULL);
    getPrecos.mockResolvedValue([]);
    const res = await call("?jogo=elden-ring");
    expect(await res.json()).toEqual({ prices: [], subscriptions: [] });
    expect(res.headers.get("Cache-Control")).toBe("no-store");
  });
});
