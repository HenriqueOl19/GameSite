import { render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { FULL } from "./fixture";

const getJogo = vi.fn();
const getJogoBase = vi.fn<(slug: string) => Promise<unknown>>(async () => null);
vi.mock("@/lib/catalog/catalog", () => ({
  getJogo: (slug: string) => getJogo(slug),
  getJogoBase: (slug: string) => getJogoBase(slug),
}));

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

// As avaliações carregam do navegador; aqui só marcam onde a seção fica na página.
vi.mock("@/components/GameReviews", () => ({ GameReviews: () => <h2>Avaliações da comunidade</h2> }));

const traduzirResumo = vi.fn(async (text: string) => ({ text: `PT: ${text}`, translated: true }));
vi.mock("@/lib/translate/deepl", () => ({ traduzirResumo: (t: string) => traduzirResumo(t) }));

import Page, { generateMetadata } from "../[slug]/page";


const renderPage = async (slug: string) => render(await Page({ params: Promise.resolve({ slug }) }));

beforeEach(() => {
  getJogo.mockReset();
  notFound.mockClear();
});

describe("título da página do jogo", () => {
  it("usa o nome do jogo e monta a prévia para redes sociais", async () => {
    getJogo.mockResolvedValue(FULL);
    const meta = await generateMetadata({ params: Promise.resolve({ slug: "elden-ring" }) });
    expect(meta.title).toBe("Elden Ring: tempo para zerar, preço e jogos parecidos — SavePoint");
    const og = meta.openGraph as { title: string; description: string };
    expect(og.title).toBe("Elden Ring: tempo para zerar, preço e jogos parecidos — SavePoint");
    expect(og.description).toBe(`PT: ${FULL.summary}`);
    expect((meta.twitter as { card: string }).card).toBe("summary_large_image");    expect(meta.alternates?.canonical).toBe("/jogo/elden-ring");
  });

  it("não fixa imagens: a prévia vem do opengraph-image do jogo", async () => {
    getJogo.mockResolvedValue(FULL);
    const meta = await generateMetadata({ params: Promise.resolve({ slug: "elden-ring" }) });
    expect(meta.openGraph).not.toHaveProperty("images");
    expect(meta.twitter).not.toHaveProperty("images");
  });

  it("se o IGDB falhar, usa um título neutro (não 'não encontrado')", async () => {
    getJogo.mockRejectedValue(new Error("fora do ar"));
    await expect(generateMetadata({ params: Promise.resolve({ slug: "elden-ring" }) })).resolves.toEqual({
      title: "SavePoint",
    });
  });
});

describe("tradução adiantada", () => {
  it("começa a traduzir o resumo assim que o básico do jogo chega, sem esperar franquia e estúdio", async () => {
    traduzirResumo.mockClear();
    getJogoBase.mockResolvedValueOnce({ ...FULL });
    let finish: (v: unknown) => void = () => {};
    getJogo.mockReturnValue(new Promise((r) => (finish = r)));
    const page = Page({ params: Promise.resolve({ slug: "elden-ring" }) });
    await vi.waitFor(() => expect(traduzirResumo).toHaveBeenCalledWith(FULL.summary));
    finish(FULL);
    await page;
  });

  it("se o básico falhar, a página segue normalmente", async () => {
    getJogoBase.mockRejectedValueOnce(new Error("IGDB"));
    getJogo.mockResolvedValue(FULL);
    await renderPage("elden-ring");
    expect(screen.getByRole("heading", { level: 1, name: "Elden Ring" })).toBeInTheDocument();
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
    expect(within(similar).getByRole("link", { name: "Ver todos os jogos parecidos com Elden Ring" })).toHaveAttribute("href", "/parecidos/elden-ring");
  });

  it("da mesma franquia leva à lista completa da série em ordem", async () => {
    getJogo.mockResolvedValue({ ...FULL, seriesPage: { slug: "elden-ring", name: "Elden Ring" }, franchiseGames: [{ id: 11, slug: "nightreign", name: "Elden Ring Nightreign", coverUrl: null, year: 2025, rating: null, genres: [], platformFamilies: [] }] });
    await renderPage("elden-ring");
    const row = screen.getByRole("heading", { name: "Da mesma franquia" }).closest("section")!;
    expect(within(row).getByRole("link", { name: "Ver todos os jogos de Elden Ring em ordem de lançamento" })).toHaveAttribute("href", "/franquia/elden-ring");
  });

  it("os links 'Ver todos' ficam na linha de baixo do título da fileira, sem grudar nele", async () => {
    getJogo.mockResolvedValue({ ...FULL, seriesPage: { slug: "elden-ring", name: "Elden Ring" }, franchiseGames: [{ id: 11, slug: "nightreign", name: "Elden Ring Nightreign", coverUrl: null, year: 2025, rating: null, genres: [], platformFamilies: [] }] });
    await renderPage("elden-ring");
    expect(screen.getByRole("link", { name: /Ver todos os jogos de Elden Ring/ })).toHaveClass("block");
    expect(screen.getByRole("link", { name: /Ver todos os jogos parecidos/ })).toHaveClass("block");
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
    expect(decodeURIComponent(screen.getByAltText("Capa de Elden Ring").getAttribute("src")!)).toContain("t_cover_big_2x/co.webp");
  });

  it("mostra onde comprar e o botão de compartilhar", async () => {
    getJogo.mockResolvedValue({ ...FULL, stores: [{ store: "steam", label: "Steam", url: "https://store.steampowered.com/app/1" }] });
    await renderPage("elden-ring");
    expect(screen.getByRole("heading", { level: 2, name: "Onde comprar" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Compartilhar" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Salvar na lista" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Comparar" })).toBeInTheDocument();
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

  it("trailers e imagens vêm antes da parte da comunidade", async () => {
    getJogo.mockResolvedValue(FULL);
    await renderPage("elden-ring");
    const h2 = screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent);
    expect(h2.indexOf("Trailers e imagens")).toBeGreaterThanOrEqual(0);
    expect(h2.indexOf("Trailers e imagens")).toBeLessThan(h2.indexOf("Avaliações da comunidade"));
  });

  it("abre com a arte do jogo nítida no topo, como foto de matéria", async () => {
    getJogo.mockResolvedValue(FULL);
    const { container } = await renderPage("elden-ring");
    const hero = container.querySelector<HTMLImageElement>("[data-hero] img");
    expect(hero).not.toBeNull();
    expect(decodeURIComponent(hero!.getAttribute("src")!)).toContain("t_screenshot_big/ar.webp");
    expect(hero!.className).not.toContain("blur");
  });

  it("sem arte de fundo, a página abre direto na capa e no nome", async () => {
    getJogo.mockResolvedValue({ ...FULL, heroUrl: null, screenshots: [] });
    const { container } = await renderPage("elden-ring");
    expect(container.querySelector("[data-hero]")).toBeNull();
    expect(screen.getByRole("heading", { level: 1, name: "Elden Ring" })).toBeInTheDocument();
  });

  it("sem jogos da franquia e do estúdio, essas fileiras somem", async () => {
    getJogo.mockResolvedValue(FULL);
    await renderPage("elden-ring");
    expect(screen.queryByRole("heading", { name: "Da mesma franquia" })).toBeNull();
    expect(screen.queryByRole("heading", { name: "Mais da FromSoftware" })).toBeNull();
  });

  it("traz os dados estruturados do jogo para buscadores", async () => {
    getJogo.mockResolvedValue(FULL);
    const { container } = await renderPage("elden-ring");
    const script = container.querySelector('script[type="application/ld+json"]');
    expect(JSON.parse(script?.innerHTML ?? "{}")).toMatchObject({ "@type": "VideoGame", name: "Elden Ring" });
  });
  it("jogo que ainda vai sair no dia certo ganha lembrete no Google Agenda e no celular, sem a trilha", async () => {
    const future = Math.floor(Date.now() / 1000) + 40 * 86400;
    getJogo.mockResolvedValue({ ...FULL, release: { timestamp: future, year: 2027, month: 2, quarter: 1, precision: "day" } });
    await renderPage("elden-ring");
    const lembrete = screen.getByRole("group", { name: "Lembrar do lançamento" });
    const google = within(lembrete).getByRole("link", { name: /Google Agenda/ });
    expect(google.getAttribute("href")).toMatch(/^https:\/\/calendar\.google\.com\/calendar\/render\?action=TEMPLATE/);
    expect(google).toHaveAttribute("target", "_blank");
    expect(within(lembrete).getByRole("link", { name: /Calendário do celular/ })).toHaveAttribute("href", "/jogo/elden-ring/lembrete");
    expect(screen.queryByRole("group", { name: "Ouvir a trilha sonora" })).not.toBeInTheDocument();
  });

  it("jogo já lançado mostra a trilha sonora no YouTube e no Spotify, sem lembrete", async () => {
    getJogo.mockResolvedValue(FULL);
    await renderPage("elden-ring");
    expect(screen.queryByRole("group", { name: "Lembrar do lançamento" })).not.toBeInTheDocument();
    const trilha = screen.getByRole("group", { name: "Ouvir a trilha sonora" });
    expect(within(trilha).getByRole("link", { name: /YouTube/ })).toHaveAttribute("href", "https://www.youtube.com/results?search_query=Elden%20Ring%20soundtrack");
    expect(within(trilha).getByRole("link", { name: /Spotify/ })).toHaveAttribute("rel", "noopener noreferrer");
  });

  it("sem dia exato (só o ano), não tem lembrete nem trilha", async () => {
    getJogo.mockResolvedValue({ ...FULL, release: { timestamp: null, year: 2030, month: null, quarter: null, precision: "year" } });
    await renderPage("elden-ring");
    expect(screen.queryByRole("group", { name: "Lembrar do lançamento" })).not.toBeInTheDocument();
    expect(screen.queryByRole("group", { name: "Ouvir a trilha sonora" })).not.toBeInTheDocument();
  });
});
