import { render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { StorePrice } from "@/lib/precos/types";

const getPromocoes = vi.fn();
vi.mock("@/lib/precos/promocoes", () => ({ getPromocoes: () => getPromocoes() }));

const getMyConsoles = vi.fn(async () => [] as string[]);
vi.mock("@/lib/plataformas/consolesServidor", () => ({ getMyConsoles: () => getMyConsoles() }));

import Page from "../page";

const game = (id: number, slug: string, name: string) => ({ id, slug, name, coverUrl: null, year: 2020, rating: 80, genres: [], platformFamilies: [] });
const price = (store: StorePrice["store"], label: string, final: number, initial: number): StorePrice => ({
  store, label, url: "https://x", final, initial, discountPercent: Math.round((1 - final / initial) * 100), free: false,
});

const DEALS = [
  { game: game(1, "rdr2", "Red Dead Redemption 2"), prices: [price("steam", "Steam", 7497, 29990), price("xbox", "Xbox", 14995, 29990)] },
  { game: game(2, "hades--1", "Hades"), prices: [price("playstation", "PlayStation Store", 4499, 8999)] },
];

beforeEach(() => {
  getPromocoes.mockReset();
  getPromocoes.mockResolvedValue(DEALS);
});

const renderPage = async (sp: Record<string, string> = {}) => render(await Page({ searchParams: Promise.resolve(sp) }));

describe("/promocoes", () => {
  it("lista os jogos com a melhor oferta", async () => {
    await renderPage();
    expect(screen.getByRole("heading", { level: 1, name: "Promoções da semana" })).toBeInTheDocument();
    expect(screen.getByText("2 jogos em promoção")).toBeInTheDocument();
    const items = screen.getAllByRole("listitem").filter((li) => li.querySelector("[data-deal]"));
    expect(items).toHaveLength(2);
    const rdr = items[0];
    expect(within(rdr).getByRole("link", { name: /Red Dead Redemption 2/ })).toHaveAttribute("href", "/jogo/rdr2");
    expect(rdr).toHaveTextContent("-75%");
    expect(rdr).toHaveTextContent(/R\$\s74,97/);
    expect(rdr).toHaveTextContent("na Steam");
    expect(rdr).toHaveTextContent("+1 loja");
  });

  it("filtra pela plataforma e mantém a ordem nos links", async () => {
    await renderPage({ plataforma: "xbox", ordem: "preco" });
    expect(screen.getByText("1 jogo em promoção")).toBeInTheDocument();
    expect(screen.getByText(/na Xbox/)).toBeInTheDocument();
    expect(screen.queryByText(/Hades/)).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Menor preço" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Maior desconto" })).toHaveAttribute("href", "/promocoes?plataforma=xbox");
    expect(screen.getByRole("link", { name: /PC/ })).toHaveAttribute("href", "/promocoes?plataforma=pc&ordem=preco");
  });

  it("com consoles escolhidos, mostra só as lojas deles e 'Todas' mantém a escolha na ordem", async () => {
    getMyConsoles.mockResolvedValueOnce(["xbox"]);
    await renderPage();
    expect(screen.getByText("1 jogo em promoção")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Meus consoles" })).toHaveAttribute("aria-current", "page");
    getMyConsoles.mockResolvedValueOnce(["xbox"]);
    await renderPage({ plataforma: "todas" });
    expect(screen.getAllByRole("link", { name: "Menor preço" }).at(-1)).toHaveAttribute("href", "/promocoes?plataforma=todas&ordem=preco");
  });

  it("sem promoções avisa", async () => {
    getPromocoes.mockResolvedValue([]);
    await renderPage();
    expect(screen.getByText("Nenhuma promoção encontrada agora. Volte mais tarde.")).toBeInTheDocument();
  });

  it("plataforma sem promoções avisa", async () => {
    await renderPage({ plataforma: "nintendo" });
    expect(screen.getByText("Nenhuma promoção para essa plataforma agora.")).toBeInTheDocument();
  });
});
