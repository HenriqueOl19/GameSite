import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { listStore, type ListItem } from "@/lib/browser/lista";
import { Recap } from "../Recap";

const at = (y: number, m: number) => new Date(y, m - 1, 15, 12).getTime();
const item = (id: number, slug: string, finishedAt: number, over: Partial<ListItem> = {}): ListItem => ({
  id, slug, name: slug.toUpperCase(), coverUrl: null, year: 2020, rating: 80, genres: ["RPG"], platformFamilies: ["pc"], status: "zerei", addedAt: 1, finishedAt, ...over,
});

beforeEach(() => {
  listStore.set({
    a: item(1, "a", at(2026, 3)),
    b: item(2, "b", at(2026, 3), { genres: ["Ação"] }),
    c: item(3, "c", at(2025, 6)),
    d: item(4, "d", at(2026, 1), { status: "quero" }),
  });
  vi.stubGlobal("fetch", vi.fn(async () => Response.json({ tempos: { 1: 10 * 3600, 2: 5 * 3600 } })));
});
afterEach(() => {
  vi.unstubAllGlobals();
});

describe("Retrospectiva", () => {
  it("mostra os jogos zerados no ano, horas, estilo favorito e mês mais forte", async () => {
    render(<Recap currentYear={2026} />);
    expect(screen.getByRole("heading", { level: 2, name: /2026/ })).toBeInTheDocument();
    expect(screen.getByText("2 jogos zerados")).toBeInTheDocument();
    expect(await screen.findByText("~15 h")).toBeInTheDocument();
    expect(screen.getByText("RPG")).toBeInTheDocument();
    expect(screen.getByText("Março")).toBeInTheDocument();
    const covers = within(screen.getByRole("region", { name: "Jogos zerados em 2026" })).getAllByRole("link");
    expect(covers).toHaveLength(2);
  });

  it("o seletor troca o ano", () => {
    render(<Recap currentYear={2026} />);
    fireEvent.change(screen.getByLabelText("Ano"), { target: { value: "2025" } });
    expect(screen.getByText("1 jogo zerado")).toBeInTheDocument();
  });

  it("ano sem jogos zerados convida a marcar Zerei", () => {
    listStore.set({});
    render(<Recap currentYear={2026} />);
    expect(screen.getByText(/Nenhum jogo zerado em 2026/)).toBeInTheDocument();
  });

  it("Compartilhar copia um resumo quando não há menu de compartilhar", async () => {
    const writeText = vi.fn<(text: string) => Promise<void>>(async () => {});
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    render(<Recap currentYear={2026} />);
    fireEvent.click(screen.getByRole("button", { name: /Compartilhar/ }));
    expect(await screen.findByText("Resumo copiado!")).toBeInTheDocument();
    expect(writeText.mock.calls[0][0]).toMatch(/Em 2026 eu zerei 2 jogos/);
  });
});

describe("imagem para o story", () => {
  it("abre a prévia da imagem vertical com os dados do ano escolhido", async () => {
    render(<Recap currentYear={2026} />);
    await screen.findByText("~15 h");
    fireEvent.click(screen.getByRole("button", { name: "Imagem para o story" }));
    const dialog = screen.getByRole("dialog");
    const src = within(dialog).getByRole("img", { name: /retrospectiva/ }).getAttribute("src") ?? "";
    expect(src).toMatch(/^\/api\/og\/retrospectiva\?/);
    const q = new URLSearchParams(src.split("?")[1]);
    expect(q.get("ano")).toBe("2026");
    expect(q.get("z")).toBe("2");
    expect(q.get("h")).toBe("15");
    expect(q.get("m")).toBe("3");
  });

  it("ano sem zerados não mostra o botão", () => {
    listStore.set({});
    render(<Recap currentYear={2026} />);
    expect(screen.queryByRole("button", { name: "Imagem para o story" })).toBeNull();
  });
});

describe("link na Minha lista", () => {
  it("a Minha lista leva à retrospectiva", async () => {
    const { MyList } = await import("../MyList");
    render(<MyList />);
    expect(screen.getByRole("link", { name: "Minha retrospectiva" })).toHaveAttribute("href", "/minha-lista/retrospectiva");
  });
});

describe("horas da Steam na retrospectiva", () => {
  it("com horas da Steam, mostra Horas jogadas e de onde vêm", async () => {
    listStore.set({ a: item(1, "a", at(2026, 3), { steamMinutes: 1200 }), b: item(2, "b", at(2026, 4)) });
    render(<Recap currentYear={2026} />);
    expect(screen.getByText("Horas jogadas")).toBeInTheDocument();
    expect(await screen.findByText("~25 h")).toBeInTheDocument();
    expect(screen.getByText("1 pela Steam, 1 pelo tempo médio")).toBeInTheDocument();
  });
});
