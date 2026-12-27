import { act, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { listStore, type ListItem } from "@/lib/browser/lista";
import { ContinueNote } from "../revista/ContinueNote";

const item = (slug: string, name: string, extra: Partial<ListItem>): ListItem => ({
  id: slug.length, slug, name, coverUrl: null, year: 2020, rating: 91, genres: [], platformFamilies: [], status: "quero", addedAt: 1, ...extra,
});

beforeEach(() => {
  act(() => listStore.set({}));
  vi.stubGlobal("fetch", vi.fn(async (url: string) => (url.startsWith("/api/tempos") ? Response.json({ tempos: { 5: 30 * 3600 } }) : new Response("{}", { status: 404 }))));
});
afterEach(() => vi.unstubAllGlobals());

describe("recado do Cris na home", () => {
  it("sem lista: boas-vindas e convite para a lista", () => {
    render(<ContinueNote />);
    expect(screen.getByText("Oi, eu sou o Cris! Salve jogos com o ♡ e eu guardo seu progresso.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Abrir minha lista" })).toHaveAttribute("href", "/minha-lista");
  });

  it("jogando: onde parou, horas e quanto falta", async () => {
    act(() =>
      listStore.set({
        a: item("antigo", "Antigo", { status: "jogando", addedAt: 1 }),
        b: item("hades", "Hades", { status: "jogando", addedAt: 5, steamMinutes: 25 * 60 }),
      }),
    );
    render(<ContinueNote />);
    await waitFor(() =>
      expect(screen.getByText("Hades").closest("p")).toHaveTextContent("Você parou em Hades. 25 h jogadas, faltam umas 5 h para a história."),
    );
    expect(screen.getByRole("link", { name: "Continuar de onde parei" })).toHaveAttribute("href", "/jogo/hades");
  });

  it("só a fila: sugere o próximo", () => {
    act(() => listStore.set({ a: item("segundo", "Segundo", { position: 2 }), b: item("primeiro", "Primeiro", { position: 1 }) }));
    render(<ContinueNote />);
    expect(screen.getByText("Primeiro").closest("p")).toHaveTextContent("Que tal começar Primeiro? É o próximo da sua fila.");
    expect(screen.getByRole("link", { name: "Ver o jogo" })).toHaveAttribute("href", "/jogo/primeiro");
  });
});
