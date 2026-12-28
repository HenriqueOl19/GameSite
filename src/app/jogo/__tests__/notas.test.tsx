import { render, screen, within } from "@testing-library/react";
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

import CriticaPage, { generateMetadata as criticaMeta } from "../[slug]/critica/page";
import JogadoresPage, { generateMetadata as jogadoresMeta } from "../[slug]/jogadores/page";

const params = { params: Promise.resolve({ slug: "elden-ring" }) };
const STEAM = { ...FULL, stores: [{ store: "steam" as const, label: "Steam", url: "https://store.steampowered.com/app/1245620" }] };
const DS3 = { id: 5, slug: "ds3", name: "Dark Souls III", coverUrl: null, year: 2016, rating: 89, genres: [], platformFamilies: [] };

beforeEach(() => {
  getJogo.mockReset();
});

describe("página da nota da crítica", () => {
  it("título da aba", async () => {
    getJogo.mockResolvedValue(FULL);
    expect((await criticaMeta(params)).title).toBe("Nota da crítica de Elden Ring — SavePoint");
    expect((await criticaMeta(params)).alternates?.canonical).toBe("/jogo/elden-ring/critica");
  });

  it("medidor da crítica, faixa, cartão dos jogadores, comparação e OpenCritic — sem Steam", async () => {
    getJogo.mockResolvedValue({ ...STEAM, franchiseGames: [DS3] });
    render(await CriticaPage(params));
    expect(screen.getByRole("heading", { level: 1, name: "Nota da crítica de Elden Ring" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Voltar para o jogo/ })).toHaveAttribute("href", "/jogo/elden-ring");
    expect(screen.getByRole("img", { name: "Crítica: 97 de 100" })).toBeInTheDocument();
    expect(screen.getByText("Aclamado", { selector: "p" })).toBeInTheDocument();
    expect(screen.getByText("10 análises")).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Faixa: Aclamado (90 a 100)" })).toBeInTheDocument();
    const other = screen.getByRole("link", { name: /Nota dos jogadores: 94/ });
    expect(other).toHaveAttribute("href", "/jogo/elden-ring/jogadores");
    expect(within(other).getByText("Crítica e jogadores concordam")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Dark Souls III: 89/ })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Análises da crítica no OpenCritic (abre em nova aba)" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /Avaliações de jogadores/ })).toBeNull();
    expect(screen.queryByTestId("steam")).toBeNull();
  });

  it("sem nota da crítica, avisa e não quebra", async () => {
    getJogo.mockResolvedValue({ ...FULL, ratings: { critics: null, players: { score: 70, count: 3 } } });
    render(await CriticaPage(params));
    expect(screen.getByText("A crítica ainda não deu nota a este jogo.")).toBeInTheDocument();
    expect(screen.queryByText(/concordam|gostou mais|gostaram mais/)).toBeNull();
  });

  it("jogo inexistente leva ao 404", async () => {
    getJogo.mockResolvedValue(null);
    await expect(CriticaPage(params)).rejects.toThrow("NEXT_NOT_FOUND");
  });
});

describe("página da nota dos jogadores", () => {
  it("título da aba", async () => {
    getJogo.mockResolvedValue(FULL);
    expect((await jogadoresMeta(params)).title).toBe("Nota dos jogadores de Elden Ring — SavePoint");
    expect((await jogadoresMeta(params)).alternates?.canonical).toBe("/jogo/elden-ring/jogadores");
  });

  it("medidor dos jogadores, avaliações da Steam e link para a Steam", async () => {
    getJogo.mockResolvedValue(STEAM);
    render(await JogadoresPage(params));
    expect(screen.getByRole("heading", { level: 1, name: "Nota dos jogadores de Elden Ring" })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Jogadores: 94 de 100" })).toBeInTheDocument();
    expect(screen.getByText("2.388 avaliações")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Nota da crítica: 97/ })).toHaveAttribute("href", "/jogo/elden-ring/critica");
    expect(screen.getByTestId("steam")).toHaveTextContent("1245620");
    expect(screen.getByRole("link", { name: "Avaliações de jogadores na Steam (abre em nova aba)" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /OpenCritic/ })).toBeNull();
  });

  it("sem Steam, sem seção da Steam e link para o Metacritic", async () => {
    getJogo.mockResolvedValue(FULL);
    render(await JogadoresPage(params));
    expect(screen.queryByTestId("steam")).toBeNull();
    expect(screen.getByRole("link", { name: "Avaliações de jogadores no Metacritic (abre em nova aba)" })).toBeInTheDocument();
  });

  it("sem nota dos jogadores, avisa", async () => {
    getJogo.mockResolvedValue({ ...FULL, ratings: { critics: null, players: null } });
    render(await JogadoresPage(params));
    expect(screen.getByText("Os jogadores ainda não deram nota a este jogo.")).toBeInTheDocument();
  });
});
