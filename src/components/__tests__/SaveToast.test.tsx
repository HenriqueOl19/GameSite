import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { listStore } from "@/lib/browser/lista";
import { announceSaved } from "@/lib/browser/salvoAviso";
import type { GameSummary } from "@/lib/catalog/types";
import { CardActions } from "../CardActions";
import { SaveToast } from "../SaveToast";

vi.mock("@/lib/browser/nuvem", () => ({ cloud: { saveItem: vi.fn(), removeItem: vi.fn() } }));

const game: GameSummary = { id: 1, slug: "hades", name: "Hades", coverUrl: null, year: 2020, rating: 90, genres: [], platformFamilies: [] };

beforeEach(() => {
  vi.useFakeTimers();
  act(() => listStore.set({}));
});
afterEach(() => vi.useRealTimers());

describe("aviso de jogo salvo", () => {
  it("salvar pelo coração mostra o aviso com o jogo e a seção, e some sozinho", () => {
    render(
      <>
        <CardActions game={game} />
        <SaveToast />
      </>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Salvar Hades na lista" }));
    const aviso = screen.getByRole("status");
    expect(aviso).toHaveTextContent("Jogo salvo");
    expect(aviso).toHaveTextContent("Hades em Quero jogar");
    expect(screen.getByRole("link", { name: "Ver lista" })).toHaveAttribute("href", "/minha-lista");
    act(() => vi.advanceTimersByTime(4000));
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });

  it("um aviso novo substitui o anterior", () => {
    render(<SaveToast />);
    act(() => announceSaved("Hades", "quero"));
    act(() => announceSaved("Celeste", "zerei"));
    expect(screen.getByRole("status")).toHaveTextContent("Celeste em Zerei");
  });
});
