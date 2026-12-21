import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const getEmAlta = vi.fn();
vi.mock("@/lib/catalog/catalog", () => ({ getEmAlta: (n: number) => getEmAlta(n) }));

import Page from "../page";
import Loading from "../loading";

const game = (id: number) => ({ id, slug: `j${id}`, name: `Jogo ${id}`, coverUrl: null, heroUrl: null, year: 2026, rating: null, genres: [], platformFamilies: [] });

beforeEach(() => {
  getEmAlta.mockReset();
});

describe("/em-alta", () => {
  it("título, frase e cards numerados", async () => {
    getEmAlta.mockResolvedValue([game(1), game(2), game(3)]);
    render(await Page());
    expect(getEmAlta).toHaveBeenCalledWith(50);
    expect(screen.getByRole("heading", { level: 1, name: "Em alta agora" })).toBeInTheDocument();
    expect(screen.getByText("Os jogos lançados nos últimos 12 meses que mais gente está jogando agora.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /^1º lugar: Jogo 1/ })).toHaveAttribute("href", "/jogo/j1");
    expect(screen.getByRole("link", { name: /^3º lugar: Jogo 3/ })).toBeInTheDocument();
  });

  it("se o IGDB falhar, cai na página de erro", async () => {
    getEmAlta.mockRejectedValue(new Error("fora do ar"));
    await expect(Page()).rejects.toThrow();
  });

  it("carregando tem um aviso só", () => {
    render(<Loading />);
    expect(screen.getAllByRole("status")).toHaveLength(1);
    expect(screen.getByRole("status", { name: "Carregando" })).toBeInTheDocument();
  });
});
