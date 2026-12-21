import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ScoreGauge } from "../ScoreGauge";

describe("ScoreGauge", () => {
  it("arco aberto com a nota, /100, veredito e contagem", () => {
    const { container } = render(<ScoreGauge label="Crítica" value={{ score: 86, count: 4 }} unit={["análise", "análises"]} />);
    expect(screen.getByRole("img", { name: "Crítica: 86 de 100" })).toBeInTheDocument();
    expect(screen.getByText("86")).toBeInTheDocument();
    expect(screen.getByText("/100")).toBeInTheDocument();
    expect(screen.getByText("Bem avaliado")).toBeInTheDocument();
    expect(screen.getByText("4 análises")).toBeInTheDocument();
    // arco de 270°: trilho e valor são paths (não círculos fechados)
    expect(container.querySelectorAll("svg path[data-arc]")).toHaveLength(2);
    expect(container.querySelector("circle")).toBeNull();
  });

  it("sem nota", () => {
    render(<ScoreGauge label="Jogadores" value={null} unit={["avaliação", "avaliações"]} />);
    expect(screen.getByRole("img", { name: "Jogadores: sem nota" })).toBeInTheDocument();
    expect(screen.getByText("Ainda sem nota")).toBeInTheDocument();
  });
});
