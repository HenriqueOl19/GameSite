import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { RatingPills } from "../RatingPills";

describe("RatingPills", () => {
  it("mostra crítica e jogadores, com cor e contagem", () => {
    render(<RatingPills ratings={{ critics: { score: 97, count: 10 }, players: { score: 93, count: 2388 } }} />);
    expect(screen.getByText("Crítica")).toBeInTheDocument();
    expect(screen.getByText("97")).toHaveAttribute("data-tone", "high");
    expect(screen.getByText("10 análises")).toBeInTheDocument();
    expect(screen.getByText("Jogadores")).toBeInTheDocument();
    expect(screen.getByText("93")).toHaveAttribute("data-tone", "high");
    expect(screen.getByText("2.388 avaliações")).toBeInTheDocument();
  });

  it("singular com 1 avaliação", () => {
    render(<RatingPills ratings={{ critics: { score: 60, count: 1 }, players: { score: 40, count: 1 } }} />);
    expect(screen.getByText("1 análise")).toBeInTheDocument();
    expect(screen.getByText("1 avaliação")).toBeInTheDocument();
    expect(screen.getByText("60")).toHaveAttribute("data-tone", "mid");
    expect(screen.getByText("40")).toHaveAttribute("data-tone", "low");
  });

  it("um lado sem nota some; sem nenhum, nada", () => {
    const { rerender, container } = render(<RatingPills ratings={{ critics: null, players: { score: 93, count: 5 } }} />);
    expect(screen.queryByText("Crítica")).toBeNull();
    rerender(<RatingPills ratings={{ critics: null, players: null }} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("com links, cada nota leva à sua página", () => {
    render(
      <RatingPills
        ratings={{ critics: { score: 97, count: 10 }, players: { score: 93, count: 2388 } }}
        links={{ critics: "/jogo/elden-ring/critica", players: "/jogo/elden-ring/jogadores" }}
      />,
    );
    expect(screen.getByRole("link", { name: /Crítica/ })).toHaveAttribute("href", "/jogo/elden-ring/critica");
    expect(screen.getByRole("link", { name: /Jogadores/ })).toHaveAttribute("href", "/jogo/elden-ring/jogadores");
  });
});
