import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { STYLES } from "@/lib/catalog/styles";
import Page from "../page";

describe("/estilos", () => {
  it("título e as três seções", () => {
    render(<Page />);
    expect(screen.getByRole("heading", { level: 1, name: "Todos os estilos" })).toBeInTheDocument();
    for (const name of ["Gêneros", "Temas", "Estilos"]) {
      expect(screen.getByRole("heading", { level: 2, name })).toBeInTheDocument();
    }
  });

  it("tem um link para cada estilo", () => {
    const { container } = render(<Page />);
    expect(container.querySelectorAll('a[href^="/estilo/"]')).toHaveLength(STYLES.length);
  });

  it("mostra a descrição quando há, e o tipo quando não há", () => {
    render(<Page />);
    const tiro = screen.getByRole("link", { name: /^Tiro/ });
    expect(within(tiro).getByText(/primeira ou terceira pessoa/)).toBeInTheDocument();
    const luta = screen.getByRole("link", { name: /^Luta/ });
    expect(within(luta).getByText("Gênero")).toBeInTheDocument();
  });
});
