import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { GameSummary } from "@/lib/catalog/types";
import { gostoStore } from "@/lib/browser/gosto";
import { listStore } from "@/lib/browser/lista";
import { matchStore, resetMatch } from "@/lib/browser/match";
import { myPlatformsStore } from "@/lib/browser/plataformas";
import { RESULT_AT } from "@/lib/match/motor";
import { EMPTY_GOSTO } from "@/lib/perfil/gosto";
import { MatchDeck } from "../match/MatchDeck";

vi.mock("@/lib/browser/nuvem", () => ({ cloud: { saveItem: vi.fn(), removeItem: vi.fn(), saveTaste: vi.fn() } }));

const g = (i: number, genres = ["RPG"]): GameSummary => ({ id: i, slug: `j${i}`, name: `Jogo ${i}`, coverUrl: null, year: 2020, rating: 99 - i, genres, platformFamilies: [] });
const DECK = Array.from({ length: 30 }, (_, i) => g(i + 1));
const card = () => screen.getByRole("group", { name: /^Carta:/ });
/** O slug da carta na tela ("Carta: Jogo 7" → "j7"). */
const shown = () => `j${card().getAttribute("aria-label")!.replace("Carta: Jogo ", "")}`;

beforeEach(() => {
  act(() => {
    listStore.set({});
    myPlatformsStore.set([]);
    gostoStore.set(EMPTY_GOSTO);
    resetMatch();
  });
  vi.restoreAllMocks();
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
    expect(screen.getByText(`1 de ${RESULT_AT} para ver jogos parecidos`)).toBeInTheDocument();
  });

  it("carta de jogo que ainda não saiu: sem 'Já zerei', e a seta ↑ não faz nada", () => {
    const soon = DECK.map((x) => ({ ...x, year: 2031, releaseDate: Date.UTC(2031, 0, 1) }));
    render(<MatchDeck deck={soon} />);
    const a = shown();
    expect(screen.getByRole("button", { name: "Já zerei" })).toBeDisabled();
    fireEvent.keyDown(window, { key: "ArrowUp" });
    expect(shown()).toBe(a);
    expect(listStore.get()?.[a]).toBeUndefined();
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

  it(`depois de ${RESULT_AT} cartas mostra jogos parecidos com os curtidos`, async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ suggestions: [{ game: { ...g(90), slug: "parecido", name: "Jogo Parecido" }, reason: "Parecido com Jogo 1 e Jogo 2" }] })),
    );
    vi.stubGlobal("fetch", fetchMock);
    render(<MatchDeck deck={DECK} />);
    for (let i = 0; i < RESULT_AT; i++) fireEvent.click(screen.getByRole("button", { name: "Quero jogar" }));
    expect(screen.getByRole("heading", { name: "Jogos parecidos para você" })).toBeInTheDocument();
    expect(await screen.findByText("Parecido com Jogo 1 e Jogo 2")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Jogo Parecido/ })).toHaveAttribute("href", "/jogo/parecido");
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("/api/match/parecidos");
    const body = JSON.parse(init.body);
    expect(body.jogos).toHaveLength(RESULT_AT);
    expect(body.excluir).toHaveLength(RESULT_AT);
    expect(matchStore.get()!.resultSeen).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: "Continuar arrastando" }));
    expect(card()).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Ver jogos parecidos" })).toBeInTheDocument();
    vi.unstubAllGlobals();
  });

  it("parecidos fora do ar: aviso claro", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("{}", { status: 503 })));
    render(<MatchDeck deck={DECK} />);
    for (let i = 0; i < 3; i++) fireEvent.click(screen.getByRole("button", { name: "Quero jogar" }));
    fireEvent.click(screen.getByRole("button", { name: "Ver jogos parecidos" }));
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("Não foi possível buscar jogos parecidos agora"));
    vi.unstubAllGlobals();
  });

  it("pelo perfil: estilos curtidos vêm primeiro e os dispensados nem aparecem", () => {
    act(() => gostoStore.set({ ...EMPTY_GOSTO, gosta: ["corrida"], evita: ["esporte"] }));
    render(<MatchDeck deck={[g(1, ["Esporte"]), g(2, ["RPG"]), g(3, ["Corrida"])]} />);
    expect(card()).toHaveAccessibleName("Carta: Jogo 3");
    fireEvent.click(screen.getByRole("button", { name: "Pular" }));
    expect(card()).toHaveAccessibleName("Carta: Jogo 2");
    fireEvent.click(screen.getByRole("button", { name: "Pular" }));
    expect(screen.queryByRole("group", { name: /^Carta:/ })).toBeNull();
  });

  it("jogos que você já amou não viram carta e entram na busca dos parecidos; dispensados saem do resultado", async () => {
    act(() => gostoStore.set({ ...EMPTY_GOSTO, evita: ["esporte"], amados: [{ id: 1, slug: "j1", name: "Jogo 1", coverUrl: null }] }));
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ suggestions: [
        { game: { ...g(80, ["Esporte"]), name: "Futebol" }, reason: "Parecido com Jogo 1" },
        { game: { ...g(81), name: "Aventura Boa" }, reason: "Parecido com Jogo 2" },
      ] })),
    );
    vi.stubGlobal("fetch", fetchMock);
    render(<MatchDeck deck={DECK.slice(0, 5)} />);
    const first = shown();
    expect(first).not.toBe("j1");
    fireEvent.click(screen.getByRole("button", { name: "Quero jogar" }));
    const second = shown();
    expect(second).not.toBe("j1");
    // 2 curtidos + 1 amado já bastam para ver os parecidos.
    fireEvent.click(screen.getByRole("button", { name: "Quero jogar" }));
    fireEvent.click(screen.getByRole("button", { name: "Ver jogos parecidos" }));
    expect(await screen.findByRole("link", { name: /Aventura Boa/ })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /Futebol/ })).toBeNull();
    const body = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(body.jogos).toEqual([first, second, "j1"]);
    vi.unstubAllGlobals();
  });

  it("no resultado, 'Não curti' tira a sugestão e os já dispensados não viram carta", async () => {
    act(() => gostoStore.set({ ...EMPTY_GOSTO, naoCurti: ["j1"] }));
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ suggestions: [{ game: { ...g(81), name: "Aventura Boa" }, reason: "Parecido com Jogo 2" }] })),
    ));
    render(<MatchDeck deck={DECK.slice(0, 6)} />);
    for (let i = 0; i < 3; i++) {
      expect(shown()).not.toBe("j1");
      fireEvent.click(screen.getByRole("button", { name: "Quero jogar" }));
    }
    fireEvent.click(screen.getByRole("button", { name: "Ver jogos parecidos" }));
    fireEvent.click(await screen.findByRole("button", { name: "Não curti Aventura Boa" }));
    expect(screen.queryByRole("link", { name: /Aventura Boa/ })).toBeNull();
    expect(gostoStore.get()?.naoCurti).toEqual(["j1", "j81"]);
    vi.unstubAllGlobals();
  });

  it("com consoles marcados, só aparecem jogos que saem neles", () => {
    act(() => myPlatformsStore.set(["playstation"]));
    const deck = [{ ...g(1), platformFamilies: ["pc" as const] }, { ...g(2), platformFamilies: ["playstation" as const] }];
    render(<MatchDeck deck={deck} />);
    expect(card()).toHaveAccessibleName("Carta: Jogo 2");
  });

  it("baralho acabou: convite para recomeçar", () => {
    render(<MatchDeck deck={DECK.slice(0, 1)} />);
    fireEvent.click(screen.getByRole("button", { name: "Pular" }));
    expect(screen.getByText("Você viu todos os jogos do baralho por hoje.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Recomeçar" }));
    expect(card()).toHaveAccessibleName("Carta: Jogo 1");
  });
});
