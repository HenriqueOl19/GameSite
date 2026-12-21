import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const getJogosDoEstilo = vi.fn();
vi.mock("@/lib/catalog/catalog", () => ({
  getJogosDoEstilo: (style: unknown, sort: string, page: number) => getJogosDoEstilo(style, sort, page),
}));

const notFound = vi.fn(() => {
  throw new Error("NEXT_NOT_FOUND");
});
vi.mock("next/navigation", () => ({ notFound: () => notFound() }));

import Page from "../[slug]/page";

const game = (id: number) => ({ id, slug: `j${id}`, name: `Jogo ${id}`, coverUrl: null, year: 2026, rating: null, genres: [], platformFamilies: [] });

const renderPage = async (slug: string, searchParams: Record<string, string> = {}) =>
  render(await Page({ params: Promise.resolve({ slug }), searchParams: Promise.resolve(searchParams) }));

beforeEach(() => {
  getJogosDoEstilo.mockReset().mockResolvedValue({ games: [game(1)], hasMore: false });
  notFound.mockClear();
});

describe("página do estilo", () => {
  it("estilo desconhecido leva à página 404", async () => {
    await expect(renderPage("nao-existe")).rejects.toThrow("NEXT_NOT_FOUND");
  });

  it("mostra o nome e a descrição do estilo", async () => {
    await renderPage("soulslike");
    expect(screen.getByRole("heading", { level: 1, name: "Soulslike" })).toBeInTheDocument();
    expect(screen.getByText(/combate punitivo/)).toBeInTheDocument();
  });

  it("estilo sem descrição não mostra o parágrafo", async () => {
    await renderPage("luta");
    expect(screen.queryByTestId("style-description")).toBeNull();
  });

  it("ordem inválida vira 'em-alta' e página inválida vira 1", async () => {
    await renderPage("soulslike", { ordem: "xyz", pagina: "abc" });
    expect(getJogosDoEstilo).toHaveBeenCalledWith(expect.objectContaining({ slug: "soulslike" }), "em-alta", 1);
  });

  it("repassa ordem e página válidas", async () => {
    await renderPage("soulslike", { ordem: "melhores", pagina: "3" });
    expect(getJogosDoEstilo).toHaveBeenCalledWith(expect.anything(), "melhores", 3);
  });

  it("as abas são links e a ativa tem aria-current", async () => {
    await renderPage("soulslike", { ordem: "lancamentos" });
    expect(screen.getByRole("link", { name: "Em alta agora" })).toHaveAttribute("href", "/estilo/soulslike?ordem=em-alta");
    expect(screen.getByRole("link", { name: "Mais bem avaliados" })).toHaveAttribute(
      "href",
      "/estilo/soulslike?ordem=melhores",
    );
    const ativa = screen.getByRole("link", { name: "Lançamentos" });
    expect(ativa).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Em alta agora" })).not.toHaveAttribute("aria-current");
  });

  it("com mais jogos mostra 'Carregar mais' para a próxima página", async () => {
    getJogosDoEstilo.mockResolvedValue({ games: [game(1)], hasMore: true });
    await renderPage("soulslike", { ordem: "melhores", pagina: "2" });
    expect(screen.getByRole("link", { name: "Carregar mais" })).toHaveAttribute(
      "href",
      "/estilo/soulslike?ordem=melhores&pagina=3",
    );
  });

  it("se o IGDB falhar, mostra uma mensagem amigável em vez de quebrar", async () => {
    getJogosDoEstilo.mockRejectedValue(new Error("fora do ar"));
    await renderPage("soulslike");
    expect(screen.getByText("Não foi possível carregar os jogos agora.")).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1, name: "Soulslike" })).toBeInTheDocument();
  });

  it("sem jogos mostra a mensagem de vazio", async () => {
    getJogosDoEstilo.mockResolvedValue({ games: [], hasMore: false });
    await renderPage("soulslike");
    expect(screen.getByText("Nenhum jogo encontrado neste estilo.")).toBeInTheDocument();
  });
});
