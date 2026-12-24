import { render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({ getList: vi.fn(), browseLists: vi.fn(), permanentRedirect: vi.fn(), notFound: vi.fn() }));
vi.mock("@/lib/conta/db", () => ({ getPool: () => ({ query: vi.fn() }) }));
vi.mock("@/lib/listas/dados", () => ({ getList: (...a: unknown[]) => m.getList(...a), browseLists: (...a: unknown[]) => m.browseLists(...a) }));
vi.mock("next/navigation", () => ({
  permanentRedirect: (u: string) => {
    m.permanentRedirect(u);
    throw new Error("REDIRECT");
  },
  notFound: () => {
    m.notFound();
    throw new Error("NOT_FOUND");
  },
  useRouter: () => ({ push: vi.fn() }),
  usePathname: () => "/listas",
}));
vi.mock("@/components/listas/PrivateList", () => ({ PrivateList: ({ id }: { id: number }) => <p>privada {id}</p> }));

import ListPage, { generateMetadata } from "../[id]/page";
import ListasPage from "../page";

const g = (id: number, slug: string) => ({ id, slug, name: slug.toUpperCase(), coverUrl: null, year: 2020, rating: 80, genres: [], platformFamilies: ["pc"] });
const LIST = {
  id: 7, slug: "co-op-no-sofa", title: "Co-op no sofá", author: "Ana S.", authorHandle: "ana-s-ana12345", gameCount: 2, likes: 3, covers: [null, null],
  isPublic: true, hidden: false, updatedAt: Date.UTC(2026, 11, 20), description: "Para jogar com a família.", numbered: true,
  items: [{ game: g(1, "overcooked"), note: "Caos garantido." }, { game: g(2, "it-takes-two"), note: "" }], mine: false, likedByMe: false, createdAt: 1,
};
const params = (id: string) => ({ params: Promise.resolve({ id }) });

beforeEach(() => {
  for (const f of Object.values(m)) f.mockReset();
});

describe("página da lista", () => {
  it("mostra título, autor, descrição, jogos numerados com comentário e dados para o Google", async () => {
    m.getList.mockResolvedValue(LIST);
    const { container } = render(await ListPage(params("7-co-op-no-sofa")));
    expect(screen.getByRole("heading", { level: 1, name: "Co-op no sofá" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ana S." })).toHaveAttribute("href", "/u/ana-s-ana12345");
    expect(screen.getByText("Para jogar com a família.")).toBeInTheDocument();
    expect(screen.getByText("Caos garantido.")).toBeInTheDocument();
    expect(screen.getByText("1º")).toBeInTheDocument();
    const ld = JSON.parse(container.querySelector('script[type="application/ld+json"]')!.textContent!);
    expect(ld).toMatchObject({ "@type": "ItemList", numberOfItems: 2 });
    expect(m.getList).toHaveBeenCalledWith(expect.anything(), 7, null);
  });

  it("endereço com nome errado redireciona para o certo", async () => {
    m.getList.mockResolvedValue(LIST);
    await expect(ListPage(params("7-nome-antigo"))).rejects.toThrow("REDIRECT");
    expect(m.permanentRedirect).toHaveBeenCalledWith("/listas/7-co-op-no-sofa");
  });

  it("lista que não é pública: o dono vê pelo navegador", async () => {
    m.getList.mockResolvedValue(null);
    render(await ListPage(params("7-x")));
    expect(screen.getByText("privada 7")).toBeInTheDocument();
    expect((await generateMetadata(params("7-x"))).robots).toEqual({ index: false });
  });

  it("título e descrição para o Google", async () => {
    m.getList.mockResolvedValue({ ...LIST, description: "" });
    const meta = await generateMetadata(params("7-co-op-no-sofa"));
    expect(meta.title).toBe("Co-op no sofá — lista de Ana S. — SavePoint");
    expect(meta.description).toBe("2 jogos escolhidos por Ana S.: OVERCOOKED, IT-TAKES-TWO.");
  });
});

describe("página /listas", () => {
  it("mostra as abas, os cards e o botão de criar", async () => {
    m.browseLists.mockResolvedValue({ lists: [LIST], hasMore: true });
    render(await ListasPage({ searchParams: Promise.resolve({ aba: "novas" }) }));
    expect(m.browseLists).toHaveBeenCalledWith(expect.anything(), { tab: "novas", page: 1 });
    expect(screen.getByRole("link", { name: "Novas" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Criar lista" })).toHaveAttribute("href", "/listas/nova");
    const card = screen.getByRole("link", { name: /Co-op no sofá/ });
    expect(card).toHaveAttribute("href", "/listas/7-co-op-no-sofa");
    expect(within(card).getByText(/2 jogos/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Mais listas →" })).toHaveAttribute("href", "/listas?aba=novas&pagina=2");
  });

  it("sem listas, convida a criar a primeira", async () => {
    m.browseLists.mockResolvedValue({ lists: [], hasMore: false });
    render(await ListasPage({ searchParams: Promise.resolve({}) }));
    expect(screen.getByText(/criar a primeira/)).toBeInTheDocument();
  });
});
