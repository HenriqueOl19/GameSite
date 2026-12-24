import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { contaStore } from "@/lib/browser/conta";
import { listStore, type ListItem } from "@/lib/browser/lista";
import { clearGoals } from "@/lib/browser/metas";
import { SEEN_KEY } from "@/lib/browser/selosVistos";
import { BadgeToast } from "../BadgeToast";

const item = (id: number, over: Partial<ListItem> = {}): ListItem => ({
  id, slug: `j${id}`, name: `Jogo ${id}`, coverUrl: null, year: 2020, rating: 80, genres: ["Ação"], platformFamilies: ["pc"], status: "zerei", addedAt: Date.now(), finishedAt: Date.now(), ...over,
});

beforeEach(() => {
  localStorage.removeItem(SEEN_KEY);
  clearGoals();
  listStore.set({});
  contaStore.set({ status: "off" });
});
afterEach(() => vi.useRealTimers());

describe("aviso de selo novo", () => {
  it("na primeira vez guarda os selos que já existem sem avisar", () => {
    listStore.set({ j1: item(1) });
    render(<BadgeToast />);
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem(SEEN_KEY)!)).toContain("zerou-1");
  });

  it("selo ganho depois aparece uma vez, com link para as conquistas", () => {
    render(<BadgeToast />);
    act(() => listStore.set({ j1: item(1) }));
    const toast = screen.getByRole("status");
    expect(toast).toHaveTextContent("Selo desbloqueado: Primeiro zerado");
    expect(screen.getByRole("link", { name: "Ver conquistas" })).toHaveAttribute("href", "/minha-lista/conquistas");
    fireEvent.click(screen.getByRole("button", { name: "Fechar aviso" }));
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    act(() => listStore.set({ j1: item(1), j2: item(2, { status: "quero" }) }));
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("espera a conta carregar antes de começar (a lista da conta não vira enxurrada)", () => {
    contaStore.set({ status: "loading" });
    render(<BadgeToast />);
    act(() => {
      listStore.set({ j1: item(1, { year: 1990 }) });
      contaStore.set({ status: "anon", providers: [] });
    });
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("some sozinho depois de alguns segundos", () => {
    vi.useFakeTimers();
    render(<BadgeToast />);
    act(() => listStore.set({ j1: item(1) }));
    expect(screen.getByRole("status")).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(10_000));
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });
});
