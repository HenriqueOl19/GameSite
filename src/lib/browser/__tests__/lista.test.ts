import { act, render, renderHook, screen } from "@testing-library/react";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { GameSummary } from "@/lib/catalog/types";

type Lista = typeof import("../lista");
let lista: Lista;

const ELDEN: GameSummary = {
  id: 1, slug: "elden-ring", name: "Elden Ring", coverUrl: "https://x/c.jpg", year: 2022, rating: 95,
  genres: ["RPG"], platformFamilies: ["pc", "playstation"],
};

// Para testes que fingem que "agora" é 1970: com a data explícita, o jogo conta como lançado.
const ELDEN_OUT = { ...ELDEN, releaseDate: 0 };

const stored = () => JSON.parse(localStorage.getItem("gamesite:lista") ?? "null");

beforeEach(async () => {
  localStorage.clear();
  vi.resetModules();
  lista = await import("../lista");
});
afterEach(() => {
  vi.restoreAllMocks();
});

const game = (slug: string): GameSummary => ({ ...ELDEN, id: slug.length, slug, name: slug });

describe("datas e ordem do backlog", () => {
  it("marcar Zerei grava a data; sair de Zerei apaga", () => {
    const now = vi.spyOn(Date, "now").mockReturnValue(1000);
    lista.saveToList(ELDEN_OUT, "jogando");
    expect(stored().jogos["elden-ring"].finishedAt).toBeUndefined();
    now.mockReturnValue(9000);
    lista.saveToList(ELDEN_OUT, "zerei");
    expect(stored().jogos["elden-ring"]).toMatchObject({ status: "zerei", addedAt: 1000, finishedAt: 9000 });
    now.mockReturnValue(12000);
    lista.saveToList(ELDEN_OUT, "zerei");
    expect(stored().jogos["elden-ring"].finishedAt).toBe(9000);
    lista.saveToList(ELDEN_OUT, "jogando");
    expect(stored().jogos["elden-ring"].finishedAt).toBeUndefined();
  });

  it("entrar no Quero jogar vai para o fim da fila; continuar lá mantém a posição", () => {
    const now = vi.spyOn(Date, "now").mockReturnValue(100);
    lista.saveToList(game("a"), "desejo");
    expect(stored().jogos.a.position).toBeUndefined();
    now.mockReturnValue(500);
    lista.saveToList(game("a"), "quero");
    expect(stored().jogos.a.position).toBe(500);
    now.mockReturnValue(900);
    lista.saveToList(game("a"), "quero");
    expect(stored().jogos.a.position).toBe(500);
  });

  it("ordem: posição, ou a data em que foi salvo para os antigos", () => {
    const items = [
      { ...game("novo"), status: "quero" as const, addedAt: 300, position: 300 },
      { ...game("antigo"), status: "quero" as const, addedAt: 50 },
      { ...game("subiu"), status: "quero" as const, addedAt: 400, position: 10 },
    ];
    expect(lista.backlogOrder(items).map((i) => i.slug)).toEqual(["subiu", "antigo", "novo"]);
  });

  it("subir e descer trocam com o vizinho; nas pontas não faz nada", () => {
    const now = vi.spyOn(Date, "now");
    for (const [slug, t] of [["a", 1], ["b", 2], ["c", 3]] as const) {
      now.mockReturnValue(t);
      lista.saveToList(game(slug), "quero");
    }
    lista.saveToList(game("x"), "zerei");
    const order = () => lista.backlogOrder((Object.values(stored().jogos) as { status: string }[]).filter((i) => i.status === "quero") as never).map((i) => i.slug);
    lista.moveInBacklog("c", -1);
    expect(order()).toEqual(["a", "c", "b"]);
    lista.moveInBacklog("a", -1);
    lista.moveInBacklog("b", 1);
    expect(order()).toEqual(["a", "c", "b"]);
    lista.moveInBacklog("a", 1);
    expect(order()).toEqual(["c", "a", "b"]);
  });

  it("pôr no topo da fila", () => {
    for (const [s, t] of [["a", 1], ["b", 2], ["c", 3]] as const) {
      vi.spyOn(Date, "now").mockReturnValue(t);
      lista.saveToList(game(s), "quero");
    }
    const order = () => lista.backlogOrder(Object.values(stored().jogos) as never).map((i: { slug: string }) => i.slug);
    lista.moveToTopOfBacklog("c");
    expect(order()).toEqual(["c", "a", "b"]);
    lista.moveToTopOfBacklog("c");
    expect(order()).toEqual(["c", "a", "b"]);
  });

  it("posições iguais não travam a troca", () => {
    vi.spyOn(Date, "now").mockReturnValue(7);
    lista.saveToList(game("a"), "quero");
    lista.saveToList(game("b"), "quero");
    const first = lista.backlogOrder(Object.values(stored().jogos) as never)[1].slug;
    lista.moveInBacklog(first, -1);
    expect(lista.backlogOrder(Object.values(stored().jogos) as never)[0].slug).toBe(first);
  });

  it("lê datas e posição guardadas e ignora valores inválidos", () => {
    localStorage.setItem("gamesite:lista", JSON.stringify({ v: 1, jogos: { a: { ...game("a"), status: "zerei", addedAt: 1, finishedAt: 5, position: "x" } } }));
    expect(lista.listStore.get()?.a).toMatchObject({ finishedAt: 5 });
    expect(lista.listStore.get()?.a.position).toBeUndefined();
  });
});

describe("lista no navegador", () => {
  it("salvar grava o jogo com status e data", () => {
    vi.spyOn(Date, "now").mockReturnValue(1000);
    lista.saveToList(ELDEN, "quero");
    expect(stored()).toEqual({ v: 1, jogos: { "elden-ring": { ...ELDEN, status: "quero", addedAt: 1000, position: 1000 } } });
  });

  it("salvar de novo troca o status e mantém a data", () => {
    vi.spyOn(Date, "now").mockReturnValueOnce(1000).mockReturnValue(5000);
    lista.saveToList(ELDEN_OUT, "quero");
    lista.saveToList(ELDEN_OUT, "zerei");
    expect(stored().jogos["elden-ring"]).toMatchObject({ status: "zerei", addedAt: 1000 });
  });

  it("preço-alvo: grava, mantém ao trocar a situação e apaga", () => {
    lista.saveToList(ELDEN, "desejo");
    lista.setTarget("elden-ring", 15000);
    expect(stored().jogos["elden-ring"].target).toBe(15000);
    lista.saveToList(ELDEN, "quero");
    expect(stored().jogos["elden-ring"].target).toBe(15000);
    lista.setTarget("elden-ring", null);
    expect(stored().jogos["elden-ring"].target).toBeUndefined();
    lista.setTarget("nao-salvo", 100);
    expect(stored().jogos["nao-salvo"]).toBeUndefined();
  });

  it("preço-alvo inválido no armazenamento é ignorado", async () => {
    localStorage.setItem("gamesite:lista", JSON.stringify({ v: 1, jogos: { "elden-ring": { ...ELDEN, status: "desejo", addedAt: 1, target: -5 } } }));
    vi.resetModules();
    const fresh = await import("../lista");
    expect(fresh.listStore.get()?.["elden-ring"]?.target).toBeUndefined();
  });

  it("remover tira o jogo", () => {
    lista.saveToList(ELDEN, "jogando");
    lista.removeFromList("elden-ring");
    expect(stored()).toEqual({ v: 1, jogos: {} });
    expect(lista.listStore.get()).toEqual({});
  });

  it.each([["{quebrado"], [JSON.stringify({ v: 2, jogos: {} })], [JSON.stringify([1, 2])]])("dado inválido (%s) conta como vazio", async (raw) => {
    localStorage.setItem("gamesite:lista", raw);
    vi.resetModules();
    lista = await import("../lista");
    expect(lista.listStore.get()).toEqual({});
  });

  it("descarta item sem slug ou com status desconhecido", async () => {
    localStorage.setItem("gamesite:lista", JSON.stringify({
      v: 1,
      jogos: {
        a: { ...ELDEN, slug: undefined, status: "quero", addedAt: 1 },
        b: { ...ELDEN, slug: "b", status: "talvez", addedAt: 1 },
        "elden-ring": { ...ELDEN, status: "zerei", addedAt: 1 },
      },
    }));
    vi.resetModules();
    lista = await import("../lista");
    expect(Object.keys(lista.listStore.get() ?? {})).toEqual(["elden-ring"]);
  });

  it("localStorage que lança erro não quebra e guarda em memória", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => { throw new Error("privado"); });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error("privado"); });
    expect(lista.listStore.get()).toEqual({});
    expect(() => lista.saveToList(ELDEN, "quero")).not.toThrow();
    expect(lista.listStore.get()?.["elden-ring"]?.status).toBe("quero");
  });

  it("evento storage de outra aba atualiza o valor", () => {
    const { result } = renderHook(() => lista.useList());
    expect(result.current).toEqual({});
    const raw = JSON.stringify({ v: 1, jogos: { "elden-ring": { ...ELDEN, status: "jogando", addedAt: 3 } } });
    act(() => {
      localStorage.setItem("gamesite:lista", raw);
      window.dispatchEvent(new StorageEvent("storage", { key: "gamesite:lista", newValue: raw }));
    });
    expect(result.current?.["elden-ring"]?.status).toBe("jogando");
  });

  it("no servidor o hook devolve 'não lido'; no navegador devolve o valor", () => {
    lista.saveToList(ELDEN, "quero");
    function Probe() {
      const item = lista.useListItem("elden-ring");
      return createElement("span", null, item === undefined ? "nao-lido" : item ? item.status : "fora");
    }
    expect(renderToString(createElement(Probe))).toContain("nao-lido");
    render(createElement(Probe));
    expect(screen.getByText("quero")).toBeInTheDocument();
  });

  it("rótulos dos status", () => {
    expect(lista.LIST_STATUS_LABEL).toEqual({ quero: "Quero jogar", jogando: "Jogando", pausado: "Pausado", desejo: "Quero jogar", zerei: "Zerei" });
  });
});

describe("jogo ainda não lançado", () => {
  it("só entra como Quero jogar ou Lista de desejos; o resto é ignorado", () => {
    const soon = { id: 77, slug: "em-breve", name: "Em breve", coverUrl: null, year: 2030, rating: null, genres: [], platformFamilies: [], releaseDate: Date.UTC(2030, 0, 1) };
    lista.listStore.set({});
    lista.saveToList(soon, "zerei");
    lista.saveToList(soon, "jogando");
    expect(lista.listStore.get()).toEqual({});
    lista.saveToList(soon, "desejo");
    expect(lista.listStore.get()?.["em-breve"]?.status).toBe("desejo");
    expect(lista.listStore.get()?.["em-breve"]?.releaseDate).toBe(Date.UTC(2030, 0, 1));
    lista.saveToList(soon, "pausado");
    expect(lista.listStore.get()?.["em-breve"]?.status).toBe("desejo");
  });
});


describe("Quero jogar único: na estante (quero) ou na vitrine (desejo)", () => {
  it("os dois estados aparecem como Quero jogar; o menu tem só 4 situações", () => {
    expect(lista.LIST_STATUS_LABEL.desejo).toBe("Quero jogar");
    expect(lista.LIST_STATUS_LABEL.quero).toBe("Quero jogar");
    expect(lista.MENU_STATUSES).toEqual(["quero", "jogando", "pausado", "zerei"]);
    expect(lista.isWant("quero")).toBe(true);
    expect(lista.isWant("desejo")).toBe(true);
    expect(lista.isWant("jogando")).toBe(false);
  });

  it("salvar em Quero jogar: jogo novo vai para a vitrine (falta comprar); quem já está fica onde está", () => {
    lista.saveWant(game("novo"));
    expect(lista.listStore.get()?.novo.status).toBe("desejo");
    lista.saveToList(game("meu"), "quero");
    lista.saveWant(game("meu"));
    expect(lista.listStore.get()?.meu.status).toBe("quero");
  });

  it("voltar de Jogando, Pausado ou Zerei para Quero jogar vai para a estante: o jogo já é seu", () => {
    for (const s of ["jogando", "pausado", "zerei"] as const) {
      lista.saveToList(game(`g-${s}`), s);
      lista.saveWant(game(`g-${s}`));
      expect(lista.listStore.get()?.[`g-${s}`].status).toBe("quero");
    }
  });

  it("Comprei leva da vitrine para a estante (no fim da fila) e desfazer volta, mantendo o preço-alvo", () => {
    lista.saveWant(game("hades"));
    lista.setTarget("hades", 5000);
    lista.setPurchased("hades", true);
    const bought = lista.listStore.get()?.hades;
    expect(bought?.status).toBe("quero");
    expect(bought?.position).toEqual(expect.any(Number));
    lista.setPurchased("hades", false);
    expect(lista.listStore.get()?.hades).toMatchObject({ status: "desejo", target: 5000 });
  });

  it("Comprei não mexe em quem está jogando, pausado, zerado ou fora da lista", () => {
    lista.saveToList(game("jog"), "jogando");
    lista.setPurchased("jog", false);
    expect(lista.listStore.get()?.jog.status).toBe("jogando");
    lista.setPurchased("fora", true);
    expect(lista.listStore.get()?.fora).toBeUndefined();
  });
});
