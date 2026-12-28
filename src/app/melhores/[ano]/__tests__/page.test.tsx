import { render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const getMelhoresDoAno = vi.fn();
vi.mock("@/lib/catalog/catalog", () => ({ getMelhoresDoAno: (...a: unknown[]) => getMelhoresDoAno(...a) }));
vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND");
  },
}));

import Page, { generateMetadata, generateStaticParams } from "../page";

const game = (id: number) => ({ id, slug: `j${id}`, name: `Jogo ${id}`, coverUrl: null, year: 2025, rating: 90, genres: [], platformFamilies: [] });
const props = (ano: string) => ({ params: Promise.resolve({ ano }) });

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-28T12:00:00-03:00"));
  getMelhoresDoAno.mockResolvedValue([game(1), game(2), game(3)]);
});
afterEach(() => {
  vi.useRealTimers();
});

describe("/melhores/[ano]", () => {
  it("gera no build o ano atual e os 4 anteriores", async () => {
    expect(await generateStaticParams()).toEqual(["2026", "2025", "2024", "2023", "2022"].map((ano) => ({ ano })));
  });

  it("título, explicação, ranking numerado e consulta do ano", async () => {
    render(await Page(props("2025")));
    expect(getMelhoresDoAno).toHaveBeenCalledWith(2025, 50);
    expect(screen.getByRole("heading", { level: 1, name: "Melhores jogos de 2025" })).toBeInTheDocument();
    expect(screen.getByText(/lançados em 2025 com as melhores notas da crítica e dos jogadores/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /^1º lugar: Jogo 1/ })).toHaveAttribute("href", "/jogo/j1");
    expect(screen.getByRole("link", { name: /^3º lugar: Jogo 3/ })).toBeInTheDocument();
  });

  it("ano em andamento diz que é até agora", async () => {
    render(await Page(props("2026")));
    expect(screen.getByText(/com as melhores notas até agora/)).toBeInTheDocument();
  });

  it("navega para o ano anterior e o seguinte, sem passar do ano atual", async () => {
    render(await Page(props("2025")));
    const nav = screen.getByRole("navigation", { name: "Outros anos" });
    expect(within(nav).getByRole("link", { name: "Melhores de 2024" })).toHaveAttribute("href", "/melhores/2024");
    expect(within(nav).getByRole("link", { name: "Melhores de 2026" })).toHaveAttribute("href", "/melhores/2026");
    expect(within(nav).getByRole("link", { name: "Todos os anos" })).toHaveAttribute("href", "/melhores");
  });

  it("no ano atual não há link para o seguinte", async () => {
    render(await Page(props("2026")));
    expect(screen.queryByRole("link", { name: "Melhores de 2027" })).toBeNull();
  });

  it("ano sem jogos avaliados avisa e leva ao anterior", async () => {
    getMelhoresDoAno.mockResolvedValue([]);
    render(await Page(props("2026")));
    expect(screen.getByText("Ainda não há jogos de 2026 com avaliações suficientes.")).toBeInTheDocument();
  });

  it("ranking vai para o Google como ItemList", async () => {
    const { container } = render(await Page(props("2025")));
    const ld = JSON.parse(container.querySelector('script[type="application/ld+json"]')!.textContent!);
    expect(ld["@type"]).toBe("ItemList");
    expect(ld.itemListElement).toHaveLength(3);
  });

  it("ano inválido, futuro ou antigo demais: não encontrado", async () => {
    for (const ano of ["2027", "1979", "abc", "2025.5", "02025"]) {
      await expect(Page(props(ano))).rejects.toThrow("NEXT_NOT_FOUND");
    }
    expect(getMelhoresDoAno).not.toHaveBeenCalled();
    expect((await generateMetadata(props("2027"))).title).toBe("Ano não encontrado — SavePoint");
  });

  it("metadados com título, canonical e noindex quando vazio", async () => {
    const m = await generateMetadata(props("2025"));
    expect(m.title).toBe("Melhores jogos de 2025: os mais bem avaliados do ano — SavePoint");
    expect(m.alternates?.canonical).toBe("/melhores/2025");
    expect(m.robots).toBeUndefined();
    getMelhoresDoAno.mockResolvedValue([]);
    expect((await generateMetadata(props("2025"))).robots).toEqual({ index: false, follow: true });
  });
});
