import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { contaStore } from "@/lib/browser/conta";
import type { FeedItem, Person } from "@/lib/pessoas/dados";
import { FollowingFeed } from "../pessoas/FollowingFeed";

const signInWith = vi.hoisted(() => vi.fn());
vi.mock("@/lib/browser/authClient", () => ({ signInWith: (p: string) => signInWith(p), signOutAuth: vi.fn(), deleteAuthUser: vi.fn() }));

const USER = { status: "user" as const, providers: ["google" as const], user: { name: "Ana", email: "a@x.com", image: null } };
const BIA: Person = { handle: "bia-c-abc12345", name: "Bia C.", image: null };
const NOW = Date.now();
const FEED: FeedItem[] = [
  { kind: "zerou", at: NOW - 3_600_000, who: BIA, title: "Hades", href: "/jogo/hades", coverUrl: null },
  { kind: "avaliou", at: NOW - 86_400_000, who: BIA, title: "Celeste", href: "/jogo/celeste", coverUrl: null, stars: 5 },
  { kind: "lista", at: NOW - 2 * 86_400_000, who: BIA, title: "Co-op no sofá", href: "/listas/7", coverUrl: null },
  { kind: "topico", at: NOW - 3 * 86_400_000, who: BIA, title: "Chefe final", href: "/jogo/hades/forum/3", coverUrl: null, gameName: "Hades" },
];

function stub(body: unknown, status = 200) {
  vi.stubGlobal("fetch", vi.fn(async () => (status === 200 ? Response.json(body) : new Response(null, { status }))));
}

beforeEach(() => signInWith.mockReset());
afterEach(() => vi.unstubAllGlobals());

describe("Atividade de quem você segue", () => {
  it("lista o que cada pessoa fez, com links para o jogo, a lista e o tópico", async () => {
    act(() => contaStore.set(USER));
    stub({ following: [BIA], feed: FEED });
    render(<FollowingFeed />);
    const feed = await screen.findByRole("list", { name: "Atividade recente" });
    const items = within(feed).getAllByRole("listitem");
    expect(items).toHaveLength(4);
    expect(items[0]).toHaveTextContent("Bia C. zerou Hades");
    expect(items[0]).toHaveTextContent("há 1 hora");
    expect(items[1]).toHaveTextContent("Bia C. avaliou Celeste");
    expect(within(items[1]).getByLabelText("5 de 5 estrelas")).toBeInTheDocument();
    expect(items[2]).toHaveTextContent("Bia C. criou a lista Co-op no sofá");
    expect(items[3]).toHaveTextContent("Bia C. abriu um tópico em Hades: Chefe final");
    expect(within(items[0]).getByRole("link", { name: "Hades" })).toHaveAttribute("href", "/jogo/hades");
    expect(within(items[2]).getByRole("link", { name: "Co-op no sofá" })).toHaveAttribute("href", "/listas/7");
    expect(within(items[0]).getByRole("link", { name: "Bia C." })).toHaveAttribute("href", "/u/bia-c-abc12345");
    const people = screen.getByRole("list", { name: "Quem você segue" });
    expect(within(people).getByRole("link", { name: /Bia C\./ })).toHaveAttribute("href", "/u/bia-c-abc12345");
  });

  it("seguindo gente quieta: avisa que ainda não há atividade", async () => {
    act(() => contaStore.set(USER));
    stub({ following: [BIA], feed: [] });
    render(<FollowingFeed />);
    expect(await screen.findByText("Nada novo nos últimos 30 dias de quem você segue.")).toBeInTheDocument();
  });

  it("sem ninguém seguido: explica como seguir", async () => {
    act(() => contaStore.set(USER));
    stub({ following: [], feed: [] });
    render(<FollowingFeed />);
    expect(await screen.findByText(/Você ainda não segue ninguém/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ver as listas da comunidade" })).toHaveAttribute("href", "/listas");
  });

  it("sem conta: pede para entrar", () => {
    act(() => contaStore.set({ status: "anon", providers: ["google"] }));
    stub({});
    render(<FollowingFeed />);
    fireEvent.click(screen.getByRole("button", { name: "Entrar para seguir pessoas" }));
    expect(signInWith).toHaveBeenCalledWith("google");
  });

  it("erro do servidor: mensagem clara", async () => {
    act(() => contaStore.set(USER));
    stub(null, 503);
    render(<FollowingFeed />);
    expect(await screen.findByRole("alert")).toHaveTextContent("Não foi possível carregar a atividade agora.");
  });
});
