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

describe("Minha lista como estante", () => {
  it("cada jogo é uma lombada na prateleira; clicar puxa a caixa e mostra o arquivo", () => {
    listStore.set({
      a: item(1, "a", "Primeiro", { status: "jogando", addedAt: 2, platformFamilies: ["playstation"] }),
      b: item(3, "b", "Segundo", { status: "jogando", addedAt: 1 }),
    });
    render(<MyList />);
    const jogando = screen.getByRole("region", { name: "Jogando agora" });
    const shelf = within(jogando).getByRole("list", { name: "Estante: Jogando agora" });
    const spines = within(shelf).getAllByRole("button");
    expect(spines.map((b) => b.getAttribute("aria-label"))).toEqual(["Primeiro", "Segundo"]);
    expect(spines[0]).toHaveAttribute("aria-pressed", "true");
    expect(spines[0]).toHaveTextContent("PS");
    expect(within(jogando).getByText("Arquivo 01")).toBeInTheDocument();
    expect(within(jogando).getByRole("link", { name: "Primeiro" })).toHaveAttribute("href", "/jogo/a");
    fireEvent.click(spines[1]);
    expect(spines[1]).toHaveAttribute("aria-pressed", "true");
    expect(spines[0]).toHaveAttribute("aria-pressed", "false");
    expect(within(jogando).getByText("Arquivo 02")).toBeInTheDocument();
    expect(within(jogando).getByRole("link", { name: "Segundo" })).toHaveAttribute("href", "/jogo/b");
  });

  it("a lista de desejos continua em cartões, sem estante", () => {
    listStore.set({ d: item(5, "d", "Desejado", { status: "desejo" }) });
    render(<MyList />);
    const desejos = screen.getByRole("region", { name: "Lista de desejos" });
    expect(within(desejos).queryByRole("list", { name: /Estante/ })).toBeNull();
    expect(within(desejos).getByRole("link", { name: "Desejado" })).toBeInTheDocument();
  });

  it("jogando com horas da Steam: barra de progresso pelo tempo para zerar", async () => {
    listStore.set({ h: item(2, "hades", "Hades", { status: "jogando", steamMinutes: 600 }) });
    render(<MyList />);
    const jogando = screen.getByRole("region", { name: "Jogando agora" });
    expect(await within(jogando).findByRole("img", { name: "Cerca de 50% da história, pelo tempo jogado na Steam" })).toBeInTheDocument();
  });

  it("zerado mostra quando e 100% concluído", () => {
    listStore.set({ c: item(4, "celeste", "Celeste", { status: "zerei", finishedAt: Date.UTC(2026, 2, 15, 15) }) });
    render(<MyList />);
    const zerei = screen.getByRole("region", { name: "Zerei" });
    expect(within(zerei).getByText("Zerado em março de 2026")).toBeInTheDocument();
    expect(within(zerei).getByText("100% concluído")).toBeInTheDocument();
  });

  it("seção vazia vira um espaço livre", () => {
    listStore.set({ c: item(4, "celeste", "Celeste", { status: "zerei" }) });
    render(<MyList />);
    const jogando = screen.getByRole("region", { name: "Jogando agora" });
    expect(within(jogando).getByText("Espaço livre")).toBeInTheDocument();
  });
});
