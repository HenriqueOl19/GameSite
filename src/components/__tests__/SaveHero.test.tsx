import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { SaveHero } from "../SaveHero";

describe("abertura da home", () => {
  it("convida a abrir a lista ou achar um jogo novo", () => {
    render(<SaveHero />);
    expect(screen.getByRole("heading", { name: "Seu progresso fica salvo aqui." })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Abrir minha lista" })).toHaveAttribute("href", "/minha-lista");
    expect(screen.getByRole("link", { name: "Achar um jogo novo" })).toHaveAttribute("href", "/match");
  });
});
