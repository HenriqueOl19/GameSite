import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { GameSummary } from "@/lib/catalog/types";
import type { ClubPage } from "@/lib/clube/dados";
import { contaStore } from "@/lib/browser/conta";
import { listStore } from "@/lib/browser/lista";
import { ClubJoin } from "../ClubJoin";
import { ClubVote } from "../ClubVote";
import { ClubView } from "../ClubView";

const signInWith = vi.hoisted(() => vi.fn());
vi.mock("@/lib/browser/authClient", () => ({ signInWith: (p: string) => signInWith(p), signOutAuth: vi.fn(), deleteAuthUser: vi.fn() }));

const g = (i: number, name: string): GameSummary => ({ id: i, slug: `j${i}`, name, coverUrl: null, year: 2018, rating: 90, genres: ["Plataforma"], platformFamilies: ["pc"] });
const USER = { status: "user" as const, providers: ["google" as const], user: { name: "Ana", email: "a@x.com", image: null } };

type Call = { url: string; method: string; body: unknown };
let calls: Call[];
function stub(eu: unknown, voto?: unknown) {
  calls = [];
  vi.stubGlobal("fetch", vi.fn(async (url: string, init?: RequestInit) => {
    calls.push({ url, method: init?.method ?? "GET", body: init?.body ? JSON.parse(String(init.body)) : undefined });
    if (url === "/api/clube/eu") return Response.json(eu);
    if (url === "/api/clube/voto") return Response.json(voto);
    if (url === "/api/clube/entrar") return new Response(null, { status: 204 });
    return new Response(null, { status: 204 });
  }));
}

beforeEach(() => {
  listStore.set({});
  signInWith.mockReset();
});
afterEach(() => vi.unstubAllGlobals());

describe("Entrar no clube", () => {
  it("sem conta: o botão leva ao login", () => {
    contaStore.set({ status: "anon", providers: ["google"] });
    stub({});
    render(<ClubJoin game={g(1, "Celeste")} />);
    fireEvent.click(screen.getByRole("button", { name: "Entrar para participar" }));
    expect(signInWith).toHaveBeenCalledWith("google");
  });

  it("com conta: entra, e o jogo vai para Jogando na lista", async () => {
    contaStore.set(USER);
    stub({ member: false, vote: null, results: null });
    render(<ClubJoin game={g(1, "Celeste")} />);
    fireEvent.click(await screen.findByRole("button", { name: "Entrar no clube" }));
    expect(await screen.findByText("Você está no clube")).toBeInTheDocument();
    expect(calls.some((c) => c.url === "/api/clube/entrar" && c.method === "POST")).toBe(true);
    expect(listStore.get()!.j1.status).toBe("jogando");
  });

  it("quem já zerou o jogo continua com Zerei", async () => {
    contaStore.set(USER);
    listStore.set({ j1: { ...g(1, "Celeste"), status: "zerei", addedAt: 1, finishedAt: 1 } });
    stub({ member: false, vote: null, results: null });
    render(<ClubJoin game={g(1, "Celeste")} />);
    fireEvent.click(await screen.findByRole("button", { name: "Entrar no clube" }));
    await screen.findByText("Você está no clube");
    expect(listStore.get()!.j1.status).toBe("zerei");
  });
});

describe("Votação", () => {
  const cands = [g(1, "Hades"), g(2, "Tunic"), g(3, "Gris"), g(4, "Inscryption")];

  it("antes de votar, sem porcentagens; votar mostra o resultado e marca o meu", async () => {
    contaStore.set(USER);
    stub({ member: false, vote: null, results: null }, { vote: "j2", results: { j2: 3, j1: 1 } });
    render(<ClubVote month="2027-02" candidates={cands} />);
    const list = screen.getByRole("list", { name: "Candidatos de fevereiro" });
    expect(within(list).queryByText(/%/)).toBeNull();
    fireEvent.click(await within(list).findByRole("button", { name: "Votar em Tunic" }));
    expect(await within(list).findByText("75%")).toBeInTheDocument();
    expect(within(list).getByText("25%")).toBeInTheDocument();
    expect(within(list).getByText("Seu voto")).toBeInTheDocument();
    expect(calls.find((c) => c.url === "/api/clube/voto")).toMatchObject({ method: "PUT", body: { slug: "j2" } });
  });

  it("quem já votou vê o resultado ao abrir e pode trocar", async () => {
    contaStore.set(USER);
    stub({ member: true, vote: "j1", results: { j1: 2 } }, { vote: "j3", results: { j1: 1, j3: 1 } });
    render(<ClubVote month="2027-02" candidates={cands} />);
    expect(await screen.findByText("100%")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Votar em Gris" }));
    await waitFor(() => expect(screen.getAllByText("50%")).toHaveLength(2));
  });

  it("sem conta: votar leva ao login", () => {
    contaStore.set({ status: "anon", providers: ["google"] });
    stub({});
    render(<ClubVote month="2027-02" candidates={cands} />);
    fireEvent.click(screen.getByRole("button", { name: "Votar em Hades" }));
    expect(signInWith).toHaveBeenCalled();
  });
});

describe("Página do clube", () => {
  const page: ClubPage = {
    month: "2027-01",
    game: g(1, "Celeste"),
    members: 38,
    finished: 12,
    topics: [{ week: 1, id: 7, title: "Clube de janeiro — Semana 1: primeiras impressões", replies: 24 }],
    nextTopicDay: 8,
    voting: { open: false, month: "2027-02", candidates: [] },
    history: [{ month: "2026-12", game: g(9, "Hollow Knight"), members: 21, finished: 9 }],
  };

  it("jogo do mês, participação, tópicos, aviso da votação e meses anteriores", () => {
    contaStore.set({ status: "anon", providers: ["google"] });
    stub({});
    render(<ClubView page={page} hours={8} />);
    expect(screen.getByRole("heading", { level: 2, name: "Clube de janeiro: Celeste" })).toBeInTheDocument();
    expect(screen.getByText("~8 h para zerar")).toBeInTheDocument();
    expect(screen.getByText("38 no clube · 12 já zeraram")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Semana 1: primeiras impressões/ })).toHaveAttribute("href", "/jogo/j1/forum/7");
    expect(screen.getByText("Semana 2 abre no dia 8")).toBeInTheDocument();
    expect(screen.getByText(/A votação do jogo de fevereiro abre no dia 20/)).toBeInTheDocument();
    const hist = screen.getByRole("list", { name: "Meses anteriores" });
    expect(within(hist).getByText(/Hollow Knight/)).toBeInTheDocument();
    expect(within(hist).getByText("21 participaram, 9 zeraram")).toBeInTheDocument();
  });

  it("sem jogo ainda: aviso", () => {
    render(<ClubView page={{ ...page, game: null, topics: [], history: [] }} hours={null} />);
    expect(screen.getByText(/O clube começa em breve/)).toBeInTheDocument();
  });

  it("antes do 1º mês, com a votação aberta: convida a escolher o primeiro jogo", () => {
    contaStore.set({ status: "anon", providers: ["google"] });
    stub({});
    const voting = { open: true, month: "2027-01", candidates: [g(1, "Hades"), g(2, "Tunic")] };
    render(<ClubView page={{ ...page, month: "2026-12", game: null, topics: [], history: [], nextTopicDay: null, voting }} hours={null} />);
    expect(screen.getByText("O primeiro jogo do clube começa em janeiro. Vote abaixo para escolher!")).toBeInTheDocument();
    expect(screen.getByRole("list", { name: "Candidatos de janeiro" })).toBeInTheDocument();
  });
});
