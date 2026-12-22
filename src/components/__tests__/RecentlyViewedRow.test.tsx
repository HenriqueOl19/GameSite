import { fireEvent, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { beforeEach, describe, expect, it } from "vitest";
import { clearRecent, recordView } from "@/lib/browser/vistos";
import type { GameSummary } from "@/lib/catalog/types";
import { RecordView } from "../RecordView";
import { RecentlyViewedRow } from "../RecentlyViewedRow";

const game = (n: number): GameSummary => ({ id: n, slug: `j${n}`, name: `Jogo ${n}`, coverUrl: null, year: 2020, rating: 80, genres: [], platformFamilies: [] });

beforeEach(() => {
  clearRecent();
});

describe("RecentlyViewedRow", () => {
  it("vazia não aparece", () => {
    const { container } = render(<RecentlyViewedRow />);
    expect(container).toBeEmptyDOMElement();
  });

  it("no servidor não aparece, mesmo com jogos", () => {
    recordView(game(1));
    expect(renderToString(<RecentlyViewedRow />)).toBe("");
  });

  it("com jogos mostra a fileira e 'Limpar' esvazia", () => {
    recordView(game(1));
    recordView(game(2));
    render(<RecentlyViewedRow />);
    expect(screen.getByRole("heading", { name: "Vistos recentemente" })).toBeInTheDocument();
    expect(screen.getAllByRole("link").map((a) => a.getAttribute("href"))).toEqual(["/jogo/j2", "/jogo/j1"]);
    fireEvent.click(screen.getByRole("button", { name: "Limpar vistos recentemente" }));
    expect(screen.queryByRole("heading", { name: "Vistos recentemente" })).not.toBeInTheDocument();
  });
});

describe("RecordView", () => {
  it("registra a visita ao montar", () => {
    render(<RecordView game={game(7)} />);
    render(<RecentlyViewedRow />);
    expect(screen.getByRole("link", { name: /Jogo 7/ })).toHaveAttribute("href", "/jogo/j7");
  });
});
