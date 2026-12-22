import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { GameCard } from "../GameCard";
import type { GameSummary } from "@/lib/catalog/types";

const ELDEN: GameSummary = {
  id: 1,
  slug: "elden-ring",
  name: "Elden Ring",
  coverUrl: "https://images.igdb.com/igdb/image/upload/t_cover_big/co4jni.jpg",
  year: 2022,
  rating: 94,
  genres: ["RPG"],
  platformFamilies: [],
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

  it("o número fica numa coluna própria ao lado da capa (grade), para 1 ou 2 dígitos", () => {
    const g = { id: 1, slug: "x", name: "X", coverUrl: null, year: null, rating: null, genres: [], platformFamilies: [] };
    const { rerender } = render(<GameCard game={g} rank={3} />);
    expect(screen.getByRole("link")).toHaveClass("grid");
    rerender(<GameCard game={g} rank={10} />);
    expect(screen.getByText("10")).toHaveClass("col-start-1");
  });

  it("mostra os ícones das plataformas disponíveis e anuncia quais são", () => {
    const g = { id: 1, slug: "x", name: "X", coverUrl: null, year: null, rating: null, genres: [], platformFamilies: ["pc", "playstation"] as const };
    const { container } = render(<GameCard game={{ ...g, platformFamilies: [...g.platformFamilies] }} />);
    expect(screen.getByRole("link")).toHaveTextContent("Disponível em: PC, PlayStation");
    expect(container.querySelectorAll("[data-platform-icon]")).toHaveLength(2);
  });

  it("sem plataformas conhecidas não mostra a linha de ícones", () => {
    const g = { id: 1, slug: "x", name: "X", coverUrl: null, year: null, rating: null, genres: [], platformFamilies: [] };
    render(<GameCard game={g} />);
    expect(screen.getByRole("link")).not.toHaveTextContent("Disponível em");
  });

  it("no Top 10 o nome acessível também anuncia as plataformas", () => {
    const g = { id: 1, slug: "x", name: "X", coverUrl: null, year: null, rating: null, genres: [], platformFamilies: [] };
    render(<GameCard game={{ ...g, platformFamilies: ["pc", "playstation"] }} rank={3} />);
    expect(screen.getByRole("link", { name: "3º lugar: X. Disponível em: PC, PlayStation" })).toBeInTheDocument();
  });

  it("o número do ranking não fica sobre a capa: vem antes dela, fora da área da imagem", () => {
    const { container } = render(<GameCard game={ELDEN} rank={3} />);
    const number = screen.getByText("3");
    const cover = container.querySelector("img")!.parentElement!;
    expect(number).not.toHaveClass("absolute");
    expect(cover.contains(number)).toBe(false);
    expect(number.compareDocumentPosition(cover) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(cover).toHaveClass("col-start-2");
  });
});
