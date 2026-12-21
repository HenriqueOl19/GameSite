import { render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { GameDetail } from "@/lib/catalog/types";

const getJogo = vi.fn();
vi.mock("@/lib/catalog/catalog", () => ({ getJogo: (slug: string) => getJogo(slug) }));

const notFound = vi.fn(() => {
  throw new Error("NEXT_NOT_FOUND");
});
vi.mock("next/navigation", () => ({ notFound: () => notFound() }));

// O resumo é um Server Component assíncrono (tradução pelo DeepL), que o jsdom não renderiza:
// aqui ele vira um componente simples que mostra o texto original.
vi.mock("@/components/GameSummaryText", () => ({
  GameSummaryText: ({ text }: { text: string }) => <p data-testid="resumo">{text}</p>,
  SummarySkeleton: () => null,
}));

const traduzirResumo = vi.fn(async (text: string) => ({ text: `PT: ${text}`, translated: true }));
vi.mock("@/lib/translate/deepl", () => ({ traduzirResumo: (t: string) => traduzirResumo(t) }));

import Page, { generateMetadata } from "../[slug]/page";

const FULL: GameDetail = {
  id: 1,
  slug: "elden-ring",
  name: "Elden Ring",
  coverUrl: "https://images.igdb.com/igdb/image/upload/t_cover_big/co.jpg",
  year: 2022,
  rating: 94,
  genres: ["Role-playing (RPG)"],
  platformFamilies: ["pc", "playstation"],
  summary: "Rise, Tarnished.",
  heroUrl: "https://images.igdb.com/igdb/image/upload/t_1080p/ar.jpg",
  developer: "FromSoftware",
  platforms: [
    { family: "pc", available: true, versions: ["Windows"] },
    { family: "playstation", available: true, versions: ["PS5"] },
    { family: "xbox", available: false, versions: [] },
    { family: "nintendo", available: false, versions: [] },
    { family: "mobile", available: false, versions: [] },
  ],
  otherPlatforms: [],
  portuguese: { kind: "pt-BR", interface: true, subtitles: true, audio: false },
  classInd: "16",
  gameModes: [1, 2, 3],
  timeToBeat: null,
  release: { timestamp: 1645747200, year: 2022, month: 2, quarter: null, precision: "day" },
  ratings: { critics: { score: 97, count: 10 }, players: { score: 94, count: 2388 } },
  stores: [],
  officialLinks: [],
  perspectives: ["Terceira pessoa"],
  engines: ["Dantelion"],
  videos: [{ videoId: "E3Huy2cdih0", label: "Gameplay" }],
  extras: { expansions: [], dlcs: [], remakes: [] },
  series: null,
  developerId: null,
  franchiseGames: [],
  studioGames: [],
  tags: [
    { name: "RPG", styleSlug: "rpg" },
    { name: "Something", styleSlug: null },
  ],
  screenshots: ["https://images.igdb.com/igdb/image/upload/t_1080p/sc1.jpg"],
  similar: [{ id: 2, slug: "dark-souls-iii", name: "Dark Souls III", coverUrl: null, year: 2016, rating: 89, genres: [], platformFamilies: [] }],
};

const renderPage = async (slug: string) => render(await Page({ params: Promise.resolve({ slug }) }));

beforeEach(() => {
  getJogo.mockReset();
  notFound.mockClear();
});

describe("título da página do jogo", () => {
  it("usa o nome do jogo e monta a prévia para redes sociais", async () => {
    getJogo.mockResolvedValue(FULL);
    const meta = await generateMetadata({ params: Promise.resolve({ slug: "elden-ring" }) });
    expect(meta.title).toBe("Elden Ring — GameSite");
    const og = meta.openGraph as { title: string; description: string; images: { url: string }[] };
    expect(og.title).toBe("Elden Ring — GameSite");
    expect(og.images[0].url).toBe(FULL.heroUrl);
    expect(og.description).toBe(`PT: ${FULL.summary}`);
    expect((meta.twitter as { card: string }).card).toBe("summary_large_image");
  });

  it("sem arte de fundo, a prévia usa a capa", async () => {
    getJogo.mockResolvedValue({ ...FULL, heroUrl: null });
    const meta = await generateMetadata({ params: Promise.resolve({ slug: "elden-ring" }) });
    expect((meta.openGraph as { images: { url: string }[] }).images[0].url).toBe(FULL.coverUrl);
  });

  it("se o IGDB falhar, usa um título neutro (não 'não encontrado')", async () => {
    getJogo.mockRejectedValue(new Error("fora do ar"));
    await expect(generateMetadata({ params: Promise.resolve({ slug: "elden-ring" }) })).resolves.toEqual({
      title: "GameSite",
    });
  });
});

describe("página do jogo", () => {
  it("slug inexistente leva à página 404", async () => {
    getJogo.mockResolvedValue(null);
    await expect(renderPage("nao-existe")).rejects.toThrow("NEXT_NOT_FOUND");
    expect(notFound).toHaveBeenCalled();
  });

  it("mostra nome, nota, ano, desenvolvedor, plataformas e resumo", async () => {
    getJogo.mockResolvedValue(FULL);
    await renderPage("elden-ring");
    expect(screen.getByRole("heading", { level: 1, name: "Elden Ring" })).toBeInTheDocument();
    expect(screen.getByText("94")).toBeInTheDocument();
    expect(screen.getByText(/2022/)).toBeInTheDocument();
    expect(screen.getByText(/FromSoftware/)).toBeInTheDocument();
    expect(screen.getByText("PS5")).toBeInTheDocument();
    expect(screen.getByText("Rise, Tarnished.")).toBeInTheDocument();
  });

  it("tags com estilo viram links para a página do estilo", async () => {
    getJogo.mockResolvedValue(FULL);
    await renderPage("elden-ring");
    expect(screen.getByRole("link", { name: "RPG" })).toHaveAttribute("href", "/estilo/rpg");
    expect(screen.queryByRole("link", { name: "Something" })).toBeNull();
    expect(screen.getByText("Something")).toBeInTheDocument();
  });

  it("mostra o trailer (miniatura do YouTube) e os parecidos", async () => {
    getJogo.mockResolvedValue(FULL);
    const { container } = await renderPage("elden-ring");
    expect(screen.getByRole("heading", { level: 2, name: "Trailers e imagens" })).toBeInTheDocument();
    expect(container.querySelector('img[src="https://i.ytimg.com/vi/E3Huy2cdih0/hqdefault.jpg"]')).not.toBeNull();
    const similar = screen.getByRole("heading", { name: "Se você curtiu este, experimente" }).closest("section")!;
    expect(within(similar).getByRole("link", { name: /Dark Souls III/ })).toHaveAttribute("href", "/jogo/dark-souls-iii");
  });

  it("sem trailer, imagens nem parecidos, as seções somem e a página não quebra", async () => {
    getJogo.mockResolvedValue({ ...FULL, videos: [], screenshots: [], similar: [], summary: null, rating: null });
    await renderPage("elden-ring");
    expect(screen.queryByRole("heading", { name: "Trailers e imagens" })).toBeNull();
    expect(screen.queryByRole("heading", { name: "Se você curtiu este, experimente" })).toBeNull();
    expect(screen.getByRole("heading", { level: 1, name: "Elden Ring" })).toBeInTheDocument();
  });

  it("a nota tem a cor da faixa e as imagens abrem pela galeria", async () => {
    getJogo.mockResolvedValue(FULL);
    await renderPage("elden-ring");
    expect(screen.getByText("94")).toHaveAttribute("data-tone", "high");
    expect(screen.getByRole("button", { name: "Abrir imagem 1 de 1" })).toBeInTheDocument();
  });

  it("as plataformas aparecem na faixa de ícones, sem os nomes longos do IGDB", async () => {
    getJogo.mockResolvedValue(FULL);
    await renderPage("elden-ring");
    expect(screen.getByRole("list", { name: "Plataformas" })).toBeInTheDocument();
    expect(screen.getByText("PlayStation: disponível em PS5")).toBeInTheDocument();
    expect(screen.queryByText(/PlayStation 5/)).toBeNull();
  });

  it("mostra os cartões de português e classificação indicativa", async () => {
    getJogo.mockResolvedValue(FULL);
    await renderPage("elden-ring");
    expect(screen.getByRole("heading", { level: 2, name: "Em português" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "Classificação indicativa" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "Modos de jogo" })).toBeInTheDocument();
  });

  it("o resumo vai para o componente de tradução", async () => {
    getJogo.mockResolvedValue(FULL);
    await renderPage("elden-ring");
    expect(screen.getByTestId("resumo")).toHaveTextContent("Rise, Tarnished.");
  });

  it("o painel mostra lançamento, as duas notas e a perspectiva com o motor", async () => {
    getJogo.mockResolvedValue(FULL);
    await renderPage("elden-ring");
    expect(screen.getByText("Lançado em 25 de fevereiro de 2022 · FromSoftware")).toBeInTheDocument();
    expect(screen.getByText("Crítica")).toBeInTheDocument();
    expect(screen.getByText("2.388 avaliações")).toBeInTheDocument();
    expect(screen.getByText("Terceira pessoa · Motor Dantelion")).toBeInTheDocument();
    // O selo único ao lado do nome saiu: as notas coloridas do painel são só as das pílulas.
    const panel = screen.getByRole("heading", { level: 1 }).parentElement!;
    const pills = screen.getByRole("list", { name: "Notas" });
    expect(panel.querySelectorAll("[data-tone]")).toHaveLength(pills.querySelectorAll("[data-tone]").length);
  });

  it("a capa da página usa a versão em alta resolução", async () => {
    getJogo.mockResolvedValue(FULL);
    await renderPage("elden-ring");
    expect(decodeURIComponent(screen.getByAltText("Capa de Elden Ring").getAttribute("src")!)).toContain("t_cover_big_2x/co.jpg");
  });

  it("mostra onde comprar e o botão de compartilhar", async () => {
    getJogo.mockResolvedValue({ ...FULL, stores: [{ store: "steam", label: "Steam", url: "https://store.steampowered.com/app/1" }] });
    await renderPage("elden-ring");
    expect(screen.getByRole("heading", { level: 2, name: "Onde comprar" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Compartilhar" })).toBeInTheDocument();
  });

  it("trailers, extras e as fileiras de franquia e estúdio, na ordem certa", async () => {
    const mini = (id: number, slug: string, name: string) => ({ id, slug, name, coverUrl: null, year: 2020, rating: null, genres: [], platformFamilies: [] });
    getJogo.mockResolvedValue({
      ...FULL,
      stores: [{ store: "steam", label: "Steam", url: "https://store.steampowered.com/app/1" }],
      extras: { expansions: [mini(10, "sote", "Shadow of the Erdtree")], dlcs: [], remakes: [] },
      franchiseGames: [mini(11, "nightreign", "Elden Ring Nightreign")],
      studioGames: [mini(12, "sekiro", "Sekiro")],
      similar: [mini(13, "ds3", "Dark Souls III")],
    });
    await renderPage("elden-ring");
    const h2 = screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent);
    const order = ["Onde comprar", "Trailers e imagens", "Expansões e conteúdo extra", "Da mesma franquia", "Mais da FromSoftware", "Se você curtiu este, experimente"];
    const idx = order.map((t) => h2.indexOf(t));
    expect(idx.every((i) => i >= 0)).toBe(true);
    expect([...idx].sort((a, b) => a - b)).toEqual(idx);
    expect(screen.getByRole("button", { name: "Assistir: Gameplay" })).toBeInTheDocument();
  });

  it("sem jogos da franquia e do estúdio, essas fileiras somem", async () => {
    getJogo.mockResolvedValue(FULL);
    await renderPage("elden-ring");
    expect(screen.queryByRole("heading", { name: "Da mesma franquia" })).toBeNull();
    expect(screen.queryByRole("heading", { name: "Mais da FromSoftware" })).toBeNull();
  });
});
