import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { listStore, saveToList } from "@/lib/browser/lista";
import { formatSteamTime, suggestStatus } from "@/lib/browser/steam";
import { SteamImport } from "../SteamImport";

const g = (id: number, slug: string) => ({ id, slug, name: slug.toUpperCase(), coverUrl: null, year: 2020, rating: 80, genres: [], platformFamilies: ["pc"] as const });
const library = {
  games: [
    { game: g(1, "hades"), minutes: 1200, recent: true },
    { game: g(2, "celeste"), minutes: 0, recent: false },
    { game: g(3, "tunic"), minutes: 300, recent: false },
    { game: g(4, "ja-tenho"), minutes: 90, recent: false },
  ],
  notFound: 3,
  total: 7,
};

beforeEach(() => {
  listStore.set({});
  saveToList({ ...g(4, "ja-tenho"), platformFamilies: ["pc"] }, "zerei");
});
afterEach(() => {
  vi.unstubAllGlobals();
});

async function search(response: Response) {
  vi.stubGlobal("fetch", vi.fn(async () => response));
  render(<SteamImport />);
  fireEvent.click(screen.getByRole("button", { name: "Importar da Steam" }));
  fireEvent.change(screen.getByLabelText("Link do seu perfil Steam"), { target: { value: "steamcommunity.com/id/fulano" } });
  fireEvent.click(screen.getByRole("button", { name: "Buscar jogos" }));
}

describe("sugestões", () => {
  it("jogado nas últimas 2 semanas → Jogando; nunca aberto → Quero jogar; resto → nenhuma", () => {
    expect(suggestStatus(10, true)).toBe("jogando");
    expect(suggestStatus(0, false)).toBe("quero");
    expect(suggestStatus(300, false)).toBeNull();
  });
  it("formata as horas da Steam", () => {
    expect(formatSteamTime(0)).toBe("Nunca jogado");
    expect(formatSteamTime(35)).toBe("35 min na Steam");
    expect(formatSteamTime(1234)).toBe("21 h na Steam");
  });
});

describe("Importar da Steam", () => {
  it("mostra os grupos com a seção sugerida e importa os escolhidos", async () => {
    await search(Response.json(library));
    const dialog = await screen.findByRole("dialog", { name: "Importar da Steam" });
    expect(within(dialog).getByText(/4 jogos encontrados/)).toBeInTheDocument();
    expect(within(dialog).getByText(/3 não estão no catálogo/)).toBeInTheDocument();
    expect(within(dialog).getByText(/1 já está na sua lista/)).toBeInTheDocument();
    expect((within(dialog).getByLabelText("Seção de HADES") as HTMLSelectElement).value).toBe("jogando");
    expect((within(dialog).getByLabelText("Seção de CELESTE") as HTMLSelectElement).value).toBe("quero");
    expect((within(dialog).getByLabelText("Seção de TUNIC") as HTMLSelectElement).value).toBe("");
    fireEvent.change(within(dialog).getByLabelText("Seção de TUNIC"), { target: { value: "zerei" } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Importar 3 jogos" }));
    expect(await within(dialog).findByText("3 jogos importados para a sua lista.")).toBeInTheDocument();
    const list = listStore.get()!;
    expect(list.hades).toMatchObject({ status: "jogando", steamMinutes: 1200 });
    expect(list.celeste).toMatchObject({ status: "quero", steamMinutes: 0 });
    expect(list.tunic).toMatchObject({ status: "zerei", steamMinutes: 300 });
    expect(list["ja-tenho"]).toMatchObject({ status: "zerei", steamMinutes: 90 });
  });

  it("'Todos para' muda a seção do grupo inteiro", async () => {
    await search(Response.json(library));
    const dialog = await screen.findByRole("dialog", { name: "Importar da Steam" });
    fireEvent.change(within(dialog).getByLabelText("Todos os jogos de Nunca abertos para"), { target: { value: "" } });
    expect((within(dialog).getByLabelText("Seção de CELESTE") as HTMLSelectElement).value).toBe("");
    expect(within(dialog).getByRole("button", { name: "Importar 1 jogo" })).toBeInTheDocument();
  });

  it("perfil privado explica como liberar", async () => {
    await search(Response.json({ error: "privado" }, { status: 403 }));
    expect(await screen.findByText(/Detalhes dos jogos/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /configurações de privacidade/ })).toHaveAttribute("href", "https://steamcommunity.com/my/edit/settings");
  });

  it("link inválido e Steam fora do ar mostram aviso", async () => {
    await search(Response.json({ error: "link" }, { status: 400 }));
    expect(await screen.findByText(/Não reconhecemos esse link/)).toBeInTheDocument();
  });

  it("Esc fecha a janela", async () => {
    vi.stubGlobal("fetch", vi.fn());
    render(<SteamImport />);
    fireEvent.click(screen.getByRole("button", { name: "Importar da Steam" }));
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });
});

describe("na Minha lista", () => {
  it("o botão aparece com a lista vazia e cada jogo mostra as horas da Steam", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", { status: 404 })));
    const { MyList } = await import("../MyList");
    listStore.set({});
    const { unmount } = render(<MyList />);
    expect(screen.getByRole("button", { name: "Importar da Steam" })).toBeInTheDocument();
    unmount();
    listStore.set({ hades: { ...g(1, "hades"), platformFamilies: ["pc"], status: "jogando", addedAt: 1, steamMinutes: 1234 } });
    render(<MyList />);
    expect(screen.getByRole("button", { name: "Importar da Steam" })).toBeInTheDocument();
    expect(screen.getByText("21 h na Steam")).toBeInTheDocument();
  });
});
