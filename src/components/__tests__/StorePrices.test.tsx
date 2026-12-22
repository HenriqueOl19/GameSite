import { render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { StoreLinks } from "../StoreLinks";

const price = (store: string, label: string, final: number, initial = final, extra = {}) => ({
  store, label, url: `https://loja/${store}`, final, initial, discountPercent: initial > final ? Math.round((1 - final / initial) * 100) : 0, free: false, ...extra,
});

const stub = (body: unknown, ok = true) =>
  vi.stubGlobal("fetch", vi.fn(async () => ({ ok, json: async () => body })));

afterEach(() => {
  vi.unstubAllGlobals();
});

const renderLinks = () =>
  render(
    <StoreLinks
      slug="elden-ring"
      stores={[
        { store: "steam", label: "Steam", url: "https://store.steampowered.com/app/1" },
        { store: "playstation", label: "PlayStation Store", url: "https://store.playstation.com/pt-br/concept/1" },
      ]}
      officialLinks={[]}
    />,
  );

describe("preços em Onde comprar", () => {
  it("mostra preço, desconto, preço antigo e o menor preço", async () => {
    stub({ prices: [price("steam", "Steam", 17842, 27450), price("playstation", "PlayStation Store", 19493, 29990)] });
    renderLinks();
    expect(fetch).toHaveBeenCalledWith("/api/precos?jogo=elden-ring");
    const steam = await screen.findByTestId("price-steam");
    expect(steam).toHaveTextContent(/R\$\s178,42/);
    expect(steam).toHaveTextContent("-35%");
    expect(within(steam).getByText(/274,50/).tagName).toBe("S");
    expect(steam).toHaveTextContent("Menor preço");
    expect(screen.getByTestId("price-playstation")).not.toHaveTextContent("Menor preço");
    expect(screen.getByText("Preços das lojas brasileiras, atualizados a cada 6 horas. Podem mudar.")).toBeInTheDocument();
  });

  it("loja com preço mas sem link entra como link a mais", async () => {
    stub({ prices: [price("xbox", "Xbox", 5000)] });
    renderLinks();
    expect(await screen.findByRole("link", { name: "Xbox (abre em nova aba)" })).toHaveAttribute("href", "https://loja/xbox");
  });

  it("grátis aparece como 'Grátis'", async () => {
    stub({ prices: [price("steam", "Steam", 0, 0, { free: true })] });
    renderLinks();
    expect(await screen.findByTestId("price-steam")).toHaveTextContent("Grátis");
  });

  it("loja sem preço avisa que não há informação", async () => {
    stub({ prices: [price("steam", "Steam", 17842)] });
    renderLinks();
    await screen.findByTestId("price-steam");
    expect(screen.getByTestId("price-none-playstation")).toHaveTextContent("Sem informação de preço");
    expect(screen.queryByTestId("price-none-steam")).not.toBeInTheDocument();
  });

  it("selos de assinatura", async () => {
    stub({ prices: [price("steam", "Steam", 17842)], subscriptions: ["game-pass", "ps-plus"] });
    renderLinks();
    const list = await screen.findByRole("list", { name: "Assinaturas" });
    expect(list).toHaveTextContent("Incluso no Game Pass");
    expect(list).toHaveTextContent("Incluso no PS Plus Extra");
  });

  it("falha não mostra preço nem a nota", async () => {
    stub({}, false);
    renderLinks();
    await waitFor(() => expect(fetch).toHaveBeenCalled());
    await waitFor(() => expect(screen.queryByTestId("price-loading-steam")).not.toBeInTheDocument());
    expect(screen.queryByTestId("price-steam")).not.toBeInTheDocument();
    expect(screen.queryByText(/Preços das lojas brasileiras/)).not.toBeInTheDocument();
  });

  it("sem slug não busca preços", () => {
    const f = vi.fn();
    vi.stubGlobal("fetch", f);
    render(<StoreLinks stores={[{ store: "steam", label: "Steam", url: "https://s" }]} officialLinks={[]} />);
    expect(f).not.toHaveBeenCalled();
  });
});
