import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { GameRow } from "../GameRow";
import { RowScroller } from "../RowScroller";
import type { GameSummary } from "@/lib/catalog/types";

const game = (id: number): GameSummary => ({
  id,
  slug: `j${id}`,
  name: `Jogo ${id}`,
  coverUrl: null,
  year: 2026,
  rating: null,
  genres: [],
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("GameRow", () => {
  it("sem jogos não renderiza nada", () => {
    const { container } = render(<GameRow title="Em alta agora" games={[]} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("mostra o título e os cards", () => {
    render(<GameRow title="Em alta agora" games={[game(1)]} />);
    expect(screen.getByRole("heading", { name: "Em alta agora" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Jogo 1/ })).toBeInTheDocument();
  });

  it("ranked com 3 jogos numera 1, 2 e 3, sem buracos", () => {
    render(<GameRow title="Top 10 em alta" games={[game(7), game(8), game(9)]} ranked />);
    expect(screen.getByRole("link", { name: /^1º lugar: Jogo 7/ })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /^2º lugar: Jogo 8/ })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /^3º lugar: Jogo 9/ })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /^4º lugar/ })).toBeNull();
  });
});

describe("RowScroller", () => {
  it("as setas rolam a fileira para os lados", () => {
    const scrollBy = vi.fn();
    Element.prototype.scrollBy = scrollBy;
    render(
      <RowScroller label="Em alta agora">
        <li>a</li>
      </RowScroller>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Ver próximos" }));
    expect(scrollBy.mock.calls[0][0].left).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole("button", { name: "Ver anteriores" }));
    expect(scrollBy.mock.calls[1][0].left).toBeLessThan(0);
  });
});
