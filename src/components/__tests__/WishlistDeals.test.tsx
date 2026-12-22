import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { listStore, saveToList, type ListStatus } from "@/lib/browser/lista";
import { bestDeal } from "@/lib/browser/promocoesDesejos";
import type { GameSummary } from "@/lib/catalog/types";
import type { StorePrice } from "@/lib/precos/types";
import { MyList } from "../MyList";
import { WishlistDealBadge, WishlistDealsBanner } from "../WishlistDeals";

vi.mock("next/navigation", () => ({ usePathname: () => "/" }));

const game = (slug: string): GameSummary => ({ id: slug.length, slug, name: slug.toUpperCase(), coverUrl: null, year: 2020, rating: 80, genres: [], platformFamilies: [] });
const price = (store: StorePrice["store"], label: string, final: number, initial: number): StorePrice => ({
  store, label, url: "https://x", final, initial, discountPercent: initial > final ? Math.round((1 - final / initial) * 100) : 0, free: false,
});

/** Preços por slug; a rota é /api/precos?jogo=slug. */
function stubPrices(bySlug: Record<string, StorePrice[]>) {
  const f = vi.fn(async (url: string) => {
    const slug = new URL(url, "http://x").searchParams.get("jogo")!;
    return { ok: true, json: async () => ({ prices: bySlug[slug] ?? [] }) };
  });
  vi.stubGlobal("fetch", f);
  return f;
}

const save = (slug: string, status: ListStatus) => saveToList(game(slug), status);

beforeEach(() => {
  listStore.set({});
  sessionStorage.clear();
});
afterEach(() => {
  vi.unstubAllGlobals();
});

describe("bestDeal", () => {
  it("o maior desconto; sem desconto, nada", () => {
    expect(bestDeal([price("steam", "Steam", 5000, 10000), price("xbox", "Xbox", 2500, 10000)])?.store).toBe("xbox");
    expect(bestDeal([price("steam", "Steam", 5000, 5000)])).toBeNull();
    expect(bestDeal([])).toBeNull();
  });
});

describe("aviso de promoção da lista de desejos", () => {
  it("conta só os desejos em promoção e leva à seção", async () => {
    const f = stubPrices({ "d1-hades": [price("steam", "Steam", 2500, 10000)], "d1-celeste": [price("gog", "GOG", 3000, 3000)] });
    save("d1-hades", "desejo");
    save("d1-celeste", "desejo");
    save("d1-zelda", "quero");
    render(<WishlistDealsBanner />);
    const banner = await screen.findByRole("status");
    expect(banner).toHaveTextContent("1 jogo da sua lista de desejos está em promoção.");
    expect(within(banner).getByRole("link", { name: "Ver promoções da lista de desejos" })).toHaveAttribute("href", "/minha-lista#lista-desejo");
    expect(f.mock.calls.map((c) => c[0])).not.toContain("/api/precos?jogo=d1-zelda");
  });

  it("fechar esconde o aviso nesta sessão", async () => {
    stubPrices({ "d2-hades": [price("steam", "Steam", 2500, 10000)], "d2-dead": [price("xbox", "Xbox", 1000, 4000)] });
    save("d2-hades", "desejo");
    save("d2-dead", "desejo");
    const { unmount } = render(<WishlistDealsBanner />);
    expect(await screen.findByRole("status")).toHaveTextContent("2 jogos da sua lista de desejos estão em promoção.");
    fireEvent.click(screen.getByRole("button", { name: "Fechar aviso" }));
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    unmount();
    render(<WishlistDealsBanner />);
    await new Promise((r) => setTimeout(r, 20));
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("sem lista de desejos não busca nada", async () => {
    const f = stubPrices({});
    save("d3-hades", "zerei");
    render(<WishlistDealsBanner />);
    await new Promise((r) => setTimeout(r, 20));
    expect(f).not.toHaveBeenCalled();
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("selo no menu", async () => {
    stubPrices({ "d4-hades": [price("steam", "Steam", 2500, 10000)] });
    save("d4-hades", "desejo");
    render(<WishlistDealBadge />);
    expect(await screen.findByText(", 1 em promoção")).toBeInTheDocument();
  });

  it("na Minha lista, o jogo em promoção mostra o desconto e a loja", async () => {
    stubPrices({ "d5-hades": [price("steam", "Steam", 7497, 29990)] });
    save("d5-hades", "desejo");
    render(<MyList />);
    const desejos = screen.getByRole("region", { name: "Lista de desejos" });
    await waitFor(() => expect(within(desejos).getByText("-75%")).toBeInTheDocument());
    expect(desejos).toHaveTextContent(/R\$\s74,97 na Steam/);
  });
});
