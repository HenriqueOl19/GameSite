import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MenorPreco } from "../MenorPreco";

const price = (store: string, label: string, final: number, discountPercent = 0, free = false) => ({ store, label, url: "https://x", final, initial: final, discountPercent, free });
const stub = (body: unknown, ok = true) => vi.stubGlobal("fetch", vi.fn(async () => (ok ? Response.json(body) : new Response("", { status: 500 }))));
afterEach(() => vi.unstubAllGlobals());

describe("menor preço de hoje", () => {
  it("mostra a loja mais barata, com o desconto", async () => {
    stub({ prices: [price("steam", "Steam", 4990), price("gog", "GOG", 2990, 50)] });
    render(<MenorPreco slug="hades" />);
    expect(await screen.findByText(/Hoje a partir de/)).toHaveTextContent("Hoje a partir de R$ 29,90 na GOG (-50%)");
  });

  it("grátis", async () => {
    stub({ prices: [price("steam", "Steam", 0, 0, true)] });
    render(<MenorPreco slug="x" />);
    expect(await screen.findByText("Grátis na Steam")).toBeInTheDocument();
  });

  it("sem preço ou com erro, não mostra nada", async () => {
    stub({}, false);
    const { container } = render(<MenorPreco slug="x" />);
    await vi.waitFor(() => expect(fetch).toHaveBeenCalled());
    await new Promise((r) => setTimeout(r, 0));
    expect(container).toBeEmptyDOMElement();
  });
});
