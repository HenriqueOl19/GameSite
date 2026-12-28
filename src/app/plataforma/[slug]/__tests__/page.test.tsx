import { render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const getEmAlta = vi.fn();
const getMelhoresDaPlataforma = vi.fn();
const getAcabaramDeSair = vi.fn();
const getEmBreve = vi.fn();
vi.mock("@/lib/catalog/catalog", () => ({
  getEmAlta: (...a: unknown[]) => getEmAlta(...a),
  getMelhoresDaPlataforma: (...a: unknown[]) => getMelhoresDaPlataforma(...a),
  getAcabaramDeSair: (...a: unknown[]) => getAcabaramDeSair(...a),
  getEmBreve: (...a: unknown[]) => getEmBreve(...a),
}));
const notFound = vi.fn(() => {
  throw new Error("NEXT_NOT_FOUND");
});
vi.mock("next/navigation", () => ({ notFound: () => notFound() }));

import Page, { generateMetadata, generateStaticParams } from "../page";

const game = (id: number) => ({ id, slug: `j${id}`, name: `Jogo ${id}`, coverUrl: null, heroUrl: null, year: 2026, rating: null, genres: [], platformFamilies: [] });
const props = (slug: string) => ({ params: Promise.resolve({ slug }) });

beforeEach(() => {
  getEmAlta.mockResolvedValue([game(1), game(2)]);
  getMelhoresDaPlataforma.mockResolvedValue([game(3), game(4)]);
  getAcabaramDeSair.mockResolvedValue([game(5)]);
  getEmBreve.mockResolvedValue([{ ...game(6), release: { timestamp: Date.UTC(2027, 2, 5) / 1000, year: 2027, month: 3, quarter: 1, precision: "day" } }]);
});

describe("/plataforma/[slug]", () => {
  it("gera as 5 plataformas no build", async () => {
    expect(await generateStaticParams()).toEqual([
      { slug: "pc" },
      { slug: "playstation" },
      { slug: "xbox" },
      { slug: "nintendo" },
      { slug: "celular" },
    ]);
  });

  it("título, seções da plataforma e consultas filtradas por ela", async () => {
    render(await Page(props("nintendo")));
    expect(screen.getByRole("heading", { level: 1, name: "Jogos de Nintendo" })).toBeInTheDocument();
    expect(getEmAlta).toHaveBeenCalledWith(12, expect.any(Date), ["nintendo"]);
    expect(getMelhoresDaPlataforma).toHaveBeenCalledWith("nintendo", 12, expect.any(Date));
    expect(getAcabaramDeSair).toHaveBeenCalledWith(12, expect.any(Date), ["nintendo"]);
    expect(getEmBreve).toHaveBeenCalledWith(12, expect.any(Date), ["nintendo"]);
    for (const name of ["Em alta nos consoles Nintendo", "Os mais bem avaliados", "Acabaram de sair", "Em breve"]) {
      expect(screen.getByRole("heading", { level: 2, name })).toBeInTheDocument();
    }
    expect(screen.getByRole("link", { name: /^1º lugar: Jogo 1/ })).toHaveAttribute("href", "/jogo/j1");
  });

  it("atalhos para as páginas completas já filtradas", async () => {
    render(await Page(props("celular")));
    expect(screen.getByRole("link", { name: "Ver tudo em alta no celular" })).toHaveAttribute("href", "/em-alta?plataforma=celular");
    expect(screen.getByRole("link", { name: "Ver todos os lançamentos no celular" })).toHaveAttribute("href", "/lancamentos?plataforma=celular");
    expect(screen.getByRole("link", { name: "Ver promoções no celular" })).toHaveAttribute("href", "/promocoes?plataforma=celular");
  });

  it("uma seção que falha some, e o resto aparece", async () => {
    getMelhoresDaPlataforma.mockRejectedValue(new Error("fora do ar"));
    render(await Page(props("pc")));
    expect(screen.queryByRole("heading", { level: 2, name: "Os mais bem avaliados" })).toBeNull();
    expect(screen.getByRole("heading", { level: 2, name: "Em alta no PC" })).toBeInTheDocument();
  });

  it("lista dos mais bem avaliados vai para o Google como ItemList", async () => {
    const { container } = render(await Page(props("xbox")));
    const ld = JSON.parse(container.querySelector('script[type="application/ld+json"]')!.textContent!);
    expect(ld["@type"]).toBe("ItemList");
    expect(ld.itemListElement.map((i: { url: string }) => i.url)).toEqual([
      expect.stringMatching(/\/jogo\/j3$/),
      expect.stringMatching(/\/jogo\/j4$/),
    ]);
  });

  it("em breve mostra a data embaixo do card", async () => {
    render(await Page(props("playstation")));
    const section = screen.getByRole("heading", { level: 2, name: "Em breve" }).closest("section")!;
    expect(within(section).getByText(/2027/)).toBeInTheDocument();
  });

  it("plataforma desconhecida: não encontrada", async () => {
    await expect(Page(props("atari"))).rejects.toThrow("NEXT_NOT_FOUND");
    expect((await generateMetadata(props("atari"))).title).toBe("Plataforma não encontrada — SavePoint");
  });

  it("metadados com título, descrição e endereço canônico", async () => {
    const m = await generateMetadata(props("playstation"));
    expect(m.title).toBe("Jogos de PlayStation: em alta, mais bem avaliados e lançamentos — SavePoint");
    expect(m.description).toMatch(/PlayStation/);
    expect(m.alternates?.canonical).toBe("/plataforma/playstation");
  });
});
