import { render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const getEmAlta = vi.fn();
vi.mock("@/lib/catalog/catalog", () => ({
  getEmAlta: (n: number, now: unknown, p: unknown) => getEmAlta(n, now, p),
}));

const getMyConsoles = vi.fn(async () => [] as string[]);
vi.mock("@/lib/plataformas/consolesServidor", () => ({ getMyConsoles: () => getMyConsoles() }));

import Page from "../page";
import Loading from "../loading";

const game = (id: number) => ({ id, slug: `j${id}`, name: `Jogo ${id}`, coverUrl: null, heroUrl: null, year: 2026, rating: null, genres: [], platformFamilies: [] });

beforeEach(() => {
  getEmAlta.mockReset();
  getMyConsoles.mockResolvedValue([]);
});

describe("/em-alta", () => {
  it("título, frase e cards numerados", async () => {
    getEmAlta.mockResolvedValue([game(1), game(2), game(3)]);
    render(await Page({ searchParams: Promise.resolve({}) }));
    expect(getEmAlta).toHaveBeenCalledWith(50, undefined, []);
    expect(screen.getByRole("heading", { level: 1, name: "Em alta agora" })).toBeInTheDocument();
    expect(screen.getByText("Os jogos lançados nos últimos 12 meses que mais gente está jogando agora.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /^1º lugar: Jogo 1/ })).toHaveAttribute("href", "/jogo/j1");
    expect(screen.getByRole("link", { name: /^3º lugar: Jogo 3/ })).toBeInTheDocument();
  });

  it("só as 2 primeiras capas têm prioridade de carregamento", async () => {
    const comCapa = (id: number) => ({ ...game(id), coverUrl: `https://images.igdb.com/igdb/image/upload/t_cover_big/c${id}.jpg` });
    getEmAlta.mockResolvedValue([comCapa(1), comCapa(2), comCapa(3), comCapa(4)]);
    const { container } = render(await Page({ searchParams: Promise.resolve({}) }));
    const imgs = Array.from(container.querySelectorAll("ol img"));
    expect(imgs).toHaveLength(4);
    expect(imgs.map((img) => img.getAttribute("fetchpriority"))).toEqual(["high", "high", null, null]);
    expect(imgs.map((img) => img.getAttribute("loading"))).toEqual(["eager", "eager", "lazy", "lazy"]);
  });

  it("se o IGDB falhar, cai na página de erro", async () => {
    getEmAlta.mockRejectedValue(new Error("fora do ar"));
    await expect(Page({ searchParams: Promise.resolve({}) })).rejects.toThrow();
  });

  it("carregando tem um aviso só", () => {
    render(<Loading />);
    expect(screen.getAllByRole("status")).toHaveLength(1);
    expect(screen.getByRole("status", { name: "Carregando" })).toBeInTheDocument();
  });

  it("filtro por plataforma: links, destaque e consulta filtrada", async () => {
    getEmAlta.mockResolvedValue([game(1)]);
    render(await Page({ searchParams: Promise.resolve({ plataforma: "playstation" }) }));
    expect(getEmAlta).toHaveBeenCalledWith(50, undefined, ["playstation"]);
    const nav = screen.getByRole("navigation", { name: "Filtrar por plataforma" });
    expect(within(nav).getByRole("link", { name: "PlayStation" })).toHaveAttribute("aria-current", "page");
    expect(within(nav).getByRole("link", { name: "Todas" })).toHaveAttribute("href", "/em-alta");
    expect(within(nav).getByRole("link", { name: "Celular" })).toHaveAttribute("href", "/em-alta?plataforma=celular");
  });

  it("plataforma desconhecida mostra todas", async () => {
    getEmAlta.mockResolvedValue([game(1)]);
    render(await Page({ searchParams: Promise.resolve({ plataforma: "atari" }) }));
    expect(getEmAlta).toHaveBeenCalledWith(50, undefined, []);
    expect(screen.getByRole("link", { name: "Todas" })).toHaveAttribute("aria-current", "page");
  });

  it("com consoles escolhidos, mostra só jogos deles por padrão", async () => {
    getMyConsoles.mockResolvedValue(["playstation", "nintendo"]);
    getEmAlta.mockResolvedValue([game(1)]);
    render(await Page({ searchParams: Promise.resolve({}) }));
    expect(getEmAlta).toHaveBeenCalledWith(50, undefined, ["playstation", "nintendo"]);
    expect(screen.getByRole("link", { name: "Meus consoles" })).toHaveAttribute("aria-current", "page");
  });

  it("com consoles escolhidos, ?plataforma=todas mostra tudo", async () => {
    getMyConsoles.mockResolvedValue(["playstation"]);
    getEmAlta.mockResolvedValue([game(1)]);
    render(await Page({ searchParams: Promise.resolve({ plataforma: "todas" }) }));
    expect(getEmAlta).toHaveBeenCalledWith(50, undefined, []);
  });

  it("filtro sem jogos avisa", async () => {
    getEmAlta.mockResolvedValue([]);
    render(await Page({ searchParams: Promise.resolve({ plataforma: "nintendo" }) }));
    expect(screen.getByText("Nenhum jogo por aqui agora.")).toBeInTheDocument();
  });
});
