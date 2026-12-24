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
  platformFamilies: [],
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("GameRow", () => {
  it("mostra a legenda de cada jogo, quando há", () => {
    render(<GameRow title="Mais zerados da semana" games={[game(1), game(2)]} captions={["3 pessoas zeraram", "1 pessoa zerou"]} />);
    expect(screen.getByText("3 pessoas zeraram")).toBeInTheDocument();
    expect(screen.getByText("1 pessoa zerou")).toBeInTheDocument();
  });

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
  function setup(sizes: { scrollWidth: number; clientWidth: number }) {
    const scrollBy = vi.fn();
    Element.prototype.scrollBy = scrollBy;
    render(
      <RowScroller>
        <li>a</li>
      </RowScroller>,
    );
    const list = screen.getByRole("list");
    Object.defineProperty(list, "scrollWidth", { configurable: true, value: sizes.scrollWidth });
    Object.defineProperty(list, "clientWidth", { configurable: true, value: sizes.clientWidth });
    list.scrollLeft = 0;
    fireEvent.scroll(list);
    return { list, scrollBy };
  }

  it("as setas rolam a fileira para os lados", () => {
    const { list, scrollBy } = setup({ scrollWidth: 1000, clientWidth: 400 });
    fireEvent.click(screen.getByRole("button", { name: "Ver próximos" }));
    expect(scrollBy.mock.calls[0][0].left).toBeGreaterThan(0);
    list.scrollLeft = 300;
    fireEvent.scroll(list);
    fireEvent.click(screen.getByRole("button", { name: "Ver anteriores" }));
    expect(scrollBy.mock.calls[1][0].left).toBeLessThan(0);
  });

  it("no começo a seta de voltar fica desativada e a borda esquerda não esmaece", () => {
    const { list } = setup({ scrollWidth: 1000, clientWidth: 400 });
    expect(screen.getByRole("button", { name: "Ver anteriores" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Ver próximos" })).toBeEnabled();
    expect(list).toHaveAttribute("data-at-start", "true");
  });

  it("no fim a seta de avançar fica desativada", () => {
    const { list } = setup({ scrollWidth: 1000, clientWidth: 400 });
    list.scrollLeft = 600;
    fireEvent.scroll(list);
    expect(screen.getByRole("button", { name: "Ver próximos" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Ver anteriores" })).toBeEnabled();
    expect(list).toHaveAttribute("data-at-start", "false");
  });

  it("a lista não repete o título da fileira como nome", () => {
    setup({ scrollWidth: 1000, clientWidth: 400 });
    expect(screen.getByRole("list")).not.toHaveAttribute("aria-label");
  });
});
