import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { SiteFooter } from "../SiteFooter";

describe("rodapé", () => {
  it("tem os atalhos, a privacidade e o crédito do IGDB", () => {
    render(<SiteFooter />);
    const nav = screen.getByRole("navigation", { name: "Rodapé" });
    expect(within(nav).getByRole("link", { name: "Minha lista" })).toHaveAttribute("href", "/minha-lista");
    expect(within(nav).getByRole("link", { name: "Privacidade" })).toHaveAttribute("href", "/privacidade");
    expect(screen.getByRole("link", { name: "IGDB" })).toHaveAttribute("href", "https://www.igdb.com");
  });

  it("separa os atalhos em grupos com título e leva à página Sobre", () => {
    render(<SiteFooter />);
    const nav = screen.getByRole("navigation", { name: "Rodapé" });
    expect(within(nav).getAllByRole("heading", { level: 2 }).map((h) => h.textContent)).toEqual(["Descobrir", "Plataformas", "Jogar", "Comunidade", "O site"]);
    expect(within(nav).getByRole("link", { name: "Sobre o SavePoint" })).toHaveAttribute("href", "/sobre");
    expect(within(nav).getByRole("link", { name: "Desafio diário" })).toHaveAttribute("href", "/desafio");
    expect(within(nav).getByRole("link", { name: "Calendário" })).toHaveAttribute("href", "/lancamentos/calendario");
  });

  it("leva às páginas de cada plataforma", () => {
    render(<SiteFooter />);
    const nav = screen.getByRole("navigation", { name: "Rodapé" });
    expect(within(nav).getByRole("link", { name: "Nintendo" })).toHaveAttribute("href", "/plataforma/nintendo");
    expect(within(nav).getByRole("link", { name: "Celular" })).toHaveAttribute("href", "/plataforma/celular");
  });

  it("leva às franquias e aos melhores do ano", () => {
    render(<SiteFooter />);
    const nav = screen.getByRole("navigation", { name: "Rodapé" });
    expect(within(nav).getByRole("link", { name: "Franquias" })).toHaveAttribute("href", "/franquias");
    expect(within(nav).getByRole("link", { name: "Melhores do ano" })).toHaveAttribute("href", "/melhores");
  });

  it("linha de créditos com o ano e o aviso de marcas", () => {
    render(<SiteFooter />);
    expect(screen.getByText(new RegExp(`© ${new Date().getFullYear()} SavePoint`))).toBeInTheDocument();
    expect(screen.getByText(/Nomes, capas e marcas pertencem aos seus donos/)).toBeInTheDocument();
  });
});
