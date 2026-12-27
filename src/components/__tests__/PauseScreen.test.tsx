import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { listStore, type ListItem } from "@/lib/browser/lista";
import { PauseScreen } from "../PauseScreen";

const item = (slug: string, name: string, extra: Partial<ListItem>): ListItem => ({
  id: slug.length, slug, name, coverUrl: null, year: 2020, rating: 91, genres: [], platformFamilies: [], status: "quero", addedAt: 1, ...extra,
});

beforeEach(() => {
  act(() => listStore.set({}));
  vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", { status: 404 })));
});
afterEach(() => vi.unstubAllGlobals());

describe("tela de pausa da home", () => {
  it("não repete o menu do topo", () => {
    render(<PauseScreen />);
    expect(screen.queryByRole("navigation")).toBeNull();
    expect(screen.queryByRole("link", { name: "Em alta" })).toBeNull();
  });

  it("sem lista: aparecem os convites", () => {
    render(<PauseScreen />);
    expect(screen.getByRole("link", { name: "Abrir minha lista" })).toHaveAttribute("href", "/minha-lista");
    expect(screen.getByRole("link", { name: "Achar um jogo novo" })).toHaveAttribute("href", "/match");
  });

  it("jogando: arquivo para continuar, com horas, nível e marcar como zerado", () => {
    act(() =>
      listStore.set({
        a: item("antigo", "Antigo", { status: "jogando", addedAt: 1 }),
        b: item("hades", "Hades", { status: "jogando", addedAt: 5, steamMinutes: 600 }),
        c: item("celeste", "Celeste", { status: "zerei" }),
      }),
    );
    render(<PauseScreen />);
    expect(screen.getByRole("heading", { name: "Hades" })).toBeInTheDocument();
    expect(screen.getByText("10 h na Steam")).toBeInTheDocument();
    expect(screen.getByText("Nv. 1")).toBeInTheDocument();
    expect(screen.getByText("Zere mais 2 jogos para subir de nível")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Abrir jogo" })).toHaveAttribute("href", "/jogo/hades");
    fireEvent.click(screen.getByRole("button", { name: "Marcar como zerado" }));
    expect(listStore.get()?.hades.status).toBe("zerei");
  });

  it("só a fila: o próximo do Quero jogar e começar a jogar", () => {
    act(() => listStore.set({ a: item("segundo", "Segundo", { position: 2 }), b: item("primeiro", "Primeiro", { position: 1 }) }));
    render(<PauseScreen />);
    expect(screen.getByText("Próximo da fila")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Começar a jogar" }));
    expect(listStore.get()?.primeiro.status).toBe("jogando");
  });
});
