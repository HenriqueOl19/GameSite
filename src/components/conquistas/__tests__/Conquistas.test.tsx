import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { contaStore } from "@/lib/browser/conta";
import { listStore, type ListItem } from "@/lib/browser/lista";
import { clearGoals, goalsStore, setGoal, showGoalStore } from "@/lib/browser/metas";
import { setCloudUser } from "@/lib/browser/nuvem";
import { Conquistas } from "../Conquistas";

const at = (y: number, m: number, d = 15) => new Date(y, m - 1, d, 12).getTime();
const item = (id: number, finishedAt: number, over: Partial<ListItem> = {}): ListItem => ({
  id, slug: `j${id}`, name: `Jogo ${id}`, coverUrl: null, year: 2020, rating: 80, genres: ["Ação"], platformFamilies: ["pc"], status: "zerei", addedAt: finishedAt, finishedAt, ...over,
});
const NOW = at(2026, 7, 1);

beforeEach(() => {
  setCloudUser(null);
  clearGoals();
  contaStore.set({ status: "anon", providers: ["google"] });
  listStore.set({ j1: item(1, at(2026, 5)), j2: item(2, at(2026, 6)), j3: item(3, at(2025, 2)), j4: item(4, at(2026, 1), { status: "quero" }) });
  vi.stubGlobal("fetch", vi.fn(async () => Response.json({ tempos: {}, mine: [], liked: [] })));
});
afterEach(() => vi.unstubAllGlobals());

describe("Conquistas", () => {
  it("sem meta: convida a definir com as sugestões e mostra o progresso depois", () => {
    render(<Conquistas now={NOW} />);
    const goal = screen.getByRole("region", { name: "Meta de 2026" });
    expect(within(goal).getByText("Quantos jogos você quer zerar em 2026?")).toBeInTheDocument();
    fireEvent.click(within(goal).getByRole("button", { name: "12 jogos" }));
    expect(goalsStore.get()).toEqual({ 2026: 12 });
    expect(within(goal).getByText("2 de 12 zerados em 2026")).toBeInTheDocument();
    expect(within(goal).getByText("Faltam 3 para acompanhar o ano")).toBeInTheDocument();
  });

  it("meta com número escolhido, no ritmo, e meta batida", () => {
    render(<Conquistas now={NOW} />);
    const goal = screen.getByRole("region", { name: "Meta de 2026" });
    fireEvent.change(within(goal).getByLabelText("Outro número"), { target: { value: "3" } });
    fireEvent.click(within(goal).getByRole("button", { name: "Definir meta" }));
    expect(within(goal).getByText("No ritmo")).toBeInTheDocument();
    fireEvent.click(within(goal).getByRole("button", { name: "Trocar meta" }));
    fireEvent.click(within(goal).getByRole("button", { name: "Remover meta" }));
    expect(goalsStore.get()).toEqual({});
    act(() => setGoal(2026, 2));
    expect(within(goal).getByText(/Meta batida/)).toBeInTheDocument();
  });

  it("sequência, desafio do mês e selos com progresso", () => {
    render(<Conquistas now={NOW} />);
    expect(within(screen.getByRole("region", { name: "Sequência" })).getByText("2 meses seguidos")).toBeInTheDocument();
    const ch = screen.getByRole("region", { name: /Desafio de julho/ });
    expect(within(ch).getByText("Ainda não cumprido")).toBeInTheDocument();
    const badges = screen.getByRole("list", { name: "Selos" });
    const first = within(badges).getByText("Primeiro zerado").closest("li")!;
    expect(first).toHaveAttribute("data-earned", "true");
    const ten = within(badges).getByText("Dez na conta").closest("li")!;
    expect(ten).toHaveAttribute("data-earned", "false");
    expect(within(ten).getByText("3 de 10")).toBeInTheDocument();
  });

  it("selo Membro do clube com o histórico do clube", async () => {
    listStore.set({ j1: item(1, at(2026, 5, 10)) });
    vi.stubGlobal("fetch", vi.fn(async (url: string) => Response.json(url.startsWith("/api/clube/historico") ? { games: [{ month: "2026-05", slug: "j1" }] } : { tempos: {} })));
    render(<Conquistas now={NOW} />);
    const badges = screen.getByRole("list", { name: "Selos" });
    await waitFor(() => expect(within(badges).getByText("Membro do clube").closest("li")).toHaveAttribute("data-earned", "true"));
  });

  it("lista vazia: convida a marcar jogos como Zerei", () => {
    listStore.set({});
    render(<Conquistas now={NOW} />);
    expect(screen.getByText(/Zere um jogo este mês para começar/)).toBeInTheDocument();
  });

  it("com conta: liga mostrar a meta no perfil", () => {
    contaStore.set({ status: "user", providers: ["google"], user: { name: "Ana", email: "a@x.com", image: null } });
    setGoal(2026, 12);
    showGoalStore.set(false);
    render(<Conquistas now={NOW} />);
    fireEvent.click(screen.getByLabelText("Mostrar minha meta no perfil público"));
    expect(showGoalStore.get()).toBe(true);
  });
});
