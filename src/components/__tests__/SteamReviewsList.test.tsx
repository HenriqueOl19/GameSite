import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { SteamReviewsList } from "../SteamReviews";

const data = {
  summary: { label: "Muito positivas", percentPositive: 92, total: 48913 },
  reviews: [
    { id: "1", text: "Obra-prima.\nJoguem!", recommended: true, hours: 312, createdAt: 1645997612, helpful: 541, url: "https://steamcommunity.com/profiles/7/recommended/1/" },
    { id: "2", text: "Difícil demais.", recommended: false, hours: 1, createdAt: 1700000000, helpful: 1, url: null },
  ],
};

describe("SteamReviewsList", () => {
  it("resumo, cards e links para a Steam", () => {
    render(<SteamReviewsList data={data} allUrl="https://store.steampowered.com/app/1#app_reviews_hash" />);
    const section = screen.getByRole("region", { name: "O que os jogadores dizem na Steam" });
    expect(within(section).getByText("Muito positivas")).toBeInTheDocument();
    expect(within(section).getByText("92% recomendam")).toBeInTheDocument();
    expect(within(section).getByText("48.913 avaliações em português")).toBeInTheDocument();
    const cards = within(section).getAllByRole("article");
    expect(cards).toHaveLength(2);
    expect(within(cards[0]).getByText("Recomenda")).toBeInTheDocument();
    expect(within(cards[0]).getByText("312 h jogadas")).toBeInTheDocument();
    expect(within(cards[0]).getByText("27 de fevereiro de 2022")).toBeInTheDocument();
    expect(within(cards[0]).getByText("541 pessoas acharam útil")).toBeInTheDocument();
    expect(within(cards[0]).getByRole("link", { name: "Ver na Steam (abre em nova aba)" })).toHaveAttribute("target", "_blank");
    expect(within(cards[1]).getByText("Não recomenda")).toBeInTheDocument();
    expect(within(cards[1]).getByText("1 h jogada")).toBeInTheDocument();
    expect(within(cards[1]).getByText("1 pessoa achou útil")).toBeInTheDocument();
    expect(within(cards[1]).queryByRole("link")).toBeNull();
    expect(within(section).getByRole("link", { name: "Ver todas as avaliações na Steam (abre em nova aba)" })).toHaveAttribute(
      "href",
      "https://store.steampowered.com/app/1#app_reviews_hash",
    );
  });
});
