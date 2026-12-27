import { render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const getJogosDoEstilo = vi.fn();
vi.mock("@/lib/catalog/catalog", () => ({
  getJogosDoEstilo: (style: unknown, sort: string, page: number, now: unknown, filters: unknown) => getJogosDoEstilo(style, sort, page, now, filters),
}));

const notFound = vi.fn(() => {
  throw new Error("NEXT_NOT_FOUND");
});
vi.mock("next/navigation", () => ({ notFound: () => notFound() }));

const getMyConsoles = vi.fn();
vi.mock("@/lib/plataformas/consolesServidor", () => ({ getMyConsoles: () => getMyConsoles() }));

import Page from "../[slug]/page";

const game = (id: number) => ({ id, slug: `j${id}`, name: `Jogo ${id}`, coverUrl: null, year: 2026, rating: null, genres: [], platformFamilies: [] });

const renderPage = async (slug: string, searchParams: Record<string, string> = {}) =>
  render(await Page({ params: Promise.resolve({ slug }), searchParams: Promise.resolve(searchParams) }));

beforeEach(() => {
  getJogosDoEstilo.mockReset().mockResolvedValue({ games: [game(1)], hasMore: false });
  notFound.mockClear();
  getMyConsoles.mockReset().mockResolvedValue([]);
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
    expect(getJogosDoEstilo).toHaveBeenCalledWith(expect.objectContaining({ slug: "soulslike" }), "em-alta", 1, expect.any(Date), expect.anything());
  });

  it("repassa ordem e página válidas", async () => {
    await renderPage("soulslike", { ordem: "melhores", pagina: "3" });
    expect(getJogosDoEstilo).toHaveBeenCalledWith(expect.anything(), "melhores", 3, expect.any(Date), expect.anything());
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

  describe("filtros", () => {
    it("formulário com os filtros da busca, sem nome nem estilo, guardando a ordem", async () => {
      await renderPage("soulslike", { ordem: "melhores", plataforma: "pc", nota: "80" });
      const form = screen.getByRole("search", { name: "Filtrar jogos de Soulslike" });
      expect(form).toHaveAttribute("action", "/estilo/soulslike");
      expect(within(form).getByLabelText("Plataforma")).toHaveValue("pc");
      expect(within(form).getByLabelText("Nota mínima")).toHaveValue("80");
      for (const l of ["Ano de", "Ano até", "Classificação até", "Com amigos", "Com português (interface, legenda ou áudio)", "Incluso no Game Pass"])
        expect(within(form).getByLabelText(l)).toBeInTheDocument();
      expect(within(form).queryByLabelText("Nome do jogo")).toBeNull();
      expect(within(form).queryByLabelText("Estilo")).toBeNull();
      expect(form.querySelector('input[type="hidden"][name="ordem"]')).toHaveValue("melhores");
      expect(within(form).getByRole("button", { name: "Aplicar filtros" })).toBeInTheDocument();
    });

    it("repassa os filtros, mostra as etiquetas e mantém os filtros na ordem e no Carregar mais", async () => {
      getJogosDoEstilo.mockResolvedValue({ games: [game(1)], hasMore: true });
      await renderPage("soulslike", { ordem: "melhores", plataforma: "pc", nota: "80" });
      const filters = getJogosDoEstilo.mock.calls[0][4];
      expect(filters).toMatchObject({ platform: "pc", minRating: 80 });
      const chips = screen.getByRole("list", { name: "Filtros ativos" });
      expect(within(chips).getByRole("link", { name: "Tirar filtro: PC" })).toHaveAttribute("href", "/estilo/soulslike?ordem=melhores&nota=80");
      expect(screen.getByRole("link", { name: "Lançamentos" })).toHaveAttribute("href", "/estilo/soulslike?ordem=lancamentos&plataforma=pc&nota=80");
      expect(screen.getByRole("link", { name: "Carregar mais" })).toHaveAttribute("href", "/estilo/soulslike?ordem=melhores&plataforma=pc&nota=80&pagina=2");
      expect(screen.getByRole("button", { name: /Filtros \(2\)/ })).toBeInTheDocument();
    });

    it("sem resultado com filtros: explica e oferece limpar; em alta sugere as outras ordens", async () => {
      getJogosDoEstilo.mockResolvedValue({ games: [], hasMore: false });
      await renderPage("soulslike", { gp: "1" });
      expect(screen.getByText("Nenhum jogo de Soulslike combina com esses filtros.")).toBeInTheDocument();
      expect(screen.getByText(/Em alta agora.*só olha os lançamentos recentes/)).toBeInTheDocument();
      expect(screen.getAllByRole("link", { name: "Limpar filtros" })[0]).toHaveAttribute("href", "/estilo/soulslike?ordem=em-alta");
    });

    it("sem filtros não mostra etiquetas", async () => {
      await renderPage("soulslike");
      expect(screen.queryByRole("list", { name: "Filtros ativos" })).toBeNull();
    });
  });

  it("com consoles salvos, filtra por eles e 'Limpar filtros' leva a todas as plataformas", async () => {
    getMyConsoles.mockResolvedValue(["nintendo"]);
    getJogosDoEstilo.mockResolvedValue({ games: [], hasMore: false });
    await renderPage("soulslike", { ordem: "melhores" });
    expect(getJogosDoEstilo).toHaveBeenCalledWith(expect.anything(), "melhores", 1, expect.any(Date), expect.objectContaining({ mine: ["nintendo"] }));
    expect(screen.getByRole("link", { name: "Tirar filtro: Seus consoles" })).toHaveAttribute("href", "/estilo/soulslike?ordem=melhores&plataforma=todas");
    for (const link of screen.getAllByRole("link", { name: "Limpar filtros" })) {
      expect(link).toHaveAttribute("href", "/estilo/soulslike?ordem=melhores&plataforma=todas");
    }
  });
});
