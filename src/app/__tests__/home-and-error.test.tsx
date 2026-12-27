import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const getHomeData = vi.fn();
vi.mock("@/lib/catalog/home", () => ({ getHomeData: () => getHomeData() }));
const getJogo = vi.fn();
const getEmBreve = vi.fn();
vi.mock("@/lib/catalog/catalog", async (orig) => ({ ...(await orig<object>()), getJogo: (s: string) => getJogo(s), getEmBreve: () => getEmBreve() }));
const getPromocoes = vi.fn();
vi.mock("@/lib/precos/promocoes", async (orig) => ({ ...(await orig<object>()), getPromocoes: () => getPromocoes() }));
vi.mock("@/components/comecar/ComecarRedirect", () => ({ ComecarRedirect: () => null }));
vi.mock("@/lib/translate/deepl", () => ({ traduzirResumo: async (t: string) => ({ text: `PT ${t}`, translated: true }) }));

import ErrorPage from "../error";
import Home from "../page";

const game = (id: number) => ({ id, slug: `j${id}`, name: `Jogo ${id}`, coverUrl: null, year: 2026, rating: null, genres: [], platformFamilies: [] });

beforeEach(() => {
  getHomeData.mockReset();
  getJogo.mockReset().mockResolvedValue(null);
  getEmBreve.mockReset().mockResolvedValue([]);
  getPromocoes.mockReset().mockResolvedValue([]);
});

describe("página inicial", () => {
  it("se o ranking em alta falhar, lança erro para o cache manter a última versão boa", async () => {
    getHomeData.mockResolvedValue({ heroes: [], top10: [], styleRows: [], evergreen: [game(1)], friends: [], error: true });
    await expect(Home()).rejects.toThrow();
  });

  it("com dados, monta a edição: jogo da semana, ranking, promoções e fileiras", async () => {
    getHomeData.mockResolvedValue({
      heroes: [{ ...game(1), heroUrl: null }],
      top10: [{ ...game(1), rating: 80 }, { ...game(2), rating: 95 }, game(3)],
      styleRows: [],
      evergreen: [game(3)],
      friends: [game(4)],
      short: [game(6)],
      error: false,
    });
    getJogo.mockResolvedValue({ summary: "A great game.", heroUrl: null, timeToBeat: { hastily: null, normally: 20 * 3600, completely: null, count: 3 }, screenshots: [] });
    getPromocoes.mockResolvedValue([
      { game: game(7), prices: [{ store: "steam", label: "Steam", final: 1839, initial: 4599, discountPercent: 60, free: false, url: "https://x" }] },
    ]);
    render(await Home());
    expect(screen.getByRole("heading", { level: 1, name: "Jogos em alta agora" })).toBeInTheDocument();
    expect(screen.getByText(/^Edição \d+$/)).toBeInTheDocument();
    const destaque = screen.getByRole("region", { name: "Jogo da semana" });
    expect(within(destaque).getByRole("heading", { level: 2, name: "Jogo 2" })).toBeInTheDocument();
    expect(within(destaque).getByText("PT A great game.")).toBeInTheDocument();
    expect(within(destaque).getByRole("link", { name: "Ver o jogo" })).toHaveAttribute("href", "/jogo/j2");
    const ranking = screen.getByRole("region", { name: "Em alta agora" });
    expect(within(ranking).getAllByRole("link").map((a) => a.getAttribute("href"))).toEqual(["/em-alta", "/jogo/j1", "/jogo/j2", "/jogo/j3"]);
    const promo = screen.getByRole("region", { name: "Promoções que valem a pena" });
    expect(within(promo).getByRole("row", { name: /Jogo 7.*Steam.*60%.*18,39/ })).toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Destaques em alta" })).not.toBeInTheDocument();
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
