import { describe, expect, it } from "vitest";
import type { Recap } from "@/lib/browser/retrospectiva";
import type { ListItem } from "@/lib/browser/lista";
import { MAX_COVERS, parseRecapImage, recapImageQuery } from "../imagem";

const item = (n: number): ListItem =>
  ({
    id: n,
    slug: `jogo-${n}`,
    name: `Jogo ${n}`,
    coverUrl: `https://images.igdb.com/igdb/image/upload/t_cover_big/co${n}.jpg`,
    genres: ["RPG"],
    platformFamilies: ["pc"],
    status: "zerei",
    addedAt: 1,
  }) as unknown as ListItem;

const recap = (over: Partial<Recap> = {}): Recap => ({
  year: 2026,
  games: [item(1), item(2), { ...item(3), coverUrl: null }],
  hours: 140,
  withTime: 3,
  steamCount: 1,
  topGenres: [{ name: "RPG", count: 3 }],
  topPlatforms: [{ family: "pc", count: 3 }],
  months: [0, 0, 2, 0, 0, 0, 0, 0, 0, 0, 0, 1],
  busiestMonth: { month: 3, count: 2 },
  ...over,
});

const roundTrip = (r: Recap) => parseRecapImage(new URLSearchParams(recapImageQuery(r)), new Date("2026-12-31T12:00:00Z"));

describe("imagem da retrospectiva", () => {
  it("leva para o link só números, ids de capa e o estilo, e volta igual", () => {
    expect(roundTrip(recap())).toEqual({
      year: 2026,
      finished: 3,
      hours: 140,
      realHours: true,
      style: "RPG",
      month: 3,
      months: [0, 0, 2, 0, 0, 0, 0, 0, 0, 0, 0, 1],
      covers: ["co1", "co2"],
    });
  });

  it("sem horas da Steam, as horas são estimadas; sem estilo nem mês, ficam vazios", () => {
    const r = roundTrip(recap({ steamCount: 0, topGenres: [], busiestMonth: null, hours: 0 }));
    expect(r).toMatchObject({ realHours: false, style: null, month: null, hours: 0 });
  });

  it(`no máximo ${MAX_COVERS} capas`, () => {
    const games = Array.from({ length: 20 }, (_, i) => item(i + 1));
    expect(roundTrip(recap({ games })).covers).toHaveLength(MAX_COVERS);
  });

  it("não aceita texto qualquer: estilo fora da lista, capa que não é id, números absurdos", () => {
    const sp = new URLSearchParams({
      ano: "1700",
      z: "-5",
      h: "abc",
      e: "Compre já em golpe.com",
      m: "13",
      mm: "1.2.x",
      c: "co1.<img>.https:x.co2",
    });
    expect(parseRecapImage(sp, new Date("2026-12-31T12:00:00Z"))).toEqual({
      year: 2026,
      finished: 0,
      hours: 0,
      realHours: false,
      style: null,
      month: null,
      months: [1, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      covers: ["co1", "co2"],
    });
  });
});
