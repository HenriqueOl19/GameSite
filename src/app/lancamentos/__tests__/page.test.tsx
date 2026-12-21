import { render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const getAcabaramDeSair = vi.fn();
const getEmBreve = vi.fn();
vi.mock("@/lib/catalog/catalog", () => ({
  getAcabaramDeSair: () => getAcabaramDeSair(),
  getEmBreve: () => getEmBreve(),
}));

import Page from "../page";
import Loading from "../loading";

const game = (id: number) => ({ id, slug: `j${id}`, name: `Jogo ${id}`, coverUrl: null, year: 2026, rating: null, genres: ["RPG"], platformFamilies: [] });

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-21T12:00:00Z"));
  getAcabaramDeSair.mockReset().mockResolvedValue([game(1)]);
  getEmBreve.mockReset().mockResolvedValue([
    { ...game(2), year: 2027, release: { timestamp: Date.UTC(2027, 10, 19) / 1000, year: 2027, month: 11, quarter: null, precision: "day" } },
  ]);
});

const section = (name: string) => screen.getByRole("heading", { level: 2, name }).closest("section")!;

describe("/lancamentos", () => {
  it("as duas seções, e o Em breve mostra a data com a contagem no lugar do ano", async () => {
    render(await Page());
    expect(screen.getByRole("heading", { level: 1, name: "Lançamentos" })).toBeInTheDocument();
    expect(within(section("Acabaram de sair")).getByRole("link", { name: /Jogo 1/ })).toBeInTheDocument();
    // Data curta numa linha e a contagem num selo à parte, para caber no card do celular.
    expect(within(section("Em breve")).getByText("19 de novembro de 2027")).toBeInTheDocument();
    expect(within(section("Em breve")).getByText("faltam 333 dias")).toBeInTheDocument();
    vi.useRealTimers();
  });

  it("seção vazia avisa que não há jogos", async () => {
    getEmBreve.mockResolvedValue([]);
    render(await Page());
    expect(within(section("Em breve")).getByText("Nenhum jogo por aqui agora.")).toBeInTheDocument();
    vi.useRealTimers();
  });

  it("se uma consulta falhar, só aquela seção avisa", async () => {
    getAcabaramDeSair.mockRejectedValue(new Error("fora do ar"));
    render(await Page());
    expect(within(section("Acabaram de sair")).getByText("Não foi possível carregar agora.")).toBeInTheDocument();
    expect(within(section("Em breve")).getByRole("link", { name: /Jogo 2/ })).toBeInTheDocument();
    vi.useRealTimers();
  });

  it("carregando tem um aviso só", () => {
    render(<Loading />);
    expect(screen.getAllByRole("status")).toHaveLength(1);
    vi.useRealTimers();
  });
});
