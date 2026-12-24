import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { contaStore } from "@/lib/browser/conta";
import type { CompareResult } from "@/lib/pessoas/comparar";
import { CompareLists } from "../pessoas/CompareLists";

const signInWith = vi.hoisted(() => vi.fn());
vi.mock("@/lib/browser/authClient", () => ({ signInWith: (p: string) => signInWith(p), signOutAuth: vi.fn(), deleteAuthUser: vi.fn() }));

const USER = { status: "user" as const, providers: ["google" as const], user: { name: "Ana", email: "a@x.com", image: null } };
const BIA = { handle: "bia-c-abc12345", name: "Bia C.", image: null };
const g = (slug: string) => ({ slug, name: slug.toUpperCase(), coverUrl: null });
const EMPTY: CompareResult = { common: 0, bothFinished: [], theyFinishedYouWant: [], youFinishedTheyWant: [], bothPlaying: [], ratings: [] };

function stub(body: unknown, status = 200) {
  vi.stubGlobal("fetch", vi.fn(async () => (status === 200 ? Response.json(body) : Response.json({}, { status }))));
}

beforeEach(() => signInWith.mockReset());
afterEach(() => vi.unstubAllGlobals());

describe("Comparar listas", () => {
  it("mostra o total em comum, os grupos com jogos e as notas lado a lado", async () => {
    act(() => contaStore.set(USER));
    stub({
      person: BIA,
      result: { ...EMPTY, common: 3, bothFinished: [g("hades")], theyFinishedYouWant: [g("celeste")], ratings: [{ ...g("hades"), mine: 5, theirs: 4 }] },
    });
    render(<CompareLists handle="bia-c-abc12345" />);
    expect(await screen.findByRole("heading", { name: "Você e Bia C." })).toBeInTheDocument();
    expect(screen.getByText("3 jogos em comum")).toBeInTheDocument();
    const both = screen.getByRole("region", { name: "Vocês dois zeraram" });
    expect(within(both).getByRole("link", { name: "HADES" })).toHaveAttribute("href", "/jogo/hades");
    expect(screen.getByRole("region", { name: "Bia C. zerou e você quer jogar" })).toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Jogando ao mesmo tempo" })).toBeNull();
    const notas = screen.getByRole("region", { name: "Notas dos dois" });
    expect(within(notas).getByLabelText("Você: 5 de 5 estrelas")).toBeInTheDocument();
    expect(within(notas).getByLabelText("Bia C.: 4 de 5 estrelas")).toBeInTheDocument();
  });

  it("nada em comum: diz isso", async () => {
    act(() => contaStore.set(USER));
    stub({ person: BIA, result: EMPTY });
    render(<CompareLists handle="bia-c-abc12345" />);
    expect(await screen.findByText("Vocês ainda não têm jogos em comum.")).toBeInTheDocument();
  });

  it("lista escondida: avisa", async () => {
    act(() => contaStore.set(USER));
    stub(null, 403);
    render(<CompareLists handle="bia-c-abc12345" />);
    expect(await screen.findByText("Essa pessoa não mostra a lista no perfil, então não dá para comparar.")).toBeInTheDocument();
  });

  it("o próprio perfil: leva para a sua lista", async () => {
    act(() => contaStore.set(USER));
    stub(null, 400);
    render(<CompareLists handle="ana-x-abc12345" />);
    expect(await screen.findByRole("link", { name: "Ver a minha lista" })).toHaveAttribute("href", "/minha-lista");
  });

  it("sem conta: pede para entrar", () => {
    act(() => contaStore.set({ status: "anon", providers: ["google"] }));
    stub({});
    render(<CompareLists handle="bia-c-abc12345" />);
    fireEvent.click(screen.getByRole("button", { name: "Entrar para comparar" }));
    expect(signInWith).toHaveBeenCalledWith("google");
  });
});
