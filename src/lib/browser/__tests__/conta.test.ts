import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const signOutAuth = vi.fn(async () => {});
const deleteAuthUser = vi.fn(async () => {});
vi.mock("../authClient", () => ({ signOutAuth: () => signOutAuth(), deleteAuthUser: () => deleteAuthUser(), signInWith: vi.fn() }));

import { contaStore, deleteConta, loadConta, signOutConta, SYNC_KEY } from "../conta";
import { listStore, removeFromList, replaceList, saveToList, setTarget } from "../lista";
import { setCloudUser } from "../nuvem";
import { clearRecent, recentStore, recordView } from "../vistos";
import { goalsStore, setGoal } from "../metas";

const game = (slug: string) => ({ id: slug.length, slug, name: slug, coverUrl: null, year: 2020, rating: 80, genres: [], platformFamilies: [] });
const USER = { name: "Ana", email: "ana@x.com", image: null };

type Call = { url: string; method: string; body: unknown };
let calls: Call[];
function stubApi(conta: unknown, sincronizar?: unknown) {
  calls = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init?: RequestInit) => {
      const method = init?.method ?? "GET";
      calls.push({ url, method, body: init?.body ? JSON.parse(String(init.body)) : undefined });
      if (url === "/api/conta") return new Response(JSON.stringify(conta));
      if (url === "/api/conta/sincronizar") return new Response(JSON.stringify(sincronizar));
      return new Response(null, { status: 204 });
    }),
  );
}
// A leitura das metas no login (GET, ou POST no 1º login) é sincronização, não mudança.
const isGoalSync = (c: Call) => (c.url === "/api/conta/metas" || c.url === "/api/conta/plataformas" || c.url === "/api/conta/gosto") && c.method !== "PUT";
const mutations = () => calls.filter((c) => c.url !== "/api/conta" && c.url !== "/api/conta/sincronizar" && !isGoalSync(c));

beforeEach(() => {
  setCloudUser(null);
  listStore.set({});
  recentStore.set([]);
  localStorage.removeItem(SYNC_KEY);
  contaStore.set({ status: "loading" });
});
afterEach(() => {
  vi.unstubAllGlobals();
});

describe("conta no navegador", () => {
  it("conta desligada: nada muda e nada é enviado", async () => {
    stubApi({ enabled: false });
    await loadConta();
    expect(contaStore.get()).toEqual({ status: "off" });
    saveToList(game("hades"), "quero");
    expect(mutations()).toEqual([]);
  });

  it("sem sessão: mostra os provedores e não envia mudanças", async () => {
    stubApi({ enabled: true, providers: ["google", "discord"], user: null });
    await loadConta();
    expect(contaStore.get()).toEqual({ status: "anon", providers: ["google", "discord"] });
    recordView(game("hades"));
    expect(mutations()).toEqual([]);
  });

  it("1º login neste navegador: manda o que está aqui e fica com o que a conta devolve", async () => {
    saveToList(game("hades"), "desejo");
    recordView(game("celeste"));
    const merged = { lista: [{ ...game("zelda"), status: "zerei", addedAt: 3 }, { ...game("hades"), status: "desejo", addedAt: 1 }], vistos: [{ ...game("celeste"), viewedAt: 5 }] };
    stubApi({ enabled: true, providers: ["google"], user: USER, dados: { lista: [], vistos: [] } }, merged);
    await loadConta();
    const sync = calls.find((c) => c.url === "/api/conta/sincronizar")!;
    expect(sync.method).toBe("POST");
    expect((sync.body as { lista: { slug: string }[] }).lista.map((i) => i.slug)).toEqual(["hades"]);
    expect(Object.keys(listStore.get()!).sort()).toEqual(["hades", "zelda"]);
    expect(recentStore.get()!.map((v) => v.slug)).toEqual(["celeste"]);
    expect(localStorage.getItem(SYNC_KEY)).toBe("ana@x.com");
    expect(contaStore.get()).toMatchObject({ status: "user", user: USER });
  });

  it("visitas seguintes: a conta substitui a cópia do navegador", async () => {
    localStorage.setItem(SYNC_KEY, "ana@x.com");
    saveToList(game("velho"), "quero");
    stubApi({ enabled: true, providers: ["google"], user: USER, dados: { lista: [{ ...game("hades"), status: "jogando", addedAt: 2 }], vistos: [] } });
    await loadConta();
    expect(calls.some((c) => c.url === "/api/conta/sincronizar")).toBe(false);
    expect(Object.keys(listStore.get()!)).toEqual(["hades"]);
  });

  it("conectado: cada mudança vai para a conta", async () => {
    localStorage.setItem(SYNC_KEY, "ana@x.com");
    stubApi({ enabled: true, providers: ["google"], user: USER, dados: { lista: [], vistos: [] } });
    await loadConta();
    saveToList(game("hades"), "desejo");
    setTarget("hades", 4990);
    removeFromList("hades");
    recordView(game("celeste"));
    clearRecent();
    replaceList({ zelda: { ...game("zelda"), status: "quero", addedAt: 1 } });
    expect(mutations().map((c) => `${c.method} ${c.url}`)).toEqual([
      "PUT /api/conta/lista",
      "PUT /api/conta/lista",
      "DELETE /api/conta/lista?jogo=hades",
      "POST /api/conta/vistos",
      "DELETE /api/conta/vistos",
      "PUT /api/conta/lista",
    ]);
    expect(mutations()[1].body).toMatchObject({ slug: "hades", target: 4990 });
  });

  it("Substituir a lista conectado apaga na conta os que saíram", async () => {
    localStorage.setItem(SYNC_KEY, "ana@x.com");
    stubApi({ enabled: true, providers: ["google"], user: USER, dados: { lista: [{ ...game("hades"), status: "quero", addedAt: 1 }], vistos: [] } });
    await loadConta();
    replaceList({ zelda: { ...game("zelda"), status: "quero", addedAt: 1 } });
    expect(mutations().map((c) => `${c.method} ${c.url}`)).toEqual(["DELETE /api/conta/lista?jogo=hades", "PUT /api/conta/lista"]);
  });

  it("Sair apaga a cópia do navegador; depois nada é enviado", async () => {
    localStorage.setItem(SYNC_KEY, "ana@x.com");
    stubApi({ enabled: true, providers: ["google"], user: USER, dados: { lista: [{ ...game("hades"), status: "quero", addedAt: 1 }], vistos: [] } });
    await loadConta();
    await signOutConta();
    expect(signOutAuth).toHaveBeenCalled();
    expect(listStore.get()).toEqual({});
    expect(localStorage.getItem(SYNC_KEY)).toBeNull();
    expect(contaStore.get()).toEqual({ status: "anon", providers: ["google"] });
    saveToList(game("x"), "quero");
    expect(mutations()).toEqual([]);
  });

  it("Excluir a conta apaga tudo", async () => {
    localStorage.setItem(SYNC_KEY, "ana@x.com");
    stubApi({ enabled: true, providers: ["google"], user: USER, dados: { lista: [{ ...game("hades"), status: "quero", addedAt: 1 }], vistos: [{ ...game("a"), viewedAt: 1 }] } });
    await loadConta();
    await deleteConta();
    expect(deleteAuthUser).toHaveBeenCalled();
    expect(listStore.get()).toEqual({});
    expect(recentStore.get()).toEqual([]);
  });

  it("falha ao falar com a conta: segue só com o navegador", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => { throw new Error("rede"); }));
    saveToList(game("hades"), "quero");
    await loadConta();
    expect(contaStore.get()).toEqual({ status: "off" });
    expect(Object.keys(listStore.get()!)).toEqual(["hades"]);
  });

  it("metas: o 1º login junta as do navegador, os seguintes leem as da conta, e sair apaga", async () => {
    setGoal(2027, 52);
    stubApi({ enabled: true, providers: ["google"], user: USER, dados: { lista: [], vistos: [] } }, { lista: [], vistos: [] });
    await loadConta();
    expect(calls.find((c) => c.url === "/api/conta/metas")).toMatchObject({ method: "POST", body: { goals: { 2027: 52 } } });
    calls.length = 0;
    await loadConta();
    expect(calls.find((c) => c.url === "/api/conta/metas")).toMatchObject({ method: "GET" });
    await signOutConta();
    expect(goalsStore.get()).toEqual({});
  });
});
