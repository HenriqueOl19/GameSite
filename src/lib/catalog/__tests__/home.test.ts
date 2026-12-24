import { beforeEach, describe, expect, it, vi } from "vitest";

const getEmAlta = vi.fn();
const getEmAltaDoEstilo = vi.fn();
const getSemprePopulares = vi.fn();
vi.mock("../catalog", () => ({
  getEmAlta: () => getEmAlta(),
  getEmAltaDoEstilo: (style: { slug: string }) => getEmAltaDoEstilo(style),
  getSemprePopulares: () => getSemprePopulares(),
  getCooperativos: () => getCooperativos(),
  getCurtosBemAvaliados: async () => [],
}));
const getCooperativos = vi.fn();

import { getHomeData } from "../home";
import { HOME_STYLE_SLUGS } from "../styles";

const game = (id: number) => ({ id, slug: `j${id}`, name: `J${id}`, coverUrl: null, year: 2026, rating: null, genres: [] });

beforeEach(() => {
  getEmAlta.mockReset().mockResolvedValue(
    Array.from({ length: 12 }, (_, i) => ({ ...game(i + 1), heroUrl: null })),
  );
  getEmAltaDoEstilo.mockReset().mockResolvedValue([game(10)]);
  getSemprePopulares.mockReset().mockResolvedValue([game(20)]);
  getCooperativos.mockReset().mockResolvedValue([game(30)]);
});

describe("getHomeData", () => {
  it("os 5 primeiros em alta vão para o destaque e os 10 primeiros para o Top 10", async () => {
    const data = await getHomeData();
    expect(data.heroes.map((g) => g.id)).toEqual([1, 2, 3, 4, 5]);
    expect(data.top10.map((g) => g.id)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    expect(data.evergreen.map((g) => g.id)).toEqual([20]);
    expect(data.friends.map((g) => g.id)).toEqual([30]);
    expect(data.error).toBe(false);
  });

  it("traz uma fileira para cada estilo da página inicial, na ordem", async () => {
    const data = await getHomeData();
    expect(data.styleRows.map((r) => r.style.slug)).toEqual(HOME_STYLE_SLUGS);
  });

  it("se o ranking em alta falhar, marca erro sem lançar exceção", async () => {
    getEmAlta.mockRejectedValue(new Error("IGDB fora do ar"));
    const data = await getHomeData();
    expect(data.error).toBe(true);
    expect(data.heroes).toEqual([]);
    expect(data.top10).toEqual([]);
  });

  it("uma fileira de estilo que falha some e as outras continuam", async () => {
    getEmAltaDoEstilo.mockImplementation(async (style: { slug: string }) => {
      if (style.slug === "soulslike") throw new Error("falhou");
      return [game(10)];
    });
    const data = await getHomeData();
    expect(data.styleRows.map((r) => r.style.slug)).not.toContain("soulslike");
    expect(data.styleRows).toHaveLength(HOME_STYLE_SLUGS.length - 1);
  });

  it("estilo sem jogos fica de fora", async () => {
    getEmAltaDoEstilo.mockImplementation(async (style: { slug: string }) => (style.slug === "corrida" ? [] : [game(10)]));
    const data = await getHomeData();
    expect(data.styleRows.map((r) => r.style.slug)).not.toContain("corrida");
  });

  it("se 'Sempre populares' falhar, a fileira fica vazia", async () => {
    getSemprePopulares.mockRejectedValue(new Error("falhou"));
    const data = await getHomeData();
    expect(data.evergreen).toEqual([]);
    expect(data.error).toBe(false);
  });
});
