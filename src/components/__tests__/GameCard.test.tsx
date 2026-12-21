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
