import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { contaStore } from "@/lib/browser/conta";
import { listStore, saveToList } from "@/lib/browser/lista";
import { ListActions } from "../ListActions";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
const signInWith = vi.hoisted(() => vi.fn());
vi.mock("@/lib/browser/authClient", () => ({ signInWith: (p: string) => signInWith(p), signOutAuth: vi.fn(), deleteAuthUser: vi.fn() }));

const g = (id: number, slug: string) => ({ id, slug, name: slug, coverUrl: null, year: 2020, rating: 80, genres: [], platformFamilies: ["pc" as const] });
const games = [g(1, "a"), g(2, "b"), g(3, "c")];
const user = () => contaStore.set({ status: "user", providers: ["google"], user: { name: "Bia", email: "b@x", image: null } });

beforeEach(() => {
  listStore.set({});
  signInWith.mockReset();
});
afterEach(() => {
  vi.unstubAllGlobals();
  contaStore.set({ status: "loading" });
});

describe("ações da lista", () => {
  it("sem conta, Curtir pede para entrar", () => {
    contaStore.set({ status: "anon", providers: ["google"] });
    render(<ListActions id={7} title="Co-op" likes={2} games={games} />);
    fireEvent.click(screen.getByRole("button", { name: /Entrar para curtir/ }));
    expect(signInWith).toHaveBeenCalledWith("google");
  });

  it("conectado, curtir troca o estado e a contagem", async () => {
    const fetchMock = vi.fn(async (url: string, init?: RequestInit) =>
      init?.method === "POST" ? Response.json({ likes: 3, liked: true }) : Response.json({ liked: false, mine: false }),
    );
    vi.stubGlobal("fetch", fetchMock);
    user();
    render(<ListActions id={7} title="Co-op" likes={2} games={games} />);
    fireEvent.click(screen.getByRole("button", { name: /Curtir/ }));
    await waitFor(() => expect(screen.getByRole("button", { name: /Curtida/ })).toHaveAttribute("aria-pressed", "true"));
    expect(screen.getByText("3")).toBeInTheDocument();
  });

  it("o dono vê Editar e Excluir, e não curte", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Response.json({ liked: false, mine: true })));
    user();
    render(<ListActions id={7} title="Co-op" likes={2} games={games} />);
    expect(await screen.findByRole("link", { name: "Editar" })).toHaveAttribute("href", "/listas/7/editar");
    expect(screen.getByRole("button", { name: "Excluir" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Curtir/ })).toBeNull();
  });

  it("salvar os jogos põe os que faltam em Quero jogar", () => {
    contaStore.set({ status: "anon", providers: [] });
    saveToList(g(1, "a"), "zerei");
    render(<ListActions id={7} title="Co-op" likes={0} games={games} />);
    fireEvent.click(screen.getByRole("button", { name: "Salvar estes jogos na Minha lista" }));
    expect(screen.getByText("2 jogos salvos em Quero jogar.")).toBeInTheDocument();
    expect(listStore.get()!.a.status).toBe("zerei");
    expect(listStore.get()!.b.status).toBe("quero");
  });
});
