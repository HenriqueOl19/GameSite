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

  it("tem o menu principal no lugar dos antigos atalhos de estilos", () => {
    render(<Header />);
    const nav = screen.getByRole("navigation", { name: "Principal" });
    expect(within(nav).getByRole("link", { name: "Início" })).toHaveAttribute("href", "/");
    expect(within(nav).getByRole("link", { name: "Em alta" })).toHaveAttribute("href", "/em-alta");
    expect(within(nav).getByRole("link", { name: "Lançamentos" })).toHaveAttribute("href", "/lancamentos");
    expect(within(nav).getByRole("button", { name: "Estilos" })).toBeInTheDocument();
    expect(screen.queryByRole("navigation", { name: "Estilos" })).toBeNull();
    expect(screen.getByRole("button", { name: "Abrir menu" })).toBeInTheDocument();
  });
});
