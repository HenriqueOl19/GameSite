import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));

import { Header } from "../Header";

describe("Header", () => {
  it("o logo leva para a página inicial e tem um ícone decorativo", () => {
    render(<Header />);
    const logo = screen.getByRole("link", { name: "GameSite" });
    expect(logo).toHaveAttribute("href", "/");
    expect(logo.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
  });

  it("tem os 6 atalhos de estilos, de Soulslike a Corrida", () => {
    render(<Header />);
    const nav = screen.getByRole("navigation", { name: "Estilos" });
    const links = within(nav).getAllByRole("link");
    expect(links).toHaveLength(6);
    expect(links[0]).toHaveTextContent("Soulslike");
    expect(links[0]).toHaveAttribute("href", "/estilo/soulslike");
    expect(links[5]).toHaveTextContent("Corrida");
    expect(links[5]).toHaveAttribute("href", "/estilo/corrida");
  });
});
