import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { listStore, type ListItem } from "@/lib/browser/lista";
import type { GameSummary } from "@/lib/catalog/types";
import { ListData } from "../ListData";

const game = (id: number, name: string): GameSummary => ({ id, slug: name.toLowerCase().replace(/\W+/g, "-"), name, coverUrl: null, year: 2020, rating: 80, genres: [], platformFamilies: ["pc"] });
const saved = (g: GameSummary, status: ListItem["status"]): ListItem => ({ ...g, status, addedAt: 1 });
const CATALOG: Record<string, GameSummary[]> = { Hades: [game(1, "Hades")], Celeste: [game(2, "Celeste")], Silksong: [game(3, "Hollow Knight: Silksong")], Xyzzy: [] };

beforeEach(() => {
  listStore.set({ celeste: saved(game(2, "Celeste"), "zerei") });
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) => Response.json({ games: CATALOG[new URL(url, "http://x").searchParams.get("q") ?? ""] ?? [], styles: [] })),
  );
});
afterEach(() => vi.unstubAllGlobals());

describe("baixar meus dados", () => {
  it("baixa a planilha e o JSON com a lista do navegador", () => {
    const created: Blob[] = [];
    Object.assign(URL, { createObjectURL: vi.fn((b: Blob) => (created.push(b), "blob:x")), revokeObjectURL: vi.fn() });
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    render(<ListData />);
    fireEvent.click(screen.getByRole("button", { name: /Baixar planilha/ }));
    fireEvent.click(screen.getByRole("button", { name: /Baixar JSON/ }));
    expect(click).toHaveBeenCalledTimes(2);
    expect(created.map((b) => b.type)).toEqual(["text/csv;charset=utf-8", "application/json"]);
  });
});

describe("importar lista", () => {
  it("procura os nomes, mostra o que achou e adiciona os escolhidos", async () => {
    render(<ListData />);
    fireEvent.change(screen.getByLabelText(/Nomes dos jogos/), { target: { value: "Hades\nCeleste\nSilksong\nXyzzy" } });
    fireEvent.change(screen.getByLabelText("Salvar como"), { target: { value: "zerei" } });
    fireEvent.click(screen.getByRole("button", { name: "Procurar jogos" }));

    const review = await screen.findByRole("region", { name: "Jogos encontrados" });
    expect(within(review).getByText("Hades")).toBeInTheDocument();
    expect(within(review).getByText("Hollow Knight: Silksong")).toBeInTheDocument();
    expect(within(review).getByText(/Você escreveu: Silksong/)).toBeInTheDocument();
    expect(within(review).getByText("Já está na sua lista")).toBeInTheDocument();
    expect(screen.getByText(/Não encontrados \(1\)/)).toBeInTheDocument();
    expect(screen.getByText("Xyzzy")).toBeInTheDocument();

    fireEvent.change(within(review).getByLabelText("Situação de Hollow Knight: Silksong"), { target: { value: "" } });
    fireEvent.click(screen.getByRole("button", { name: "Adicionar 1 jogo" }));
    expect(await screen.findByText(/1 jogo adicionado/)).toBeInTheDocument();
    const list = listStore.get() ?? {};
    expect(list.hades?.status).toBe("zerei");
    expect(list["hollow-knight-silksong"]).toBeUndefined();
    expect(list.celeste?.status).toBe("zerei");
  });

  it("aceita um arquivo de planilha e usa a coluna de situação", async () => {
    render(<ListData />);
    const file = new File(["Title,Status\nHades,Playing"], "lista.csv", { type: "text/csv" });
    fireEvent.change(screen.getByLabelText(/Ou envie um arquivo/), { target: { files: [file] } });
    await waitFor(() => expect((screen.getByLabelText(/Nomes dos jogos/) as HTMLTextAreaElement).value).toContain("Hades"));
    fireEvent.click(screen.getByRole("button", { name: "Procurar jogos" }));
    const review = await screen.findByRole("region", { name: "Jogos encontrados" });
    expect((within(review).getByLabelText("Situação de Hades") as HTMLSelectElement).value).toBe("jogando");
  });

  it("sem nomes, avisa em vez de procurar", () => {
    render(<ListData />);
    fireEvent.click(screen.getByRole("button", { name: "Procurar jogos" }));
    expect(screen.getByRole("alert").textContent).toMatch(/Cole os nomes/);
    expect(fetch).not.toHaveBeenCalled();
  });
});
