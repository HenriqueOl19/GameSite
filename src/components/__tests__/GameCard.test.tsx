import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { GameCard } from "../GameCard";
import { GameRow } from "../GameRow";
import type { GameSummary } from "@/lib/catalog/types";

const ELDEN: GameSummary = {
  id: 1,
  slug: "elden-ring",
  name: "Elden Ring",
  coverUrl: "https://images.igdb.com/igdb/image/upload/t_cover_big/co4jni.jpg",
  year: 2022,
  rating: 94,
  genres: ["RPG"],
};

describe("GameCard", () => {
  it("é um link para a página do jogo, com capa, nome e nota", () => {
    render(<GameCard game={ELDEN} />);
    expect(screen.getByRole("link")).toHaveAttribute("href", "/jogo/elden-ring");
    expect(screen.getByRole("img", { name: "Elden Ring" })).toBeInTheDocument();
    expect(screen.getByText("94")).toBeInTheDocument();
  });

  it("sem capa mostra um placeholder com o nome e nenhuma imagem", () => {
    render(<GameCard game={{ ...ELDEN, coverUrl: null }} />);
    expect(screen.queryByRole("img")).toBeNull();
    expect(screen.getByTestId("cover-placeholder")).toHaveTextContent("Elden Ring");
  });

  it("sem nota não mostra a nota", () => {
    render(<GameCard game={{ ...ELDEN, rating: null }} />);
    expect(screen.queryByText("94")).toBeNull();
  });
});

describe("GameCard premium", () => {
  it("a nota tem a cor conforme a faixa", () => {
    const { rerender } = render(<GameCard game={{ ...ELDEN, rating: 80 }} />);
    expect(screen.getByText("80")).toHaveAttribute("data-tone", "high");
    rerender(<GameCard game={{ ...ELDEN, rating: 60 }} />);
    expect(screen.getByText("60")).toHaveAttribute("data-tone", "mid");
    rerender(<GameCard game={{ ...ELDEN, rating: 40 }} />);
    expect(screen.getByText("40")).toHaveAttribute("data-tone", "low");
  });

  it("mostra o 1º gênero embaixo do nome", () => {
    render(<GameCard game={ELDEN} />);
    expect(screen.getByText("RPG")).toBeInTheDocument();
  });

  it("sem gênero e sem nota não mostra 'undefined' nem 'null', e o nome é truncado", () => {
    const { container } = render(<GameCard game={{ ...ELDEN, genres: [], rating: null, year: null }} />);
    expect(container.textContent).not.toMatch(/undefined|null/);
    expect(screen.getByText("Elden Ring", { selector: "p" })).toHaveClass("truncate");
  });

  it("com rank mostra o número decorativo e anuncia a posição no link", () => {
    render(<GameCard game={ELDEN} rank={3} />);
    expect(screen.getByText("3")).toHaveAttribute("aria-hidden", "true");
    expect(screen.getByRole("link").getAttribute("aria-label")).toMatch(/^3º lugar:/);
  });
});

describe("GameRow", () => {
  it("sem jogos não renderiza nada", () => {
    const { container } = render(<GameRow title="Em alta agora" games={[]} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("mostra o título e os cards", () => {
    render(<GameRow title="Em alta agora" games={[ELDEN]} />);
    expect(screen.getByRole("heading", { name: "Em alta agora" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Elden Ring/ })).toBeInTheDocument();
  });
});
