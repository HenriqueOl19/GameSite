import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const getHomeData = vi.fn();
vi.mock("@/lib/catalog/home", () => ({ getHomeData: () => getHomeData() }));

import ErrorPage from "../error";
import Home from "../page";

const game = (id: number) => ({ id, slug: `j${id}`, name: `Jogo ${id}`, coverUrl: null, year: 2026, rating: null, genres: [], platformFamilies: [] });

beforeEach(() => {
  getHomeData.mockReset();
});

describe("página inicial", () => {
  it("se o ranking em alta falhar, lança erro para o cache manter a última versão boa", async () => {
    getHomeData.mockResolvedValue({ heroes: [], top10: [], styleRows: [], evergreen: [game(1)], friends: [], error: true });
    await expect(Home()).rejects.toThrow();
  });

  it("com dados, mostra o destaque e as fileiras", async () => {
    getHomeData.mockResolvedValue({
      heroes: [{ ...game(1), heroUrl: null }],
      top10: [game(1), game(2)],
      styleRows: [],
      evergreen: [game(3)],
      friends: [game(4)],
      short: [game(6)],
      error: false,
    });
    render(await Home());
    expect(screen.getByRole("heading", { level: 1, name: "Jogos em alta agora" })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Destaques em alta" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "Jogo 1" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Top 10 em alta" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Sempre populares" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Para jogar com amigos" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Curtinhos e bem avaliados" })).toBeInTheDocument();
  });
});

describe("página de erro", () => {
  it("mostra a mensagem amigável em português e permite tentar de novo", () => {
    const retry = vi.fn();
    vi.spyOn(console, "error").mockImplementation(() => {});
    render(<ErrorPage error={new Error("IGDB fora do ar")} retry={retry} />);
    expect(screen.getByText("Não foi possível carregar agora.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Tentar de novo" }));
    expect(retry).toHaveBeenCalled();
  });
});
