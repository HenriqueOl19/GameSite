import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const getFranquia = vi.fn();
vi.mock("@/lib/catalog/catalog", () => ({ getFranquia: (...a: unknown[]) => getFranquia(...a) }));
vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND");
  },
}));

import Page, { generateMetadata } from "../page";

const game = (id: number, name: string, year: number | null, rating: number | null = null) => ({
  id, slug: `j${id}`, name, coverUrl: null, year, rating, genres: [], platformFamilies: [],
});
const props = (slug: string) => ({ params: Promise.resolve({ slug }) });
const ZELDA = {
  name: "The Legend of Zelda",
  slug: "the-legend-of-zelda",
  main: [game(1, "The Legend of Zelda", 1986, 84), game(2, "Ocarina of Time", 1998, 98), game(3, "Tears of the Kingdom", 2023, 94)],
  others: [game(4, "BS Zelda", 1995)],
};

beforeEach(() => {
  getFranquia.mockResolvedValue(ZELDA);
});

describe("/franquia/[slug]", () => {
  it("título, resumo e os principais em ordem de lançamento, numerados", async () => {
    render(await Page(props("the-legend-of-zelda")));
    expect(getFranquia).toHaveBeenCalledWith("the-legend-of-zelda");
    expect(screen.getByRole("heading", { level: 1, name: "Jogos de The Legend of Zelda em ordem de lançamento" })).toBeInTheDocument();
    expect(screen.getByText("3 jogos principais, de 1986 a 2023. O mais bem avaliado é Ocarina of Time (nota 98).")).toBeInTheDocument();
    const list = screen.getByRole("list", { name: "Jogos principais em ordem de lançamento" });
    const items = within(list).getAllByRole("listitem");
    expect(items).toHaveLength(3);
    expect(items[0]).toHaveTextContent("1º");
    expect(items[0]).toHaveTextContent("1986");
    expect(within(items[1]).getByRole("link", { name: /Ocarina of Time/ })).toHaveAttribute("href", "/jogo/j2");
  });

  it("os outros jogos ficam recolhidos, com link e ano", async () => {
    render(await Page(props("the-legend-of-zelda")));
    fireEvent.click(screen.getByText("Outros jogos da série (1)"));
    expect(screen.getByRole("link", { name: "BS Zelda" })).toHaveAttribute("href", "/jogo/j4");
    expect(screen.getByText("1995")).toBeInTheDocument();
  });

  it("jogo sem data diz que ainda não tem data", async () => {
    getFranquia.mockResolvedValue({ ...ZELDA, main: [game(1, "Novo", null)], others: [] });
    render(await Page(props("x")));
    expect(screen.getByText("Data a definir")).toBeInTheDocument();
    expect(screen.queryByText(/Outros jogos/)).toBeNull();
    expect(screen.getByText("1 jogo principal.")).toBeInTheDocument();
  });

  it("lista vai para o Google como ItemList, na ordem", async () => {
    const { container } = render(await Page(props("the-legend-of-zelda")));
    const ld = JSON.parse(container.querySelector('script[type="application/ld+json"]')!.textContent!);
    expect(ld["@type"]).toBe("ItemList");
    expect(ld.itemListElement.map((i: { name: string }) => i.name)).toEqual(["The Legend of Zelda", "Ocarina of Time", "Tears of the Kingdom"]);
  });

  it("série desconhecida ou com IGDB fora do ar: não encontrada", async () => {
    getFranquia.mockResolvedValue(null);
    await expect(Page(props("nao-existe"))).rejects.toThrow("NEXT_NOT_FOUND");
    expect((await generateMetadata(props("nao-existe"))).title).toBe("Franquia não encontrada — SavePoint");
  });

  it("IGDB fora do ar: o erro sobe (o cache segura a última versão boa)", async () => {
    getFranquia.mockRejectedValue(new Error("fora"));
    await expect(Page(props("x"))).rejects.toThrow("fora");
  });

  it("IGDB fora do ar nos metadados: título genérico", async () => {
    getFranquia.mockRejectedValue(new Error("fora"));
    expect((await generateMetadata(props("x"))).title).toBe("Franquia não encontrada — SavePoint");
  });

  it("metadados com a busca comum (ordem dos jogos) e canonical", async () => {
    const m = await generateMetadata(props("the-legend-of-zelda"));
    expect(m.title).toBe("Ordem dos jogos de The Legend of Zelda: todos em ordem de lançamento — SavePoint");
    expect(m.description).toMatch(/3 jogos principais/);
    expect(m.alternates?.canonical).toBe("/franquia/the-legend-of-zelda");
  });
});
