import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { contaStore } from "@/lib/browser/conta";
import { ListEditor } from "../ListEditor";

const push = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("@/lib/browser/authClient", () => ({ signInWith: vi.fn(), signOutAuth: vi.fn(), deleteAuthUser: vi.fn() }));

const g = (id: number, slug: string, name: string) => ({ id, slug, name, coverUrl: null, year: 2020, rating: 80, genres: [], platformFamilies: ["pc" as const] });
const SEARCH = { games: [g(1, "hades", "Hades"), g(2, "celeste", "Celeste")], styles: [] };

let posted: { url: string; method: string; body: Record<string, unknown> } | null;
beforeEach(() => {
  posted = null;
  push.mockReset();
  contaStore.set({ status: "user", providers: ["google"], user: { name: "Ana", email: "a@x", image: null } });
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init?: RequestInit) => {
      if (url.startsWith("/api/busca")) return Response.json(SEARCH);
      posted = { url, method: init?.method ?? "GET", body: JSON.parse(String(init?.body)) };
      return Response.json({ id: 9, path: "/listas/9-meus-favoritos" }, { status: 201 });
    }),
  );
});
afterEach(() => {
  vi.unstubAllGlobals();
  contaStore.set({ status: "loading" });
});

async function addGame(name: string) {
  fireEvent.change(screen.getByLabelText("Buscar jogo para adicionar"), { target: { value: "jogo" } });
  fireEvent.click(await screen.findByRole("button", { name: `Adicionar ${name}` }));
}

describe("editor de listas", () => {
  it("monta a lista: busca, adiciona, comenta, reordena e salva", async () => {
    render(<ListEditor />);
    fireEvent.change(screen.getByLabelText("Título"), { target: { value: "Meus favoritos" } });
    fireEvent.change(screen.getByLabelText(/Descrição/), { target: { value: "Os que mais joguei." } });
    await addGame("Hades");
    await addGame("Celeste");
    const items = screen.getByRole("list", { name: "Jogos da lista" });
    expect(within(items).getAllByRole("listitem")).toHaveLength(2);
    fireEvent.change(screen.getByLabelText("Comentário sobre Celeste"), { target: { value: "Difícil e lindo." } });
    fireEvent.click(screen.getByRole("button", { name: "Subir Celeste" }));
    fireEvent.click(screen.getByLabelText("Lista numerada (ranking)"));
    fireEvent.click(screen.getByLabelText("Só eu"));
    fireEvent.click(screen.getByRole("button", { name: "Publicar lista" }));
    await waitFor(() => expect(push).toHaveBeenCalledWith("/listas/9-meus-favoritos"));
    expect(posted).toMatchObject({ url: "/api/listas", method: "POST", body: { title: "Meus favoritos", description: "Os que mais joguei.", numbered: true, isPublic: false } });
    expect((posted!.body.items as { game: { slug: string }; note: string }[]).map((i) => [i.game.slug, i.note])).toEqual([["celeste", "Difícil e lindo."], ["hades", ""]]);
  });

  it("jogo já adicionado não aparece de novo na busca e dá para remover", async () => {
    render(<ListEditor />);
    await addGame("Hades");
    fireEvent.change(screen.getByLabelText("Buscar jogo para adicionar"), { target: { value: "jogo2" } });
    await screen.findByRole("button", { name: "Adicionar Celeste" });
    expect(screen.queryByRole("button", { name: "Adicionar Hades" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Remover Hades" }));
    expect(screen.queryByRole("list", { name: "Jogos da lista" })).toBeNull();
  });

  it("editar envia PUT com os dados que já existiam", async () => {
    render(<ListEditor id={4} initial={{ title: "Antiga", description: "", numbered: false, isPublic: true, items: [{ game: g(1, "hades", "Hades"), note: "x" }, { game: g(2, "celeste", "Celeste"), note: "" }] }} />);
    expect(screen.getByLabelText("Título")).toHaveValue("Antiga");
    fireEvent.click(screen.getByRole("button", { name: "Salvar alterações" }));
    await waitFor(() => expect(posted).toMatchObject({ url: "/api/listas/4", method: "PUT" }));
  });

  it("mostra a mensagem do servidor quando recusa", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Response.json({ error: "regra", message: "Adicione pelo menos 2 jogos." }, { status: 400 })));
    render(<ListEditor />);
    fireEvent.change(screen.getByLabelText("Título"), { target: { value: "Uma lista" } });
    fireEvent.click(screen.getByRole("button", { name: "Publicar lista" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Adicione pelo menos 2 jogos.");
  });

  it("sem conta, convida a entrar", () => {
    contaStore.set({ status: "anon", providers: ["google"] });
    render(<ListEditor />);
    expect(screen.getByText(/Entre na sua conta para criar listas/)).toBeInTheDocument();
  });
});
