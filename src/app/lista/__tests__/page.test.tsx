import { render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { encodeListLink } from "@/lib/catalog/listaLink";

const getJogosPorSlugs = vi.fn();
vi.mock("@/lib/catalog/catalog", () => ({ getJogosPorSlugs: (s: string[]) => getJogosPorSlugs(s) }));

import Page from "../page";

const game = (n: number, slug: string, name: string) => ({ id: n, slug, name, coverUrl: null, year: 2020, rating: 80, genres: [], platformFamilies: [] });

beforeEach(() => {
  getJogosPorSlugs.mockReset();
  getJogosPorSlugs.mockResolvedValue([game(1, "elden-ring", "Elden Ring"), game(2, "hades", "Hades")]);
});

const renderPage = async (l?: string) => render(await Page({ searchParams: Promise.resolve(l === undefined ? {} : { l }) }));

describe("lista compartilhada", () => {
  it("mostra os jogos agrupados pela situação", async () => {
    await renderPage(encodeListLink([{ slug: "elden-ring", status: "quero" }, { slug: "hades", status: "zerei" }, { slug: "sumiu", status: "jogando" }]));
    expect(getJogosPorSlugs).toHaveBeenCalledWith(["elden-ring", "hades", "sumiu"]);
    expect(screen.getByRole("heading", { level: 1, name: "Lista compartilhada" })).toBeInTheDocument();
    const quero = screen.getByRole("region", { name: "Quero jogar (1)" });
    expect(within(quero).getByRole("link", { name: /Elden Ring/ })).toBeInTheDocument();
    expect(within(screen.getByRole("region", { name: "Zerei (1)" })).getByRole("link", { name: /Hades/ })).toBeInTheDocument();
    expect(screen.queryByRole("region", { name: /Jogando/ })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Juntar à minha lista" })).toBeInTheDocument();
  });

  it("comprados e não comprados aparecem juntos em Quero jogar", async () => {
    await renderPage(encodeListLink([{ slug: "hades", status: "desejo" }, { slug: "elden-ring", status: "quero" }]));
    const quero = screen.getByRole("region", { name: "Quero jogar (2)" });
    expect(within(quero).getByRole("link", { name: /Hades/ })).toBeInTheDocument();
    expect(screen.queryByRole("region", { name: /desejos/ })).toBeNull();
  });

  it("link inválido mostra a mensagem", async () => {
    await renderPage("%%%");
    expect(screen.getByText("Este link de lista não é válido.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ir para a Minha lista" })).toHaveAttribute("href", "/minha-lista");
    expect(getJogosPorSlugs).not.toHaveBeenCalled();
  });

  it("falha do IGDB avisa", async () => {
    getJogosPorSlugs.mockRejectedValue(new Error("fora"));
    await renderPage(encodeListLink([{ slug: "hades", status: "quero" }]));
    expect(screen.getByText("Não foi possível carregar a lista agora.")).toBeInTheDocument();
  });
});
