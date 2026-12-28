import { render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const getJogo = vi.fn();
vi.mock("@/lib/catalog/catalog", () => ({ getJogo: (slug: string) => getJogo(slug) }));
const notFound = vi.fn(() => {
  throw new Error("NEXT_NOT_FOUND");
});
vi.mock("next/navigation", () => ({ notFound: () => notFound() }));
vi.mock("@/components/parecidos/MenorPreco", () => ({ MenorPreco: () => null }));

import Page, { generateMetadata } from "../[slug]/page";

const sim = (id: number, slug: string, name: string, genres: string[]) => ({ id, slug, name, coverUrl: null, year: 2018, rating: 88, genres, platformFamilies: ["pc"] });
const HADES = {
  id: 1, slug: "hades", name: "Hades", year: 2020, rating: 93, coverUrl: null, genres: ["RPG", "Indie"], platformFamilies: ["pc"],
  similar: [sim(2, "dead-cells", "Dead Cells", ["Plataforma", "Indie"]), sim(3, "bastion", "Bastion", ["RPG", "Indie"])],
};
const params = (slug = "hades") => ({ params: Promise.resolve({ slug }) });

beforeEach(() => {
  getJogo.mockReset().mockResolvedValue(HADES);
  notFound.mockClear();
});

describe("página de jogos parecidos", () => {
  it("título, abertura e cada sugestão com o que tem em comum e o link para os parecidos dela", async () => {
    render(await Page(params()));
    expect(screen.getByRole("heading", { level: 1, name: "Jogos parecidos com Hades" })).toBeInTheDocument();
    expect(screen.getByText(/Separamos 2 jogos/)).toBeInTheDocument();
    const list = screen.getByRole("list", { name: "Jogos parecidos com Hades" });
    const items = within(list).getAllByRole("listitem");
    expect(items).toHaveLength(2);
    expect(within(items[1]).getByRole("link", { name: "Bastion" })).toHaveAttribute("href", "/jogo/bastion");
    expect(within(items[1]).getByText("Em comum: RPG e Indie")).toBeInTheDocument();
    expect(within(items[1]).getByRole("link", { name: "Parecidos com Bastion" })).toHaveAttribute("href", "/parecidos/bastion");
    expect(screen.getByRole("link", { name: "Voltar para Hades" })).toHaveAttribute("href", "/jogo/hades");
  });

  it("dados estruturados de lista para o Google", async () => {
    const { container } = render(await Page(params()));
    const ld = JSON.parse(container.querySelector('script[type="application/ld+json"]')!.textContent!);
    expect(ld["@type"]).toBe("ItemList");
    expect(ld.itemListElement[0]).toMatchObject({ position: 1, name: "Dead Cells" });
    expect(ld.itemListElement[0].url).toMatch(/\/jogo\/dead-cells$/);
  });

  it("metadados: título com o nome, canonical e descrição", async () => {
    const meta = await generateMetadata(params());
    expect(meta.title).toBe("Jogos parecidos com Hades: 2 sugestões — SavePoint");
    expect(meta.alternates?.canonical).toBe("/parecidos/hades");
    expect(meta.description).toMatch(/^Curtiu Hades/);
    expect(meta.robots).toBeUndefined();
  });

  it("sem parecidos: avisa, leva ao jogo e fica fora do Google", async () => {
    getJogo.mockResolvedValue({ ...HADES, similar: [] });
    render(await Page(params()));
    expect(screen.getByText(/ainda não tem jogos parecidos/)).toBeInTheDocument();
    expect((await generateMetadata(params())).robots).toEqual({ index: false, follow: true });
  });

  it("jogo que não existe: 404", async () => {
    getJogo.mockResolvedValue(null);
    await expect(Page(params("nada"))).rejects.toThrow("NEXT_NOT_FOUND");
  });
});
