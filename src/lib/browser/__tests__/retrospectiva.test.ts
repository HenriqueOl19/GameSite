import { describe, expect, it } from "vitest";
import type { ListItem } from "../lista";
import { buildRecap, recapYears } from "../retrospectiva";

const at = (y: number, m: number) => new Date(y, m - 1, 15, 12).getTime();
function item(slug: string, over: Partial<ListItem>): ListItem {
  return { id: slug.length, slug, name: slug, coverUrl: null, year: 2020, rating: 80, genres: [], platformFamilies: [], status: "zerei", addedAt: at(2025, 1), ...over };
}

describe("buildRecap", () => {
  const items: ListItem[] = [
    item("hades", { id: 1, finishedAt: at(2026, 3), genres: ["Roguelike", "Ação"], platformFamilies: ["pc", "nintendo"] }),
    item("celeste", { id: 2, finishedAt: at(2026, 3), genres: ["Plataforma", "Ação"], platformFamilies: ["pc"] }),
    item("wow", { id: 3, finishedAt: at(2026, 7), genres: ["RPG"], platformFamilies: ["pc"] }),
    item("antigo", { id: 4, addedAt: at(2026, 1) }), // zerado antes da rodada: vale o addedAt
    item("ano-passado", { id: 5, finishedAt: at(2025, 12) }),
    item("na-fila", { id: 6, status: "quero", addedAt: at(2026, 5) }),
  ];
  const times = { 1: 20 * 3600, 2: 8 * 3600, 3: 900 * 3600 };

  it("conta só os zerados do ano, dos mais recentes aos mais antigos", () => {
    const r = buildRecap(items, 2026, times);
    expect(r.games.map((g) => g.slug)).toEqual(["wow", "hades", "celeste", "antigo"]);
  });

  it("soma as horas sem os jogos sem fim e diz quantos têm tempo", () => {
    const r = buildRecap(items, 2026, times);
    expect(r.hours).toBe(28);
    expect(r.withTime).toBe(2);
  });

  it("estilos e plataformas mais comuns, e o mês com mais jogos zerados", () => {
    const r = buildRecap(items, 2026, times);
    expect(r.topGenres[0]).toEqual({ name: "Ação", count: 2 });
    expect(r.topPlatforms[0]).toEqual({ family: "pc", count: 3 });
    expect(r.busiestMonth).toEqual({ month: 3, count: 2 });
    expect(r.months).toHaveLength(12);
    expect(r.months[2]).toBe(2);
  });

  it("ano sem jogos zerados vem vazio", () => {
    const r = buildRecap(items, 2024, times);
    expect(r.games).toEqual([]);
    expect(r.hours).toBe(0);
    expect(r.busiestMonth).toBeNull();
  });
});

describe("horas da Steam", () => {
  it("usa as horas reais quando há, e o tempo médio no resto", () => {
    const items = [
      item("a", { id: 1, finishedAt: at(2026, 2), steamMinutes: 600 }),
      item("b", { id: 2, finishedAt: at(2026, 3) }),
      item("c", { id: 3, finishedAt: at(2026, 4), steamMinutes: 0 }),
    ];
    const r = buildRecap(items, 2026, { 1: 99 * 3600, 2: 5 * 3600, 3: 2 * 3600 });
    expect(r.hours).toBe(17);
    expect(r.withTime).toBe(3);
    expect(r.steamCount).toBe(1);
  });
});

describe("recapYears", () => {
  it("anos com jogos zerados, do mais recente, sempre com o ano atual", () => {
    const items = [item("a", { finishedAt: at(2025, 2) }), item("b", { finishedAt: at(2023, 2) }), item("c", { status: "quero", addedAt: at(2020, 1) })];
    expect(recapYears(items, 2026)).toEqual([2026, 2025, 2023]);
  });
});
