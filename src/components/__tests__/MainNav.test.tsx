import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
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
  it("menu enxuto: Descobrir, Estilos, Comunidade e Minha lista; sem Início (o logo leva para lá)", () => {
    render(<MainNav />);
    const nav = screen.getByRole("navigation", { name: "Principal" });
    expect(within(nav).getAllByRole("button").map((b) => b.textContent)).toEqual(["Descobrir", "Estilos", "Comunidade"]);
    expect(within(nav).queryByRole("link", { name: "Início" })).toBeNull();
    expect(within(nav).getByRole("link", { name: "Minha lista" })).toBeVisible();
  });

  it("Descobrir abre com as páginas, cada uma com uma frase do que é", () => {
    render(<MainNav />);
    const button = screen.getByRole("button", { name: "Descobrir" });
    fireEvent.click(button);
    const panel = document.getElementById(button.getAttribute("aria-controls")!)!;
    const links = within(panel).getAllByRole("link");
    expect(links.map((a) => a.getAttribute("href"))).toEqual(["/em-alta", "/lancamentos", "/promocoes", "/melhores", "/franquias", "/desafio", "/match", "/surpresa", "/busca"]);
    expect(within(panel).getByText("O que mais estão jogando agora")).toBeInTheDocument();
  });

  it("Comunidade abre com Listas, Clube e Seguindo; abrir um menu fecha o outro", () => {
    render(<MainNav />);
    const disc = screen.getByRole("button", { name: "Descobrir" });
    fireEvent.click(disc);
    const button = screen.getByRole("button", { name: "Comunidade" });
    fireEvent.click(button);
    expect(disc).toHaveAttribute("aria-expanded", "false");
    const panel = document.getElementById(button.getAttribute("aria-controls")!)!;
    expect(within(panel).getAllByRole("link").map((a) => a.getAttribute("href"))).toEqual(["/listas", "/clube", "/seguindo"]);
  });

  it("marca o grupo e a página atual", () => {
    pathname = "/em-alta";
    const { unmount } = render(<MainNav />);
    expect(screen.getByRole("button", { name: "Descobrir" })).toHaveAttribute("data-active", "true");
    expect(screen.getByRole("button", { name: "Comunidade" })).not.toHaveAttribute("data-active");
    // O cursor ▶ pisca fixo no grupo da página atual; nos outros, só aparece sob o mouse.
    expect(screen.getByRole("button", { name: "Descobrir" }).querySelector("[data-cursor]")).toHaveClass("animate-cursor");
    expect(screen.getByRole("button", { name: "Comunidade" }).querySelector("[data-cursor]")).toHaveClass("opacity-0");
    fireEvent.click(screen.getByRole("button", { name: "Descobrir" }));
    expect(screen.getByRole("link", { name: /Em alta/ })).toHaveAttribute("aria-current", "page");
    unmount();
    pathname = "/clube";
    render(<MainNav />);
    expect(screen.getByRole("button", { name: "Comunidade" })).toHaveAttribute("data-active", "true");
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

  it("clicar em Minha lista com um painel aberto fecha o painel", () => {
    render(<MainNav />);
    const button = open();
    fireEvent.pointerDown(screen.getByRole("link", { name: "Minha lista" }));
    fireEvent.click(screen.getByRole("link", { name: "Minha lista" }));
    expect(button).toHaveAttribute("aria-expanded", "false");
  });

  describe("Minha lista no menu", () => {
    const g = (slug: string) => ({ id: 1, slug, name: slug, coverUrl: null, year: null, rating: null, genres: [], platformFamilies: [] });
    beforeEach(() => {
      listStore.set({});
    });

    it("tem o link para /minha-lista, sem contador", () => {
      render(<MainNav />);
      const link = screen.getByRole("link", { name: "Minha lista" });
      expect(link).toHaveAttribute("href", "/minha-lista");
      expect(link.querySelector("[data-badge]")).toBeNull();
    });

    it("não mostra quantos jogos há na lista", () => {
      saveToList(g("a"), "quero");
      saveToList(g("b"), "zerei");
      render(<MainNav />);
      const link = screen.getByRole("link", { name: "Minha lista" });
      expect(link.querySelector("[data-badge]")).toBeNull();
      expect(link).not.toHaveTextContent("2");
    });
  });
});
