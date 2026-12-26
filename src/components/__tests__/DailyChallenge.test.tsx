import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { desafioStore } from "@/lib/browser/desafio";
import { DailyChallenge } from "../desafio/DailyChallenge";

const DAY = "2026-12-26";
const PUZZLE = { day: DAY, number: 1, image: "https://img/hk.jpg", hints: { year: 2017, genres: ["Plataforma", "Aventura"] }, stats: { played: 4, solved: 3, distribution: [1, 1, 1, 0, 0, 0] } };
const ANSWER = { slug: "hollow-knight", name: "Hollow Knight", coverUrl: "https://img/hk.jpg", year: 2017 };
const SEARCH = [
  { id: 1, slug: "celeste", name: "Celeste", coverUrl: "https://img/c.jpg", year: 2018, rating: 90, genres: [], platformFamilies: [] },
  { id: 2, slug: "hollow-knight", name: "Hollow Knight", coverUrl: "https://img/hk.jpg", year: 2017, rating: 90, genres: [], platformFamilies: [] },
];

type Call = { url: string; body: Record<string, unknown> | undefined };
let calls: Call[];
function stub() {
  calls = [];
  vi.stubGlobal("fetch", vi.fn(async (url: string, init?: RequestInit) => {
    const body = init?.body ? JSON.parse(String(init.body)) : undefined;
    calls.push({ url, body });
    if (url === "/api/desafio") return Response.json(PUZZLE);
    if (url.startsWith("/api/busca")) return Response.json({ games: SEARCH, styles: [] });
    if (url === "/api/desafio/palpite") {
      if (body.desistir) return Response.json({ correct: false, answer: ANSWER });
      return Response.json(body.slug === "hollow-knight" ? { correct: true, answer: ANSWER } : { correct: false });
    }
    return new Response(null, { status: 204 });
  }));
}

async function guess(name: string) {
  const input = screen.getByRole("searchbox", { name: "Seu palpite" });
  fireEvent.change(input, { target: { value: name.slice(0, 4) } });
  fireEvent.click(await screen.findByRole("button", { name: new RegExp(`^${name}`) }));
}

beforeEach(() => {
  act(() => desafioStore.set({ days: {} }));
  stub();
});
afterEach(() => vi.unstubAllGlobals());

describe("Que jogo é esse?", () => {
  it("palpite errado gasta uma tentativa; o certo revela o jogo e conta o resultado", async () => {
    render(<DailyChallenge />);
    expect(await screen.findByText("Tentativa 1 de 6")).toBeInTheDocument();
    await guess("Celeste");
    expect(await screen.findByText("Tentativa 2 de 6")).toBeInTheDocument();
    expect(within(screen.getByRole("list", { name: "Seus palpites" })).getByText("Celeste")).toBeInTheDocument();
    await guess("Hollow Knight");
    expect(await screen.findByRole("heading", { name: "Acertou em 2!" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Hollow Knight (2017)" })).toHaveAttribute("href", "/jogo/hollow-knight");
    await waitFor(() => expect(calls.find((c) => c.url === "/api/desafio/resultado")?.body).toEqual({ dia: DAY, tentativas: 2 }));
    expect(desafioStore.get()!.days[DAY]).toMatchObject({ solved: true, done: true, reported: true });
  });

  it("sugestões mostram só nome e ano, sem capa", async () => {
    render(<DailyChallenge />);
    await screen.findByText("Tentativa 1 de 6");
    fireEvent.change(screen.getByRole("searchbox", { name: "Seu palpite" }), { target: { value: "holl" } });
    const option = await screen.findByRole("button", { name: /^Hollow Knight/ });
    expect(option.querySelector("img")).toBeNull();
    expect(option).toHaveTextContent("2017");
  });

  it("dicas aparecem com os erros: ano depois de 2, gêneros depois de 3", async () => {
    render(<DailyChallenge />);
    await screen.findByText("Tentativa 1 de 6");
    expect(screen.queryByText(/Lançado em/)).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Pular tentativa" }));
    fireEvent.click(screen.getByRole("button", { name: "Pular tentativa" }));
    expect(screen.getByText("Lançado em 2017")).toBeInTheDocument();
    expect(screen.queryByText(/Gêneros:/)).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Pular tentativa" }));
    expect(screen.getByText("Gêneros: Plataforma, Aventura")).toBeInTheDocument();
  });

  it("sem acertar em 6: mostra a resposta e conta como não acertou", async () => {
    render(<DailyChallenge />);
    await screen.findByText("Tentativa 1 de 6");
    for (let i = 0; i < 6; i++) fireEvent.click(screen.getByRole("button", { name: "Pular tentativa" }));
    expect(await screen.findByRole("heading", { name: "Não foi dessa vez" })).toBeInTheDocument();
    expect(await screen.findByRole("link", { name: "Hollow Knight (2017)" })).toBeInTheDocument();
    await waitFor(() => expect(calls.find((c) => c.url === "/api/desafio/resultado")?.body).toEqual({ dia: DAY, tentativas: 0 }));
  });

  it("voltando no mesmo dia, a partida continua de onde parou", async () => {
    act(() => desafioStore.set({ days: { [DAY]: { guesses: [{ slug: "celeste", name: "Celeste" }], solved: false, done: false } } }));
    render(<DailyChallenge />);
    expect(await screen.findByText("Tentativa 2 de 6")).toBeInTheDocument();
  });

  it("mostra quantas pessoas acertaram hoje", async () => {
    render(<DailyChallenge />);
    expect(await screen.findByText("Hoje: 3 de 4 pessoas acertaram")).toBeInTheDocument();
  });
});
