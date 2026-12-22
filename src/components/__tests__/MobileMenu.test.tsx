import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { HOME_STYLE_SLUGS } from "@/lib/catalog/styles";

let pathname = "/";
vi.mock("next/navigation", () => ({ usePathname: () => pathname }));

import { MobileMenu } from "../MobileMenu";

const open = () => {
  const button = screen.getByRole("button", { name: "Abrir menu" });
  fireEvent.click(button);
  return button;
};

describe("MobileMenu", () => {
  it("abre um painel com os links e trava a rolagem", () => {
    render(<MobileMenu />);
    open();
    const dialog = screen.getByRole("dialog", { name: "Menu" });
    for (const [name, href] of [
      ["Início", "/"],
      ["Em alta", "/em-alta"],
      ["Lançamentos", "/lancamentos"],
      ["Todos os estilos", "/estilos"],
    ]) {
      expect(within(dialog).getByRole("link", { name })).toHaveAttribute("href", href);
    }
    expect(dialog.querySelectorAll('a[href^="/estilo/"]')).toHaveLength(HOME_STYLE_SLUGS.length);
    expect(document.body.style.overflow).toBe("hidden");
  });

  it("Esc fecha, destrava a rolagem e devolve o foco ao botão", () => {
    render(<MobileMenu />);
    const button = open();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.body.style.overflow).toBe("");
    expect(button).toHaveFocus();
  });

  it("o botão Fechar menu e o clique num link também fecham", () => {
    render(<MobileMenu />);
    open();
    fireEvent.click(screen.getByRole("button", { name: "Fechar menu" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    open();
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("link", { name: "Em alta" }));
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("trocar de página (botão voltar) fecha o painel e destrava a rolagem", () => {
    const { rerender } = render(<MobileMenu />);
    open();
    pathname = "/em-alta";
    rerender(<MobileMenu />);
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.body.style.overflow).toBe("");
    pathname = "/";
  });

  it("o painel abre fora do cabeçalho, cobrindo a tela toda (não fica preso na barra)", () => {
    render(
      <header className="backdrop-blur-xl">
        <MobileMenu />
      </header>,
    );
    open();
    const dialog = screen.getByRole("dialog", { name: "Menu" });
    expect(dialog.closest("header")).toBeNull();
    expect(document.body.contains(dialog)).toBe(true);
    fireEvent.keyDown(document, { key: "Escape" });
  });
});
