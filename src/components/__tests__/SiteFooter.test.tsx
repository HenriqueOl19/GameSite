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
});
