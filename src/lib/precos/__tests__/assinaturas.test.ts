import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("next/cache", () => ({ unstable_cache: (fn: (...a: unknown[]) => unknown) => fn }));
import { getAssinaturas, getGamePassIds, hasPsPlusCatalog, parseGamePassList } from "../assinaturas";
import type { StoreIds } from "../types";

const ids = (over: Partial<StoreIds> = {}): StoreIds => ({ steam: null, gog: null, gogUrl: null, xbox: null, playstation: null, nintendoUrl: null, appStore: null, ...over });

const GP_CONSOLE = [{ siglId: "f6f1f99f", title: "Todos os jogos para console" }, { id: "9NBLGGH4R315" }, { id: "9P3J32CTXLRZ" }];
const GP_PC = [{ siglId: "fdd9e2a7", title: "Todos os jogos para PC" }, { id: "9PC00000ABCD" }, { id: "x" }];

/** Respostas por endereço: listas do Game Pass e páginas da PS Store. */
function stub(psHtml = "<html></html>") {
  const f = vi.fn(async (url: string) => {
    if (url.includes("catalog.gamepass.com")) return new Response(JSON.stringify(url.includes("fdd9e2a7") ? GP_PC : GP_CONSOLE));
    if (url.includes("store.playstation.com")) return new Response(psHtml);
    return new Response("", { status: 404 });
  });
  vi.stubGlobal("fetch", f);
  return f;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("listas e marcas", () => {
  it("ids do Game Pass (pula o cabeçalho e ids estranhos)", () => {
    expect(parseGamePassList(GP_CONSOLE)).toEqual(["9NBLGGH4R315", "9P3J32CTXLRZ"]);
    expect(parseGamePassList({})).toEqual([]);
  });

  it("PS Plus: a página traz a oferta do catálogo", () => {
    expect(hasPsPlusCatalog(`{"type":"UPSELL_PS_PLUS_GAME_CATALOG","action":{}}`)).toBe(true);
    expect(hasPsPlusCatalog(`{"type":"ADD_TO_CART"}`)).toBe(false);
  });
});

describe("getAssinaturas", () => {
  it("Game Pass pelo id do Xbox (console ou PC) e PS Plus pela página", async () => {
    stub(`..."type":"UPSELL_PS_PLUS_GAME_CATALOG"...`);
    expect(await getGamePassIds()).toEqual(["9NBLGGH4R315", "9P3J32CTXLRZ", "9PC00000ABCD"]);
    expect(await getAssinaturas(ids({ xbox: "9PC00000ABCD", playstation: "227770" }))).toEqual(["game-pass", "ps-plus"]);
  });

  it("fora do catálogo, nada", async () => {
    stub();
    expect(await getAssinaturas(ids({ xbox: "9ZZZZZZZZZZZ", playstation: "1" }))).toEqual([]);
  });

  it("sem ids não busca; loja fora do ar não quebra", async () => {
    const f = stub();
    expect(await getAssinaturas(ids())).toEqual([]);
    expect(f).not.toHaveBeenCalled();
    vi.stubGlobal("fetch", vi.fn(async () => { throw new Error("rede"); }));
    expect(await getAssinaturas(ids({ xbox: "9NBLGGH4R315", playstation: "1" }))).toEqual([]);
  });
});
