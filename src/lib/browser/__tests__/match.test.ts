import { beforeEach, describe, expect, it, vi } from "vitest";
import type { GameSummary } from "@/lib/catalog/types";

type Match = typeof import("../match");
type Lista = typeof import("../lista");
let m: Match;
let lista: Lista;

const g = (slug: string, genres = ["RPG"]): GameSummary => ({ id: slug.length, slug, name: slug.toUpperCase(), coverUrl: `https://img/${slug}.jpg`, year: 2020, rating: 90, genres, platformFamilies: [] });

beforeEach(async () => {
  localStorage.clear();
  vi.resetModules();
  vi.doMock("../nuvem", () => ({ cloud: { saveItem: vi.fn(), removeItem: vi.fn() } }));
  m = await import("../match");
  lista = await import("../lista");
});

describe("match de jogos no navegador", () => {
  it("quero jogar: entra na lista, conta como curtido e ensina o gosto", () => {
    m.swipe(g("hades"), "quero");
    expect(lista.listStore.get()?.hades?.status).toBe("quero");
    const s = m.matchStore.get()!;
    expect(s).toMatchObject({ seen: ["hades"], swipes: 1, weights: { RPG: 2 }, liked: [{ slug: "hades", name: "HADES", genres: ["RPG"] }] });
    expect(JSON.parse(localStorage.getItem("gamesite:match")!).v).toBe(1);
  });

  it("já zerei vai para Zerei; pular não mexe na lista", () => {
    m.swipe(g("celeste", ["Plataforma"]), "zerei");
    m.swipe(g("fifa", ["Esporte"]), "pular");
    expect(lista.listStore.get()?.celeste?.status).toBe("zerei");
    expect(lista.listStore.get()?.fifa).toBeUndefined();
    expect(m.matchStore.get()).toMatchObject({ seen: ["celeste", "fifa"], swipes: 2, weights: { Plataforma: 2, Esporte: -1 } });
    expect(m.matchStore.get()!.liked.map((l) => l.slug)).toEqual(["celeste"]);
  });

  it("desfazer volta a última carta, tira da lista e devolve o jogo", () => {
    m.swipe(g("a"), "pular");
    m.swipe(g("hades"), "quero");
    expect(m.undo()?.slug).toBe("hades");
    expect(lista.listStore.get()?.hades).toBeUndefined();
    expect(m.matchStore.get()).toMatchObject({ seen: ["a"], swipes: 1, weights: { RPG: -1 }, liked: [] });
    expect(m.undo()).toBeNull();
  });

  it("marca que o resultado foi visto e recomeça do zero", () => {
    m.swipe(g("a"), "quero");
    m.markResultSeen();
    expect(m.matchStore.get()!.resultSeen).toBe(true);
    m.resetMatch();
    expect(m.matchStore.get()).toEqual({ seen: [], weights: {}, liked: [], swipes: 0, resultSeen: false, last: null });
  });

  it("dado corrompido no navegador vira estado vazio", () => {
    localStorage.setItem("gamesite:match", JSON.stringify({ v: 1, seen: "x" }));
    vi.resetModules();
    return import("../match").then((fresh) => expect(fresh.matchStore.get()!.swipes).toBe(0));
  });
});
