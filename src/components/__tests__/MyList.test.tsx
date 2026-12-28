import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { decodeListLink } from "@/lib/catalog/listaLink";
import { contaStore } from "@/lib/browser/conta";
import { listStore, saveToList } from "@/lib/browser/lista";
import type { GameSummary } from "@/lib/catalog/types";
import { MyList } from "../MyList";

const game = (id: number, slug: string, name: string): GameSummary => ({
  id, slug, name, coverUrl: null, year: 2020, rating: 80, genres: [], platformFamilies: [],
});

beforeEach(() => {
  listStore.set({});
});

const fill = () => {
  saveToList(game(1, "elden-ring", "Elden Ring"), "quero");
  saveToList(game(2, "hades", "Hades"), "jogando");
  saveToList(game(3, "celeste", "Celeste"), "zerei");
};

describe("MyList", () => {
  it("antes de ler mostra o esqueleto, sem o texto de lista vazia", () => {
    const html = renderToString(<MyList />);
    expect(html).toContain("Carregando sua lista");
    expect(html).not.toContain("Sua lista está vazia");
  });

  it("vazia mostra o convite e o link para Em alta", () => {
    render(<MyList />);
    expect(screen.getByText("Sua lista está vazia. Use o ♡ nos jogos para salvar, ou traga sua biblioteca da Steam.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ver jogos em alta" })).toHaveAttribute("href", "/em-alta");
    expect(screen.getByText("A lista fica salva neste navegador. Entre com o Google para ter a mesma lista em outro aparelho.")).toBeInTheDocument();
  });

  it("separa os jogos em seções por situação, com contagem", () => {
    fill();
    saveToList(game(4, "hollow-knight", "Hollow Knight"), "quero");
    render(<MyList />);
    const headings = screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent);
    expect(headings).toEqual(["Jogando agora", "Quero jogar", "Lista de desejos", "Zerei", "Recomendados para você"]);
    const quero = screen.getByRole("region", { name: "Quero jogar" });
    expect(within(quero).getByText("2 jogos")).toBeInTheDocument();
    expect(within(quero).getByRole("link", { name: "Elden Ring" })).toBeInTheDocument();
    expect(within(quero).getByRole("link", { name: "Hollow Knight" })).toBeInTheDocument();
    expect(within(quero).queryByRole("link", { name: "Hades" })).not.toBeInTheDocument();
    const jogando = screen.getByRole("region", { name: "Jogando agora" });
    expect(within(jogando).getByText("1 jogo")).toBeInTheDocument();
    expect(within(jogando).getByRole("link", { name: /Hades/ })).toBeInTheDocument();
  });

  it("conectado: link para editar o gosto; sem conta, nada", () => {
    saveToList(game(1, "hades", "Hades"), "quero");
    contaStore.set({ status: "anon", providers: ["google"] });
    const { unmount } = render(<MyList />);
    expect(screen.queryByRole("link", { name: "Meu gosto" })).toBeNull();
    unmount();
    contaStore.set({ status: "user", providers: ["google"], user: { name: "Ana", email: "a@x.com", image: null } });
    render(<MyList />);
    expect(screen.getByRole("link", { name: "Meu gosto" })).toHaveAttribute("href", "/comecar?voltar=%2Fminha-lista");
    act(() => contaStore.set({ status: "user", providers: ["google"], user: { name: "Ana", email: "a@x.com", image: null, handle: "ana-u1" } }));
    expect(screen.getByRole("link", { name: "Meu gosto" })).toHaveAttribute("href", "/u/ana-u1#perfil-gosto");
    contaStore.set({ status: "loading" });
  });

  it("leva à retrospectiva e às conquistas", () => {
    fill();
    render(<MyList />);
    expect(screen.getByRole("link", { name: "Minha retrospectiva" })).toHaveAttribute("href", "/minha-lista/retrospectiva");
    expect(screen.getByRole("link", { name: "Calculadora de férias" })).toHaveAttribute("href", "/minha-lista/ferias");
    expect(screen.getByRole("link", { name: "Duelo de jogos" })).toHaveAttribute("href", "/minha-lista/duelo");
    expect(screen.getByRole("link", { name: "Conquistas" })).toHaveAttribute("href", "/minha-lista/conquistas");
  });

  it("pausados: seção só aparece com jogos, entre Jogando e Quero jogar; Pausar e Retomar", () => {
    fill();
    render(<MyList />);
    expect(screen.queryByRole("region", { name: "Pausados" })).not.toBeInTheDocument();
    act(() => fireEvent.click(screen.getByRole("button", { name: "Pausar Hades" })));
    expect(listStore.get()?.hades?.status).toBe("pausado");
    const headings = screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent);
    expect(headings.slice(0, 3)).toEqual(["Jogando agora", "Pausados", "Quero jogar"]);
    const pausados = screen.getByRole("region", { name: "Pausados" });
    expect(within(pausados).getByRole("combobox", { name: "Situação de Hades" })).toHaveValue("pausado");
    act(() => fireEvent.click(within(pausados).getByRole("button", { name: "Retomar Hades" })));
    expect(listStore.get()?.hades?.status).toBe("jogando");
    expect(within(screen.getByRole("navigation", { name: "Resumo da lista" })).queryByText(/pausado/)).not.toBeInTheDocument();
  });

  it("jogo não lançado: seletor só com Quero jogar e Lista de desejos, sem Começar", () => {
    saveToList({ ...game(9, "futuro", "Futuro"), year: 2031, releaseDate: Date.UTC(2031, 0, 1) }, "quero");
    render(<MyList />);
    const select = screen.getByRole("combobox", { name: "Situação de Futuro" });
    expect(within(select).getAllByRole("option").map((o) => o.textContent)).toEqual(["Quero jogar", "Lista de desejos"]);
    expect(screen.queryByRole("button", { name: "Começar a jogar Futuro" })).not.toBeInTheDocument();
  });

  it("o resumo do topo leva a cada seção", () => {
    fill();
    render(<MyList />);
    const nav = screen.getByRole("navigation", { name: "Resumo da lista" });
    const link = within(nav).getByRole("link", { name: "1 zerado" });
    const target = document.getElementById(link.getAttribute("href")!.slice(1));
    expect(target).toBe(screen.getByRole("region", { name: "Zerei" }));
  });

  it("a lista de desejos tem seção e opção no seletor", () => {
    saveToList(game(5, "hades", "Hades"), "desejo");
    render(<MyList />);
    const desejos = screen.getByRole("region", { name: "Lista de desejos" });
    expect(within(desejos).getByRole("link", { name: /Hades/ })).toBeInTheDocument();
    expect(within(desejos).getByRole("combobox", { name: "Situação de Hades" })).toHaveValue("desejo");
  });

  it("seção vazia mostra um aviso curto", () => {
    saveToList(game(1, "elden-ring", "Elden Ring"), "quero");
    render(<MyList />);
    expect(within(screen.getByRole("region", { name: "Zerei" })).getByText("Nenhum jogo zerado ainda.")).toBeInTheDocument();
  });

  it("o seletor troca a situação e 'Remover' tira o jogo", () => {
    fill();
    render(<MyList />);
    fireEvent.change(screen.getByRole("combobox", { name: "Situação de Hades" }), { target: { value: "zerei" } });
    expect(listStore.get()?.hades?.status).toBe("zerei");
    fireEvent.click(screen.getByRole("button", { name: "Remover Hades da lista" }));
    expect(listStore.get()?.hades).toBeUndefined();
    expect(screen.queryByRole("link", { name: "Hades" })).not.toBeInTheDocument();
  });

  it("'Compartilhar lista' copia o link da lista", async () => {
    fill();
    const writeText = vi.fn(async () => {});
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    render(<MyList />);
    fireEvent.click(screen.getByRole("button", { name: "Compartilhar lista" }));
    await screen.findByText("Link copiado!");
    const url = new URL((writeText.mock.calls[0] as unknown as [string])[0]);
    expect(url.pathname).toBe("/lista");
    expect(decodeListLink(url.searchParams.get("l")!)?.map((i) => i.slug).sort()).toEqual(["celeste", "elden-ring", "hades"]);
  });
});
