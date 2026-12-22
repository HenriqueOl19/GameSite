import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderToString } from "react-dom/server";
import { listStore, saveToList } from "@/lib/browser/lista";
import { HOME_STYLE_SLUGS, STYLES } from "@/lib/catalog/styles";

let pathname = "/";
vi.mock("next/navigation", () => ({ usePathname: () => pathname }));

import { MainNav } from "../MainNav";

beforeEach(() => {
  pathname = "/";
});

const open = () => {
  const button = screen.getByRole("button", { name: "Estilos" });
  fireEvent.click(button);
  return button;
};

describe("MainNav", () => {
  it("marca a página atual", () => {
    pathname = "/em-alta";
    render(<MainNav />);
    expect(screen.getByRole("link", { name: "Em alta" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Início" })).not.toHaveAttribute("aria-current");
  });

  it("Estilos fica ativo nas páginas de estilo", () => {
    pathname = "/estilo/rpg";
    const { unmount } = render(<MainNav />);
    expect(screen.getByRole("button", { name: "Estilos" })).toHaveAttribute("data-active", "true");
    unmount();
    pathname = "/estilos";
    render(<MainNav />);
    expect(screen.getByRole("button", { name: "Estilos" })).toHaveAttribute("data-active", "true");
  });

  it("o painel tem populares, as 3 colunas em ordem alfabética e o link para todos", () => {
    render(<MainNav />);
    const button = screen.getByRole("button", { name: "Estilos" });
    expect(button).toHaveAttribute("aria-expanded", "false");
    open();
    expect(button).toHaveAttribute("aria-expanded", "true");
    const panel = document.getElementById(button.getAttribute("aria-controls")!)!;
    const populares = within(panel).getByRole("list", { name: "Populares" });
    expect(within(populares).getAllByRole("link").map((a) => a.getAttribute("href"))).toEqual(
      HOME_STYLE_SLUGS.map((s) => `/estilo/${s}`),
    );
    for (const name of ["Gêneros", "Temas", "Estilos"]) {
      const names = within(within(panel).getByRole("list", { name })).getAllByRole("link").map((a) => a.textContent!);
      expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b, "pt-BR")));
    }
    expect(panel.querySelectorAll('a[href^="/estilo/"]')).toHaveLength(STYLES.length + HOME_STYLE_SLUGS.length);
    expect(within(panel).getByRole("link", { name: "Ver todos os estilos" })).toHaveAttribute("href", "/estilos");
  });

  it("Esc fecha e devolve o foco ao botão", () => {
    render(<MainNav />);
    const button = open();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(button).toHaveAttribute("aria-expanded", "false");
    expect(button).toHaveFocus();
  });

  it("clique fora fecha", () => {
    render(
      <div>
        <MainNav />
        <p>fora</p>
      </div>,
    );
    const button = open();
    fireEvent.pointerDown(screen.getByText("fora"));
    expect(button).toHaveAttribute("aria-expanded", "false");
  });

  it("clicar num estilo fecha o painel", () => {
    render(<MainNav />);
    const button = open();
    fireEvent.click(screen.getByRole("link", { name: "Ver todos os estilos" }));
    expect(button).toHaveAttribute("aria-expanded", "false");
  });

  it("trocar de página fecha o painel (inclusive pelo botão voltar)", () => {
    const { rerender } = render(<MainNav />);
    const button = open();
    pathname = "/em-alta";
    rerender(<MainNav />);
    expect(button).toHaveAttribute("aria-expanded", "false");
  });

  it("clicar num link do menu com o painel aberto fecha o painel", () => {
    render(<MainNav />);
    const button = open();
    fireEvent.pointerDown(screen.getByRole("link", { name: "Em alta" }));
    fireEvent.click(screen.getByRole("link", { name: "Em alta" }));
    expect(button).toHaveAttribute("aria-expanded", "false");
  });

  describe("Minha lista no menu", () => {
    const g = (slug: string) => ({ id: 1, slug, name: slug, coverUrl: null, year: null, rating: null, genres: [], platformFamilies: [] });
    beforeEach(() => {
      listStore.set({});
    });

    it("tem o link para /minha-lista, sem selo com a lista vazia", () => {
      render(<MainNav />);
      const link = screen.getByRole("link", { name: "Minha lista" });
      expect(link).toHaveAttribute("href", "/minha-lista");
      expect(link.querySelector("[data-badge]")).toBeNull();
    });

    it("com 2 jogos salvos mostra o selo", () => {
      saveToList(g("a"), "quero");
      saveToList(g("b"), "zerei");
      render(<MainNav />);
      const link = screen.getByRole("link", { name: "Minha lista, 2 jogos" });
      expect(link.querySelector("[data-badge]")).toHaveTextContent("2");
    });

    it("antes de ler (servidor) não há selo", () => {
      saveToList(g("a"), "quero");
      expect(renderToString(<MainNav />)).not.toContain("data-badge");
    });
  });
});
