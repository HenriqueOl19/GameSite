import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { GameExtras } from "../GameExtras";
import type { GameSummary } from "@/lib/catalog/types";

const g = (id: number, slug: string, name: string, year: number | null): GameSummary => ({
  id,
  slug,
  name,
  coverUrl: null,
  year,
  rating: null,
  genres: [],
  platformFamilies: [],
});

describe("GameExtras", () => {
  it("agrupa expansões e DLCs, com link, nome e ano", () => {
    render(
      <GameExtras
        extras={{
          expansions: [g(1, "shadow-of-the-erdtree", "Shadow of the Erdtree", 2024)],
          dlcs: [g(2, "colosseum", "Colosseum Update", null)],
          remakes: [],
        }}
      />,
    );
    const section = screen.getByRole("region", { name: "Expansões e conteúdo extra" });
    expect(within(section).getByRole("heading", { level: 3, name: "Expansões" })).toBeInTheDocument();
    expect(within(section).getByRole("heading", { level: 3, name: "DLCs" })).toBeInTheDocument();
    expect(within(section).queryByText("Remakes e remasterizações")).toBeNull();
    const link = within(section).getByRole("link", { name: /Shadow of the Erdtree/ });
    expect(link).toHaveAttribute("href", "/jogo/shadow-of-the-erdtree");
    expect(link).toHaveTextContent("2024");
  });

  it("sem nada, não renderiza nada", () => {
    const { container } = render(<GameExtras extras={{ expansions: [], dlcs: [], remakes: [] }} />);
    expect(container).toBeEmptyDOMElement();
  });
});
