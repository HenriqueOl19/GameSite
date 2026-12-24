import { render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { FULL } from "@/app/jogo/__tests__/fixture";
import { compareStore, setCompare } from "@/lib/browser/comparar";
import type { GameDetail } from "@/lib/catalog/types";

const getJogo = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
const getPrecos = vi.fn();
vi.mock("@/lib/precos/precos", async () => ({ ...(await vi.importActual<object>("@/lib/precos/formato")), getPrecos: (ids: unknown) => getPrecos(ids) }));
vi.mock("@/lib/catalog/catalog", () => ({ getJogo: (slug: string) => getJogo(slug) }));
const getAssinaturas = vi.fn();
vi.mock("@/lib/precos/assinaturas", () => ({ getAssinaturas: (ids: unknown) => getAssinaturas(ids) }));

import Page, { generateMetadata } from "../page";

const HADES: GameDetail = {
  ...FULL,
  id: 2,
  slug: "hades",
  name: "Hades",
  ratings: { critics: { score: 93, count: 10 }, players: { score: 90, count: 100 } },
  timeToBeat: { hastily: 20 * 3600, normally: null, completely: null, count: 50 },
};
const GAMES: Record<string, GameDetail> = { "elden-ring": FULL, hades: HADES };

beforeEach(() => {
  getPrecos.mockReset();
  getPrecos.mockResolvedValue([]);
  getAssinaturas.mockReset();
  getAssinaturas.mockResolvedValue([]);
  getJogo.mockReset();
  getJogo.mockImplementation(async (slug: string) => GAMES[slug] ?? null);
});

const renderPage = async (jogos?: string) =>
  render(await Page({ searchParams: Promise.resolve(jogos === undefined ? {} : { jogos }) }));

describe("página de comparação", () => {
  it("mostra a tabela com uma coluna por jogo e todas as linhas", async () => {
    await renderPage("elden-ring,hades");
    expect(getJogo).toHaveBeenCalledTimes(2);
    const table = screen.getByRole("table");
    expect(within(table).getByRole("link", { name: "Elden Ring" })).toHaveAttribute("href", "/jogo/elden-ring");
    expect(within(table).getByRole("link", { name: "Hades" })).toHaveAttribute("href", "/jogo/hades");
    expect(within(table).getAllByRole("rowheader").map((th) => th.textContent)).toEqual([
      "Nota da crítica", "Nota dos jogadores", "Menor preço", "Assinaturas", "Lançamento", "Estúdio", "Plataformas", "Português", "Classificação", "Tempo para zerar", "Modos de jogo", "Estilos",
    ]);
  });

  it("destaca o melhor de cada linha com texto", async () => {
    await renderPage("elden-ring,hades");
    const critics = screen.getByRole("row", { name: /Nota da crítica/ });
    const cells = within(critics).getAllByRole("cell");
    expect(cells[0]).toHaveTextContent("Maior nota"); // Elden Ring 97
    expect(cells[1]).not.toHaveTextContent("Maior nota");
    expect(within(screen.getByRole("row", { name: /Tempo para zerar/ })).getAllByRole("cell")[1]).toHaveTextContent("Mais curto");
    expect(within(screen.getByRole("row", { name: /Plataformas/ })).getAllByText("Mais plataformas")).toHaveLength(2);
    expect(within(screen.getByRole("row", { name: /Português/ })).getAllByText("Melhor em português")).toHaveLength(2);
  });

  it("'Tirar' leva à comparação sem aquele jogo", async () => {
    await renderPage("elden-ring,hades");
    expect(screen.getByRole("link", { name: "Tirar Hades" })).toHaveAttribute("href", "/comparar?jogos=elden-ring");
  });

  it("ignora slug inexistente e falha do IGDB", async () => {
    getJogo.mockImplementation(async (slug: string) => {
      if (slug === "quebrado") throw new Error("fora");
      return GAMES[slug] ?? null;
    });
    const { unmount } = await renderPage("elden-ring,nao-existe,hades");
    expect(screen.getAllByRole("link", { name: /^Tirar / })).toHaveLength(2);
    unmount();
    await renderPage("elden-ring,quebrado,hades");
    expect(screen.getAllByRole("link", { name: /^Tirar / })).toHaveLength(2);
  });

  it("com 1 jogo, mantém o jogo e oferece adicionar outro", async () => {
    await renderPage("elden-ring,nao-existe");
    const table = screen.getByRole("table");
    expect(within(table).getByRole("link", { name: "Elden Ring" })).toBeInTheDocument();
    expect(within(table).getByRole("searchbox", { name: "Adicionar jogo à comparação" })).toBeInTheDocument();
    expect(screen.getByText("Adicione mais 1 jogo para comparar")).toBeInTheDocument();
    expect(screen.queryByText(/Escolha pelo menos 2 jogos/)).not.toBeInTheDocument();
    expect(screen.queryByText("Maior nota")).not.toBeInTheDocument();
  });

  it("com 2 jogos há lugar para um 3º; com 3, não", async () => {
    const { unmount } = await renderPage("elden-ring,hades");
    expect(screen.getByRole("searchbox", { name: "Adicionar jogo à comparação" })).toBeInTheDocument();
    unmount();
    GAMES.celeste = { ...HADES, id: 3, slug: "celeste", name: "Celeste" };
    await renderPage("elden-ring,hades,celeste");
    expect(screen.queryByRole("searchbox", { name: "Adicionar jogo à comparação" })).not.toBeInTheDocument();
    delete GAMES.celeste;
  });

  it("sem nenhum jogo válido pede jogos e oferece a busca", async () => {
    await renderPage("nao-existe");
    expect(screen.getByText(/Escolha pelo menos 2 jogos para comparar/)).toBeInTheDocument();
    expect(screen.getByRole("searchbox", { name: "Adicionar jogo à comparação" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ver jogos em alta" })).toHaveAttribute("href", "/em-alta");
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });

  it("sem parâmetro não consulta e pede jogos", async () => {
    await renderPage();
    expect(getJogo).not.toHaveBeenCalled();
    expect(screen.getByText(/Escolha pelo menos 2 jogos/)).toBeInTheDocument();
  });

  it("título da aba com os nomes", async () => {
    const meta = await generateMetadata({ searchParams: Promise.resolve({ jogos: "elden-ring,hades" }) });
    expect(meta.title).toBe("Comparar: Elden Ring × Hades — SavePoint");
    expect(meta.openGraph?.images).toEqual(["/api/og/comparar?jogos=elden-ring,hades"]);
  });

  describe("sincronia com a seleção salva", () => {
    const saved = [
      { id: 1, slug: "elden-ring", name: "Elden Ring", coverUrl: null },
      { id: 2, slug: "hades", name: "Hades", coverUrl: null },
      { id: 3, slug: "celeste", name: "Celeste", coverUrl: null },
    ];
    beforeEach(() => {
      setCompare(saved);
    });

    it("tirar um jogo de uma comparação de 2 atualiza a seleção", async () => {
      await renderPage("elden-ring");
      expect(compareStore.get()?.map((i) => i.slug)).toEqual(["elden-ring"]);
    });

    it("falha do IGDB não apaga jogos da seleção", async () => {
      getJogo.mockImplementation(async (slug: string) => {
        if (slug === "celeste") throw new Error("fora");
        return GAMES[slug] ?? null;
      });
      await renderPage("elden-ring,hades,celeste");
      expect(screen.getByRole("table")).toBeInTheDocument();
      expect(compareStore.get()?.map((i) => i.slug)).toEqual(["elden-ring", "hades", "celeste"]);
    });

    it("IGDB fora do ar mostra o aviso de falha, não 'escolha 2 jogos'", async () => {
      getJogo.mockRejectedValue(new Error("fora"));
      await renderPage("elden-ring,hades");
      expect(screen.getByText("Não foi possível carregar os jogos agora.")).toBeInTheDocument();
      expect(screen.queryByText(/Escolha pelo menos 2 jogos/)).not.toBeInTheDocument();
      expect(compareStore.get()).toHaveLength(3);
    });
  });

  it("linha 'Assinaturas' com os selos; sem assinatura, traço", async () => {
    getAssinaturas.mockResolvedValueOnce(["game-pass", "ps-plus"]).mockResolvedValueOnce([]);
    await renderPage("elden-ring,hades");
    const cells = within(screen.getByRole("row", { name: /Assinaturas/ })).getAllByRole("cell");
    expect(cells[0]).toHaveTextContent("Game Pass");
    expect(cells[0]).toHaveTextContent("PS Plus Extra");
    expect(cells[1]).toHaveTextContent("—");
  });

  it("linha 'Menor preço' com a loja e o destaque 'Mais barato'", async () => {
    const p = (store: string, label: string, final: number) => ({ store, label, url: "https://x", final, initial: final, discountPercent: 0, free: false });
    getPrecos.mockResolvedValueOnce([p("steam", "Steam", 17842), p("xbox", "Xbox", 19000)]).mockResolvedValueOnce([p("gog", "GOG", 2499)]);
    await renderPage("elden-ring,hades");
    const cells = within(screen.getByRole("row", { name: /Menor preço/ })).getAllByRole("cell");
    expect(cells[0].textContent?.replace(/\s/g, " ")).toContain("R$ 178,42 na Steam");
    expect(cells[1].textContent?.replace(/\s/g, " ")).toContain("R$ 24,99 na GOG");
    expect(cells[1]).toHaveTextContent("Mais barato");
    expect(cells[0]).not.toHaveTextContent("Mais barato");
  });

  it("falha dos preços não quebra a comparação", async () => {
    getPrecos.mockRejectedValue(new Error("fora"));
    await renderPage("elden-ring,hades");
    expect(within(screen.getByRole("row", { name: /Menor preço/ })).getAllByRole("cell")[0]).toHaveTextContent("—");
  });

  it("uma loja travada não segura a comparação: depois de 3 s segue sem preço", async () => {
    vi.useFakeTimers();
    try {
      getPrecos.mockReturnValue(new Promise(() => {}));
      const pending = Page({ searchParams: Promise.resolve({ jogos: "elden-ring,hades" }) });
      await vi.advanceTimersByTimeAsync(3100);
      render(await pending);
      expect(within(screen.getByRole("row", { name: /Menor preço/ })).getAllByRole("cell")[0]).toHaveTextContent("—");
    } finally {
      vi.useRealTimers();
    }
  });
});
