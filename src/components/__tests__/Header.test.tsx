import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }), usePathname: () => "/" }));

import { Header } from "../Header";

describe("Header", () => {
  it("o logo leva para a página inicial e tem um ícone decorativo", () => {
    render(<Header />);
    const logo = screen.getByRole("link", { name: "SavePoint" });
    expect(logo).toHaveAttribute("href", "/");
    expect(logo.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
  });

  it("tem o menu principal agrupado", () => {
    render(<Header />);
    const nav = screen.getByRole("navigation", { name: "Principal" });
    // O logo leva ao Início; as páginas ficam nos grupos.
    for (const name of ["Descobrir", "Estilos", "Comunidade"]) expect(within(nav).getByRole("button", { name })).toBeInTheDocument();
    expect(within(nav).getByRole("link", { name: "Minha lista" })).toHaveAttribute("href", "/minha-lista");
    expect(screen.queryByRole("navigation", { name: "Estilos" })).toBeNull();
    expect(screen.getByRole("button", { name: "Abrir menu" })).toBeInTheDocument();
  });
});
