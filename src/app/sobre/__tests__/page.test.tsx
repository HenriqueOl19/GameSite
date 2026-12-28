import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import SobrePage from "../page";

describe("página Sobre", () => {
  it("explica o site, o que dá para fazer e de onde vêm os dados", () => {
    render(<SobrePage />);
    expect(screen.getByRole("heading", { level: 1, name: "Sobre o SavePoint" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Match de jogos" })).toHaveAttribute("href", "/match");
    const fontes = screen.getByRole("region", { name: "De onde vêm os dados" });
    for (const name of ["IGDB", "Steam", "DeepL"]) expect(within(fontes).getAllByText(new RegExp(name)).length).toBeGreaterThan(0);
    expect(screen.getByText(/sem fins lucrativos/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Privacidade" })).toHaveAttribute("href", "/privacidade");
  });
});
