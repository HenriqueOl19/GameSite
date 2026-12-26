import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { GameSummary } from "@/lib/catalog/types";
import { listStore } from "@/lib/browser/lista";
import { matchStore, resetMatch } from "@/lib/browser/match";
import { RESULT_AT } from "@/lib/match/motor";
import { MatchDeck } from "../match/MatchDeck";

vi.mock("@/lib/browser/nuvem", () => ({ cloud: { saveItem: vi.fn(), removeItem: vi.fn() } }));

const g = (i: number, genres = ["RPG"]): GameSummary => ({ id: i, slug: `j${i}`, name: `Jogo ${i}`, coverUrl: null, year: 2020, rating: 99 - i, genres, platformFamilies: [] });
const DECK = Array.from({ length: 30 }, (_, i) => g(i + 1));
const card = () => screen.getByRole("group", { name: /^Carta:/ });
/** O slug da carta na tela ("Carta: Jogo 7" → "j7"). */
const shown = () => `j${card().getAttribute("aria-label")!.replace("Carta: Jogo ", "")}`;

beforeEach(() => {
  act(() => {
    listStore.set({});
    resetMatch();
  });
  vi.spyOn(Math, "random").mockReturnValue(0.99);
  window.matchMedia = vi.fn().mockReturnValue({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() });
});

describe("Match de jogos", () => {
  it("Quero jogar põe na lista e mostra a próxima carta", () => {
    render(<MatchDeck deck={DECK} />);
    const first = shown();
    fireEvent.click(screen.getByRole("button", { name: "Quero jogar" }));
    expect(listStore.get()?.[first]?.status).toBe("quero");
    expect(shown()).not.toBe(first);
    expect(screen.getByText(`1 de ${RESULT_AT} para descobrir seu perfil`)).toBeInTheDocument();
  });

  it("teclado: ← pula, → quero jogar, ↑ já zerei", () => {
    render(<MatchDeck deck={DECK} />);
    const a = shown();
    fireEvent.keyDown(window, { key: "ArrowLeft" });
    const b = shown();
    fireEvent.keyDown(window, { key: "ArrowUp" });
    const c = shown();
    fireEvent.keyDown(window, { key: "ArrowRight" });
    expect(listStore.get()?.[a]).toBeUndefined();
    expect(listStore.get()?.[b]?.status).toBe("zerei");
    expect(listStore.get()?.[c]?.status).toBe("quero");
  });

  it("Desfazer volta a carta anterior e tira da lista", () => {
    render(<MatchDeck deck={DECK} />);
    const first = shown();
    fireEvent.click(screen.getByRole("button", { name: "Quero jogar" }));
    fireEvent.click(screen.getByRole("button", { name: "Desfazer" }));
    expect(shown()).toBe(first);
    expect(listStore.get()?.[first]).toBeUndefined();
  });

  it("não mostra jogos que já estão na lista", () => {
    act(() => listStore.set({ j1: { ...g(1), status: "zerei", addedAt: 1 } }));
    render(<MatchDeck deck={DECK.slice(0, 2)} />);
    expect(card()).toHaveAccessibleName("Carta: Jogo 2");
  });

  it(`depois de ${RESULT_AT} cartas mostra o perfil de jogador com link para compartilhar`, () => {
    render(<MatchDeck deck={DECK} />);
    for (let i = 0; i < RESULT_AT; i++) fireEvent.click(screen.getByRole("button", { name: "Quero jogar" }));
    expect(screen.getByRole("heading", { name: "Herói de RPG" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Abrir meu cartão para compartilhar" })).toHaveAttribute("href", "/match/perfil?a=rpg&g=RPG%3A100");
    expect(matchStore.get()!.resultSeen).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: "Continuar descobrindo" }));
    expect(card()).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Ver meu perfil de jogador" })).toBeInTheDocument();
  });

  it("baralho acabou: convite para recomeçar", () => {
    render(<MatchDeck deck={DECK.slice(0, 1)} />);
    fireEvent.click(screen.getByRole("button", { name: "Pular" }));
    expect(screen.getByText("Você viu todos os jogos do baralho por hoje.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Recomeçar" }));
    expect(card()).toHaveAccessibleName("Carta: Jogo 1");
  });
});
