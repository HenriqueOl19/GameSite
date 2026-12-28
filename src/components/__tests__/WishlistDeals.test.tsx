import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { listStore, saveToList, setTarget, type ListStatus } from "@/lib/browser/lista";
import { bestDeal, wishlistAlerts } from "@/lib/browser/promocoesDesejos";
import type { GameSummary } from "@/lib/catalog/types";
import type { StorePrice } from "@/lib/precos/types";
import { MyList } from "../MyList";
import { WishlistDealBadge, WishlistDealsBanner } from "../WishlistDeals";

const nav = vi.hoisted(() => ({ path: "/em-alta" }));
vi.mock("next/navigation", () => ({ usePathname: () => nav.path }));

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

describe("wishlistAlerts", () => {
  const item = (slug: string, target?: number) => ({ ...game(slug), status: "desejo" as const, addedAt: 1, target });
  it("com preço-alvo, avisa quando o menor preço chega nele (mesmo sem promoção)", () => {
    const a = wishlistAlerts([item("a", 20000)], { a: [price("steam", "Steam", 19990, 19990), price("xbox", "Xbox", 25000, 25000)] });
    expect(a.a).toMatchObject({ reason: "alvo", price: { store: "steam" } });
  });
  it("com preço-alvo acima do preço de hoje, não avisa mesmo com promoção", () => {
    expect(wishlistAlerts([item("a", 1000)], { a: [price("steam", "Steam", 5000, 10000)] })).toEqual({});
  });
  it("sem preço-alvo, avisa na promoção", () => {
    expect(wishlistAlerts([item("a")], { a: [price("steam", "Steam", 5000, 10000)] }).a).toMatchObject({ reason: "promo" });
    expect(wishlistAlerts([item("a")], {})).toEqual({});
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

  it("na home não aparece: lá o Cris já dá o recado", async () => {
    stubPrices({ "d4-hades": [price("steam", "Steam", 2500, 10000)] });
    save("d4-hades", "desejo");
    nav.path = "/";
    try {
      render(<WishlistDealsBanner />);
      await new Promise((r) => setTimeout(r, 20));
      expect(screen.queryByRole("status")).not.toBeInTheDocument();
    } finally {
      nav.path = "/em-alta";
    }
  });

  it("sem lista de desejos não busca nada", async () => {
    const f = stubPrices({});
    save("d3-hades", "zerei");
    render(<WishlistDealsBanner />);
    await new Promise((r) => setTimeout(r, 20));
    expect(f).not.toHaveBeenCalled();
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("preço-alvo atingido muda o texto do aviso", async () => {
    stubPrices({ "d6-hades": [price("steam", "Steam", 4000, 4000)] });
    save("d6-hades", "desejo");
    setTarget("d6-hades", 5000);
    render(<WishlistDealsBanner />);
    expect(await screen.findByRole("status")).toHaveTextContent("1 jogo da sua lista de desejos chegou ao seu preço-alvo.");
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

  it("na Minha lista: total para comprar a lista de desejos hoje, com a economia", async () => {
    stubPrices({ "t1-hades": [price("steam", "Steam", 7497, 29990), price("gog", "GOG", 9000, 29990)], "t2-celeste": [price("steam", "Steam", 3699, 3699)], "t3-x": [] });
    save("t1-hades", "desejo");
    save("t2-celeste", "desejo");
    save("t3-x", "desejo");
    render(<MyList />);
    const desejos = screen.getByRole("region", { name: "Lista de desejos" });
    await waitFor(() => expect(desejos).toHaveTextContent(/Comprar tudo hoje: R\$\s111,96, na loja mais barata de cada jogo\./));
    expect(desejos).toHaveTextContent(/Economia de R\$\s224,93 com as promoções\./);
    expect(desejos).toHaveTextContent("1 jogo sem preço fica de fora.");
  });

  it("na Minha lista: Quero jogar mostra quanto tempo a fila leva", async () => {
    vi.stubGlobal("fetch", vi.fn(async (url: string) => {
      const u = new URL(url, "http://x");
      if (u.pathname === "/api/tempos") return { ok: true, json: async () => ({ tempos: { 7: 20 * 3600, 8: 40 * 3600 } }) };
      return { ok: true, json: async () => ({ prices: [] }) };
    }));
    saveToList({ ...game("q1"), id: 7 }, "quero");
    saveToList({ ...game("q2"), id: 8 }, "quero");
    render(<MyList />);
    const fila = screen.getByRole("region", { name: "Quero jogar" });
    await waitFor(() => expect(fila).toHaveTextContent("Sua fila leva cerca de 60 h para zerar, umas 5 semanas jogando 2 h por dia."));
  });

  it("na Minha lista: preço de hoje, campo do preço-alvo e aviso 'No seu preço!'", async () => {
    stubPrices({ "d7-hades": [price("steam", "Steam", 29990, 29990)] });
    save("d7-hades", "desejo");
    render(<MyList />);
    const desejos = screen.getByRole("region", { name: "Lista de desejos" });
    await waitFor(() => expect(desejos).toHaveTextContent(/Hoje: R\$\s299,90 na Steam/));
    const field = within(desejos).getByRole("textbox", { name: "Avisar abaixo de (R$) para D7-HADES" });
    fireEvent.change(field, { target: { value: "300" } });
    fireEvent.blur(field);
    expect(listStore.get()?.["d7-hades"]?.target).toBe(30000);
    await waitFor(() => expect(within(desejos).getByText("No seu preço!")).toBeInTheDocument());
    fireEvent.change(field, { target: { value: "abc" } });
    fireEvent.blur(field);
    expect(within(desejos).getByText("Digite um valor, como 49,90")).toBeInTheDocument();
    expect(listStore.get()?.["d7-hades"]?.target).toBe(30000);
  });
});
