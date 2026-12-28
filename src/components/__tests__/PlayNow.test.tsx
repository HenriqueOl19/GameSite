import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { listStore, type ListItem } from "@/lib/browser/lista";
import { PlayNow } from "../PlayNow";

const item = (id: number, over: Partial<ListItem> = {}): ListItem => ({
  id, slug: `j${id}`, name: `Jogo ${id}`, coverUrl: null, year: 2020, rating: 80, genres: ["Quebra-cabeça"], platformFamilies: ["pc"], status: "quero", addedAt: Date.now(), position: id, ...over,
});

beforeEach(() => {
  vi.stubGlobal("fetch", vi.fn(async () => Response.json({ tempos: { 1: 3 * 3600, 2: 50 * 3600, 3: 2 * 3600 } })));
});
afterEach(() => vi.unstubAllGlobals());

describe("O que jogar agora", () => {
  it("abre, sugere da lista, troca de sugestão e começa a jogar", async () => {
    const items = [item(1), item(2), item(3, { genres: ["Tiro"] })];
    listStore.set(Object.fromEntries(items.map((i) => [i.slug, i])));
    render(<PlayNow items={items} />);
    fireEvent.click(screen.getByRole("button", { name: "O que jogar agora?" }));
    fireEvent.click(screen.getByRole("button", { name: "Só hoje" }));
    expect(await screen.findByRole("heading", { name: "Jogo 1" })).toBeInTheDocument();
    expect(screen.getByText("~3 h para zerar")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Outra sugestão" }));
    expect(screen.getByRole("heading", { name: "Jogo 3" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Relaxar" }));
    expect(screen.getByRole("heading", { name: "Jogo 1" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Começar a jogar" }));
    expect(listStore.get()!.j1.status).toBe("jogando");
  });

  it("pausado: sugere retomar", async () => {
    const items = [item(1, { status: "pausado" })];
    listStore.set(Object.fromEntries(items.map((i) => [i.slug, i])));
    render(<PlayNow items={items} />);
    fireEvent.click(screen.getByRole("button", { name: "O que jogar agora?" }));
    expect(await screen.findByText("Você pausou no meio")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Retomar" }));
    expect(listStore.get()!.j1.status).toBe("jogando");
  });

  it("nada combina: convida a mudar a escolha", async () => {
    const items = [item(2)];
    render(<PlayNow items={items} />);
    fireEvent.click(screen.getByRole("button", { name: "O que jogar agora?" }));
    fireEvent.click(screen.getByRole("button", { name: "Só hoje" }));
    expect(await screen.findByText(/Nada na sua lista combina/)).toBeInTheDocument();
  });
});
