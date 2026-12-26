import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { dismissPlatformPrompt, myPlatformsStore, platformPromptStore, setMyPlatforms, syncPlatforms, toggleMyPlatform } from "../plataformas";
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
  myPlatformsStore.set([]);
  platformPromptStore.set(false);
  localStorage.clear();
});
afterEach(() => vi.unstubAllGlobals());

describe("meus consoles no navegador", () => {
  it("sem conta: guarda no navegador, na ordem do site, e não envia nada", () => {
    stub({});
    toggleMyPlatform("xbox");
    toggleMyPlatform("playstation");
    expect(myPlatformsStore.get()).toEqual(["playstation", "xbox"]);
    toggleMyPlatform("xbox");
    expect(myPlatformsStore.get()).toEqual(["playstation"]);
    expect(JSON.parse(localStorage.getItem("gamesite:plataformas")!)).toEqual({ v: 1, plataformas: ["playstation"] });
    expect(calls).toEqual([]);
  });

  it("com conta: cada mudança vai para a conta", () => {
    stub({});
    setCloudUser("a@x.com");
    setMyPlatforms(["nintendo"]);
    expect(calls).toEqual([{ url: "/api/conta/plataformas", method: "PUT", body: { platforms: ["nintendo"] } }]);
  });

  it("ao entrar: a conta com consoles manda; conta vazia recebe os do navegador", async () => {
    stub({ platforms: ["pc"] });
    myPlatformsStore.set(["xbox"]);
    await syncPlatforms();
    expect(myPlatformsStore.get()).toEqual(["pc"]);

    stub({ platforms: [] });
    setCloudUser("a@x.com");
    myPlatformsStore.set(["xbox"]);
    await syncPlatforms();
    expect(myPlatformsStore.get()).toEqual(["xbox"]);
    expect(calls.at(-1)).toEqual({ url: "/api/conta/plataformas", method: "PUT", body: { platforms: ["xbox"] } });
  });

  it("fechar o convite fica guardado", () => {
    dismissPlatformPrompt();
    expect(platformPromptStore.get()).toBe(true);
    expect(localStorage.getItem("gamesite:plataformas-convite")).toBe("true");
  });
});
