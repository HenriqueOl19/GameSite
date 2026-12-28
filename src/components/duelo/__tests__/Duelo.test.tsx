import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { backlogOrder, listStore, type ListItem } from "@/lib/browser/lista";
import { Duelo } from "../Duelo";

vi.mock("@/lib/browser/nuvem", () => ({ cloud: { saveItem: vi.fn(), removeItem: vi.fn() } }));

const item = (id: number, status: ListItem["status"]): ListItem => ({
  id, slug: `j${id}`, name: `Jogo ${id}`, coverUrl: null, year: 2020, rating: 80, genres: [], platformFamilies: [], status, addedAt: id,
});
const seed = (items: ListItem[]) => act(() => listStore.set(Object.fromEntries(items.map((i) => [i.slug, i]))));
const chooseLeft = () => fireEvent.click(screen.getAllByRole("button", { name: /^Escolher / })[0]);

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.999);
});

describe("Duelo de jogos", () => {
  it("entre os zerados, escolhe rodada a rodada até o favorito", () => {
    seed([1, 2, 3, 4].map((i) => item(i, "zerei")).concat(item(9, "quero")));
    render(<Duelo />);
    expect(screen.getByRole("heading", { name: "Semifinal" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Escolher Jogo 9" })).toBeNull();
    chooseLeft();
    chooseLeft();
    expect(screen.getByRole("heading", { name: "Final" })).toBeInTheDocument();
    fireEvent.keyDown(window, { key: "ArrowLeft" });
    expect(screen.getByRole("heading", { name: /Seu favorito: Jogo \d/ })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Duelar de novo" }));
    expect(screen.getByRole("heading", { name: "Semifinal" })).toBeInTheDocument();
  });

  it("'Qual jogar agora?' usa a fila e o vencedor pode ir para o topo", () => {
    seed([1, 2, 3].map((i) => item(i, "quero")));
    render(<Duelo />);
    fireEvent.click(screen.getByRole("button", { name: "Qual jogar agora?" }));
    for (let i = 0; i < 2; i++) fireEvent.click(screen.getAllByRole("button", { name: /^Escolher / })[1]);
    const title = screen.getByRole("heading", { name: /Jogue agora: Jogo \d/ }).textContent!;
    const winner = `j${title.match(/\d+/)![0]}`;
    fireEvent.click(screen.getByRole("button", { name: "Pôr no topo da fila" }));
    expect(backlogOrder(Object.values(listStore.get()!))[0].slug).toBe(winner);
    expect(screen.getByText("Está no topo da sua fila.")).toBeInTheDocument();
  });

  it("'Qual jogar agora?' deixa de fora o jogo que ainda não saiu", () => {
    seed([1, 2].map((i) => item(i, "quero")).concat({ ...item(8, "quero"), year: 2031, releaseDate: Date.UTC(2031, 0, 1) }));
    render(<Duelo />);
    fireEvent.click(screen.getByRole("button", { name: "Qual jogar agora?" }));
    expect(screen.getByText(/pelo menos 3/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Escolher Jogo 8" })).toBeNull();
  });

  it("com poucos jogos, explica o que falta", () => {
    seed([item(1, "zerei"), item(2, "zerei")]);
    render(<Duelo />);
    expect(screen.getByText(/Marque pelo menos 3 jogos como Zerei/)).toBeInTheDocument();
  });
});
