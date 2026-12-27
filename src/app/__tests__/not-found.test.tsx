import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import NotFound from "../not-found";

describe("página não encontrada", () => {
  it("explica e leva de volta ao início ou à busca", () => {
    render(<NotFound />);
    expect(screen.getByRole("heading", { level: 1, name: "Essa fase não existe" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Voltar ao início" })).toHaveAttribute("href", "/");
    expect(screen.getByRole("link", { name: "Buscar um jogo" })).toHaveAttribute("href", "/busca");
  });
});
