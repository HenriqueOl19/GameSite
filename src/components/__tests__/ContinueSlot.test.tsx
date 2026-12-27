import { act, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { listStore, type ListItem } from "@/lib/browser/lista";
import { ContinueSlot } from "../ContinueSlot";

const item = (slug: string, name: string, extra: Partial<ListItem>): ListItem => ({
  id: slug.length, slug, name, coverUrl: null, year: 2020, rating: 80, genres: [], platformFamilies: [], status: "quero", addedAt: 1, ...extra,
});

beforeEach(() => act(() => listStore.set({})));

describe("Continuar na abertura da home", () => {
  it("sem lista: os convites de sempre", () => {
    render(<ContinueSlot />);
    expect(screen.getByRole("link", { name: "Abrir minha lista" })).toHaveAttribute("href", "/minha-lista");
    expect(screen.getByRole("link", { name: "Achar um jogo novo" })).toHaveAttribute("href", "/match");
  });

  it("jogando: continua o mais recente, com as horas da Steam", () => {
    act(() =>
      listStore.set({
        a: item("antigo", "Antigo", { status: "jogando", addedAt: 1 }),
        b: item("hades", "Hades", { status: "jogando", addedAt: 5, steamMinutes: 600 }),
      }),
    );
    render(<ContinueSlot />);
    const link = screen.getByRole("link", { name: "Continuar: Hades" });
    expect(link).toHaveAttribute("href", "/jogo/hades");
    expect(link).toHaveTextContent("10 h na Steam");
    expect(screen.getByRole("link", { name: "Abrir minha lista" })).toBeInTheDocument();
  });

  it("só a fila: mostra o próximo do Quero jogar", () => {
    act(() =>
      listStore.set({
        a: item("segundo", "Segundo", { position: 2 }),
        b: item("primeiro", "Primeiro", { position: 1 }),
      }),
    );
    render(<ContinueSlot />);
    expect(screen.getByRole("link", { name: "Próximo da fila: Primeiro" })).toHaveAttribute("href", "/jogo/primeiro");
  });
});
