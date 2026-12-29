import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { listStore, type ListItem } from "@/lib/browser/lista";
import { SPIN_STEPS } from "@/lib/lista/roleta";
import { ShelfRoulette } from "../ShelfRoulette";

const item = (id: number, slug: string, name: string): ListItem => ({
  id, slug, name, coverUrl: null, year: 2020, rating: 80, genres: [], platformFamilies: [], status: "quero", addedAt: id,
});
const shelf = [item(1, "hades", "Hades"), item(2, "celeste", "Celeste"), item(3, "ori", "Ori")];

function reducedMotion(on: boolean) {
  vi.stubGlobal("matchMedia", (q: string) => ({ matches: on && q.includes("reduce"), media: q, addEventListener() {}, removeEventListener() {} }));
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(Math, "random").mockReturnValue(0.5); // sorteia o do meio: Celeste
  reducedMotion(false);
  act(() => listStore.set(Object.fromEntries(shelf.map((i) => [i.slug, i]))));
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const spinAll = () => act(() => vi.advanceTimersByTime(20000));

describe("roleta da estante", () => {
  it("só aparece com 2 ou mais jogos na estante", () => {
    const { rerender } = render(<ShelfRoulette items={shelf.slice(0, 1)} />);
    expect(screen.queryByRole("button", { name: "Sortear um jogo" })).toBeNull();
    rerender(<ShelfRoulette items={shelf} />);
    expect(screen.getByRole("button", { name: "Sortear um jogo" })).toBeInTheDocument();
  });

  it("os cartuchos passam, param num jogo e dá para começar a jogar", () => {
    render(<ShelfRoulette items={shelf} />);
    fireEvent.click(screen.getByRole("button", { name: "Sortear um jogo" }));
    const panel = screen.getByRole("region", { name: "Roleta da estante" });
    expect(within(panel).getByRole("status")).toHaveTextContent("Sorteando…");
    expect(within(panel).queryByRole("button", { name: "Começar a jogar" })).toBeNull();
    spinAll();
    expect(within(panel).getByRole("status")).toHaveTextContent("Saiu Celeste!");
    fireEvent.click(within(panel).getByRole("button", { name: "Começar a jogar" }));
    expect(listStore.get()?.celeste.status).toBe("jogando");
  });

  it("sortear de novo não repete o mesmo jogo", () => {
    render(<ShelfRoulette items={shelf} />);
    fireEvent.click(screen.getByRole("button", { name: "Sortear um jogo" }));
    spinAll();
    fireEvent.click(screen.getByRole("button", { name: "Sortear de novo" }));
    spinAll();
    expect(screen.getByRole("status")).not.toHaveTextContent("Saiu Celeste!");
  });

  it("com animação reduzida no sistema, mostra o resultado na hora", () => {
    reducedMotion(true);
    render(<ShelfRoulette items={shelf} />);
    fireEvent.click(screen.getByRole("button", { name: "Sortear um jogo" }));
    expect(screen.getByRole("status")).toHaveTextContent("Saiu Celeste!");
  });

  it("fechar esconde a roleta", () => {
    render(<ShelfRoulette items={shelf} />);
    fireEvent.click(screen.getByRole("button", { name: "Sortear um jogo" }));
    spinAll();
    fireEvent.click(screen.getByRole("button", { name: "Fechar a roleta" }));
    expect(screen.queryByRole("region", { name: "Roleta da estante" })).toBeNull();
    expect(SPIN_STEPS).toBeGreaterThan(1);
  });
});
