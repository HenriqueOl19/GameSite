import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { GameSummary } from "@/lib/catalog/types";

type Lista = typeof import("../lista");
let lista: Lista;

const game = (id: number, slug: string): GameSummary => ({ id, slug, name: slug, coverUrl: null, year: 2020, rating: 80, genres: [], platformFamilies: ["pc"] });
const stored = () => JSON.parse(localStorage.getItem("gamesite:lista") ?? "null");

beforeEach(async () => {
  localStorage.clear();
  vi.resetModules();
  lista = await import("../lista");
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("importar da Steam", () => {
  it("jogos novos entram na seção escolhida, com as horas", () => {
    vi.spyOn(Date, "now").mockReturnValue(1_800_000_000_000);
    lista.importToList([
      { game: game(1, "hades"), status: "jogando", minutes: 600 },
      { game: game(2, "celeste"), status: "quero", minutes: 0 },
    ]);
    const j = stored().jogos;
    expect(j.hades).toMatchObject({ status: "jogando", steamMinutes: 600, addedAt: 1_800_000_000_000 });
    expect(j.celeste).toMatchObject({ status: "quero", steamMinutes: 0, position: 1_800_000_000_000 });
  });

  it("jogo que já está na lista mantém a seção e só atualiza as horas", () => {
    lista.saveToList(game(1, "hades"), "zerei");
    lista.importToList([{ game: game(1, "hades"), status: "quero", minutes: 1200 }]);
    expect(stored().jogos.hades).toMatchObject({ status: "zerei", steamMinutes: 1200 });
  });

  it("mudar a seção depois não perde as horas da Steam", () => {
    lista.importToList([{ game: game(1, "hades"), status: "quero", minutes: 90 }]);
    lista.saveToList(game(1, "hades"), "zerei");
    expect(stored().jogos.hades.steamMinutes).toBe(90);
  });

  it("horas inválidas guardadas no navegador são descartadas", () => {
    localStorage.setItem("gamesite:lista", JSON.stringify({ v: 1, jogos: { x: { ...game(3, "x"), status: "quero", addedAt: 1, steamMinutes: -4 } } }));
    expect(lista.listStore.get()?.x.steamMinutes).toBeUndefined();
  });

  it("com conta, envia tudo numa chamada só para a sincronização", async () => {
    const fetchMock = vi.fn(async () => new Response("{}"));
    vi.stubGlobal("fetch", fetchMock);
    const { setCloudUser } = await import("../nuvem");
    setCloudUser("u1");
    lista.importToList([
      { game: game(1, "hades"), status: "jogando", minutes: 600 },
      { game: game(2, "celeste"), status: "quero", minutes: 0 },
    ]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("/api/conta/sincronizar");
    expect(JSON.parse(String(init.body)).lista).toHaveLength(2);
  });
});
