import { fireEvent, render, screen, within } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { decodeListLink } from "@/lib/catalog/listaLink";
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
    expect(screen.getByText("Sua lista está vazia. Use o ♡ nos jogos para salvar.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ver jogos em alta" })).toHaveAttribute("href", "/em-alta");
    expect(screen.getByText("A lista fica salva neste navegador. Em outro aparelho, a lista é outra.")).toBeInTheDocument();
  });

  it("abas com contagem filtram a grade", () => {
    fill();
    render(<MyList />);
    expect(screen.getAllByRole("tab").map((t) => t.textContent)).toEqual(["Todos (3)", "Quero jogar (1)", "Jogando (1)", "Zerei (1)"]);
    expect(screen.getByRole("tab", { name: "Todos (3)" })).toHaveAttribute("aria-selected", "true");
    fireEvent.click(screen.getByRole("tab", { name: "Zerei (1)" }));
    const panel = screen.getByRole("tabpanel");
    expect(within(panel).getByRole("link", { name: /Celeste/ })).toBeInTheDocument();
    expect(within(panel).queryByRole("link", { name: /Hades/ })).not.toBeInTheDocument();
  });

  it("as setas trocam de aba", () => {
    fill();
    render(<MyList />);
    const todos = screen.getByRole("tab", { name: "Todos (3)" });
    fireEvent.keyDown(todos, { key: "ArrowRight" });
    expect(screen.getByRole("tab", { name: "Quero jogar (1)" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tab", { name: "Quero jogar (1)" })).toHaveFocus();
  });

  it("o seletor troca a situação e 'Remover' tira o jogo", () => {
    fill();
    render(<MyList />);
    fireEvent.change(screen.getByRole("combobox", { name: "Situação de Hades" }), { target: { value: "zerei" } });
    expect(listStore.get()?.hades?.status).toBe("zerei");
    fireEvent.click(screen.getByRole("button", { name: "Remover Hades da lista" }));
    expect(listStore.get()?.hades).toBeUndefined();
    expect(screen.queryByRole("link", { name: /Hades/ })).not.toBeInTheDocument();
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
