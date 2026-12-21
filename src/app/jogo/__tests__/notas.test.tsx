import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { FULL } from "./fixture";

const getJogo = vi.fn();
vi.mock("@/lib/catalog/catalog", () => ({ getJogo: (slug: string) => getJogo(slug) }));
const notFound = vi.fn(() => {
  throw new Error("NEXT_NOT_FOUND");
});
vi.mock("next/navigation", () => ({ notFound: () => notFound() }));

vi.mock("@/components/SteamReviews", () => ({
  SteamReviews: ({ appId }: { appId: number }) => <p data-testid="steam">{appId}</p>,
  SteamReviewsSkeleton: () => null,
}));

import Page, { generateMetadata } from "../[slug]/notas/page";

const renderPage = async () => render(await Page({ params: Promise.resolve({ slug: "elden-ring" }) }));

beforeEach(() => {
  getJogo.mockReset();
});

describe("página de notas", () => {
  it("título da aba", async () => {
    getJogo.mockResolvedValue(FULL);
    expect((await generateMetadata({ params: Promise.resolve({ slug: "elden-ring" }) })).title).toBe(
      "Notas de Elden Ring — GameSite",
    );
  });

  it("medidores com veredito, contagens, comparação e links", async () => {
    getJogo.mockResolvedValue({
      ...FULL,
      franchiseGames: [{ id: 5, slug: "ds3", name: "Dark Souls III", coverUrl: null, year: 2016, rating: 89, genres: [], platformFamilies: [] }],
    });
    await renderPage();
    expect(screen.getByRole("heading", { level: 1, name: "Notas de Elden Ring" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Voltar para o jogo/ })).toHaveAttribute("href", "/jogo/elden-ring");
    expect(screen.getByRole("img", { name: "Crítica: 97 de 100" })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Jogadores: 94 de 100" })).toBeInTheDocument();
    expect(screen.getAllByText("Aclamado")).toHaveLength(2);
    expect(screen.getByText("10 análises")).toBeInTheDocument();
    expect(screen.getByText("2.388 avaliações")).toBeInTheDocument();
    expect(screen.getByText("Crítica e jogadores concordam")).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "Comparado com jogos parecidos" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Dark Souls III: 89/ })).toHaveAttribute("href", "/jogo/ds3");
    expect(screen.getByRole("link", { name: "Análises da crítica no OpenCritic (abre em nova aba)" })).toHaveAttribute("target", "_blank");
  });

  it("sem nenhuma nota, avisa e não quebra", async () => {
    getJogo.mockResolvedValue({ ...FULL, rating: null, ratings: { critics: null, players: null } });
    await renderPage();
    expect(screen.getByText("Este jogo ainda não tem notas.")).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Comparado com jogos parecidos" })).toBeNull();
  });

  it("só uma nota: o outro lado diz que ainda não tem", async () => {
    getJogo.mockResolvedValue({ ...FULL, ratings: { critics: null, players: { score: 70, count: 3 } } });
    await renderPage();
    expect(screen.getByText("Ainda sem nota")).toBeInTheDocument();
    expect(screen.queryByText(/concordam|gostou mais|gostaram mais/)).toBeNull();
  });

  it("jogo inexistente leva ao 404", async () => {
    getJogo.mockResolvedValue(null);
    await expect(renderPage()).rejects.toThrow("NEXT_NOT_FOUND");
  });

  it("com loja Steam, mostra a seção de avaliações da Steam; sem, não", async () => {
    getJogo.mockResolvedValue({ ...FULL, stores: [{ store: "steam", label: "Steam", url: "https://store.steampowered.com/app/1245620" }] });
    const { unmount } = await renderPage();
    expect(screen.getByTestId("steam")).toHaveTextContent("1245620");
    unmount();
    getJogo.mockResolvedValue(FULL);
    await renderPage();
    expect(screen.queryByTestId("steam")).toBeNull();
  });
});
