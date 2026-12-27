import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { EMPTY_GOSTO } from "@/lib/perfil/gosto";
import { finishOnboarding, gostoStore, syncTaste, toggleGostoStyle } from "../gosto";
import { setCloudUser } from "../nuvem";

type Call = { url: string; method: string; body: unknown };
let calls: Call[];
function stub(response: unknown) {
  calls = [];
  vi.stubGlobal("fetch", vi.fn(async (url: string, init?: RequestInit) => {
    calls.push({ url, method: init?.method ?? "GET", body: init?.body ? JSON.parse(String(init.body)) : undefined });
    return new Response(JSON.stringify(response));
  }));
}

beforeEach(() => {
  setCloudUser(null);
  localStorage.clear();
  gostoStore.set(EMPTY_GOSTO);
});
afterEach(() => vi.unstubAllGlobals());

describe("gosto e a conta", () => {
  it("sem conta não envia nada; com conta, cada mudança vai para a conta", () => {
    stub({});
    toggleGostoStyle("rpg", "gosta");
    expect(calls).toEqual([]);
    setCloudUser("a@x.com");
    toggleGostoStyle("terror", "evita");
    finishOnboarding();
    expect(calls).toHaveLength(2);
    expect(calls[0]).toMatchObject({ url: "/api/conta/gosto", method: "PUT", body: { gosto: { gosta: ["rpg"], evita: ["terror"] } } });
    expect((calls[1].body as { gosto: { feitoEm: number } }).gosto.feitoEm).toEqual(expect.any(Number));
  });

  it("ao entrar: a conta com gosto manda (e não pede a configuração de novo)", async () => {
    stub({ gosto: { gosta: ["rpg"], evita: [], amados: [], feitoEm: 7, puladoEm: null } });
    gostoStore.set({ ...EMPTY_GOSTO, gosta: ["corrida"] });
    await syncTaste();
    expect(gostoStore.get()).toMatchObject({ gosta: ["rpg"], feitoEm: 7 });
  });

  it("ao entrar com a conta sem gosto: ela recebe o do navegador; nada nos dois, nada a enviar", async () => {
    stub({ gosto: null });
    setCloudUser("a@x.com");
    gostoStore.set({ ...EMPTY_GOSTO, gosta: ["corrida"], feitoEm: 3 });
    await syncTaste();
    expect(gostoStore.get()?.gosta).toEqual(["corrida"]);
    expect(calls.at(-1)).toMatchObject({ url: "/api/conta/gosto", method: "PUT", body: { gosto: { gosta: ["corrida"], feitoEm: 3 } } });

    stub({ gosto: null });
    gostoStore.set(EMPTY_GOSTO);
    await syncTaste();
    expect(calls.filter((c) => c.method === "PUT")).toEqual([]);
  });

  it("falha de rede mantém o do navegador", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => { throw new Error("offline"); }));
    gostoStore.set({ ...EMPTY_GOSTO, gosta: ["rpg"] });
    await syncTaste();
    expect(gostoStore.get()?.gosta).toEqual(["rpg"]);
  });
});
