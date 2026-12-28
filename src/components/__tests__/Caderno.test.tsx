import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { listStore, type ListItem } from "@/lib/browser/lista";
import { MyList } from "../MyList";

const item = (id: number, slug: string, name: string, extra: Partial<ListItem>): ListItem => ({
  id, slug, name, coverUrl: null, year: 2020, rating: 80, genres: [], platformFamilies: [], status: "quero", addedAt: Date.UTC(2026, 11, 10, 15), ...extra,
});

beforeEach(() => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) => (url.startsWith("/api/tempos") ? Response.json({ tempos: { 2: 20 * 3600 } }) : new Response("{}", { status: 404 }))),
  );
});
afterEach(() => vi.unstubAllGlobals());

describe("Minha lista: arquivos salvos com as ações do caderno", () => {
  it("resumo em quadros: número e nome de cada parte, levando à seção", () => {
    listStore.set({
      a: item(1, "a", "Primeiro", { status: "jogando" }),
      c: item(4, "celeste", "Celeste", { status: "zerei" }),
    });
    render(<MyList />);
    const nav = screen.getByRole("navigation", { name: "Resumo da lista" });
    const zerei = within(nav).getByRole("link", { name: "1 zerado" });
    expect(zerei).toHaveTextContent("1Zerei");
    expect(zerei).toHaveAttribute("href", "#lista-zerei");
    expect(within(nav).getByRole("link", { name: "0 quero jogar" })).toHaveTextContent("0Quero jogar");
  });

  it("o topo oferece o cartão de jogador", () => {
    listStore.set({ a: item(1, "a", "Primeiro", { status: "jogando" }) });
    render(<MyList />);
    expect(screen.getByRole("button", { name: "Meu cartão" })).toBeInTheDocument();
  });

  it("jogando e quero jogar viram arquivos numerados", () => {
    listStore.set({
      a: item(1, "a", "Primeiro", { status: "jogando", addedAt: 2 }),
      b: item(3, "b", "Segundo", { status: "jogando", addedAt: 1 }),
      c: item(5, "c", "Fila", { status: "quero" }),
    });
    render(<MyList />);
    const jogando = within(screen.getByRole("region", { name: "Jogando agora" })).getAllByRole("listitem");
    expect(jogando[0]).toHaveTextContent("Arquivo 01");
    expect(jogando[1]).toHaveTextContent("Arquivo 02");
    expect(within(screen.getByRole("region", { name: "Quero jogar" })).getAllByRole("listitem")[0]).toHaveTextContent("Arquivo 01");
  });

  it("jogando: cartão com plataforma, link para o jogo e marcar como zerado", () => {
    listStore.set({
      a: item(1, "a", "Primeiro", { status: "jogando", addedAt: Date.UTC(2026, 11, 3, 15), platformFamilies: ["playstation"] }),
      b: item(3, "b", "Segundo", { status: "jogando", addedAt: 1 }),
    });
    render(<MyList />);
    const jogando = screen.getByRole("region", { name: "Jogando agora" });
    const cards = within(jogando).getAllByRole("listitem");
    expect(within(cards[0]).getByRole("link", { name: "Primeiro" })).toHaveAttribute("href", "/jogo/a");
    expect(cards[0]).toHaveTextContent("PlayStation, desde 3 de dez.");
    fireEvent.click(within(cards[0]).getByRole("button", { name: "Marcar Primeiro como zerado" }));
    expect(listStore.get()?.a.status).toBe("zerei");
  });

  it("jogando com horas da Steam: barra de progresso pelo tempo para zerar", async () => {
    listStore.set({ h: item(2, "hades", "Hades", { status: "jogando", steamMinutes: 600 }) });
    render(<MyList />);
    const jogando = screen.getByRole("region", { name: "Jogando agora" });
    expect(await within(jogando).findByRole("img", { name: "Cerca de 50% da história, pelo tempo jogado na Steam" })).toBeInTheDocument();
  });

  it("quero jogar: linha com posição na fila e começar a jogar", () => {
    listStore.set({ c: item(5, "c", "Fila", { status: "quero" }) });
    render(<MyList />);
    const quero = screen.getByRole("region", { name: "Quero jogar" });
    const row = within(quero).getAllByRole("listitem")[0];
    expect(row).toHaveTextContent("1");
    fireEvent.click(within(row).getByRole("button", { name: "Começar a jogar Fila" }));
    expect(listStore.get()?.c.status).toBe("jogando");
  });

  it("zerados agrupados pelo mês em que zerou", () => {
    listStore.set({
      c: item(4, "celeste", "Celeste", { status: "zerei", finishedAt: Date.UTC(2026, 2, 15, 15) }),
      h: item(6, "hades", "Hades", { status: "zerei", finishedAt: Date.UTC(2026, 1, 10, 15) }),
    });
    render(<MyList />);
    const zerei = screen.getByRole("region", { name: "Zerei" });
    const months = within(zerei).getAllByRole("heading", { level: 3 }).map((h) => h.textContent);
    expect(months).toEqual(["março de 2026", "fevereiro de 2026"]);
    expect(within(zerei).getByRole("link", { name: "Avaliar Celeste" })).toHaveAttribute("href", "/jogo/celeste#avaliacoes");
  });

  it("seção vazia mostra o convite da seção", () => {
    listStore.set({ c: item(4, "celeste", "Celeste", { status: "zerei" }) });
    render(<MyList />);
    const jogando = screen.getByRole("region", { name: "Jogando agora" });
    expect(within(jogando).getByText("Nenhum jogo em andamento.")).toBeInTheDocument();
  });
});
