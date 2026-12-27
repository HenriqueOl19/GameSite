import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Db } from "@/lib/conta/dados";
import type { GameSummary, PlatformFamily } from "@/lib/catalog/types";
import { setTaste } from "@/lib/perfil/dados";
import { setPlatforms } from "@/lib/plataformas/dados";
import { EMPTY_GOSTO } from "@/lib/perfil/gosto";
import { listNotices } from "../dados";
import { tasteAlerts } from "../gosto";
import { testDb } from "./helpers";

let db: Db;
beforeEach(async () => {
  db = await testDb();
});

const g = (slug: string, genres: string[], platformFamilies: PlatformFamily[]): GameSummary => ({
  id: slug.length,
  slug,
  name: slug.toUpperCase(),
  coverUrl: `https://img/${slug}.jpg`,
  year: 2026,
  rating: 80,
  genres,
  platformFamilies,
});
const notices = async (u: string) => (await listNotices(db, u, 20)).items;

describe("aviso de lançamento no seu gosto", () => {
  it("avisa o melhor lançamento da semana de um estilo curtido, nos seus consoles", async () => {
    await setTaste(db, "u1", { ...EMPTY_GOSTO, gosta: ["rpg", "corrida"] });
    await setPlatforms(db, "u1", ["nintendo"]);
    const lookup = vi.fn(async () => [g("rpg-pc", ["RPG"], ["pc"]), g("rpg-switch", ["RPG"], ["nintendo", "pc"]), g("kart", ["Corrida"], ["nintendo"])]);
    expect(await tasteAlerts(db, lookup, "2026-12-23")).toBe(1);
    const [genres, from, to] = lookup.mock.calls[0] as unknown as [number[], number, number];
    expect(genres.sort((a, b) => a - b)).toEqual([10, 12]);
    expect(new Date(from * 1000).toISOString()).toBe("2026-12-21T03:00:00.000Z");
    expect(new Date(to * 1000).toISOString()).toBe("2026-12-24T02:59:59.000Z");
    expect(await notices("u1")).toEqual([
      expect.objectContaining({ kind: "gosto", text: "Saiu RPG-SWITCH, um jogo de RPG para Nintendo", href: "/jogo/rpg-switch", image: "https://img/rpg-switch.jpg" }),
    ]);
  });

  it("no máximo um por semana; na semana seguinte pode avisar de novo", async () => {
    await setTaste(db, "u1", { ...EMPTY_GOSTO, gosta: ["rpg"] });
    await tasteAlerts(db, async () => [g("a", ["RPG"], ["pc"])], "2026-12-23");
    expect(await tasteAlerts(db, async () => [g("b", ["RPG"], ["pc"])], "2026-12-25")).toBe(0);
    expect(await tasteAlerts(db, async () => [g("c", ["RPG"], ["pc"])], "2026-12-28")).toBe(1);
    expect((await notices("u1")).map((n) => n.href)).toEqual(["/jogo/c", "/jogo/a"]);
  });

  it("pula jogos da lista, marcados como 'não curti' e de estilos dispensados", async () => {
    await setTaste(db, "u1", { ...EMPTY_GOSTO, gosta: ["rpg"], evita: ["esporte"], naoCurti: ["nao-curti"] });
    await db.query(`insert into list_items (user_id, slug, status, added_at, game) values ('u1', 'na-lista', 'quero', 1, '{}')`);
    const games = [g("na-lista", ["RPG"], ["pc"]), g("nao-curti", ["RPG"], ["pc"]), g("rpg-de-esporte", ["RPG", "Esporte"], ["pc"]), g("bom", ["RPG"], ["pc"])];
    await tasteAlerts(db, async () => games, "2026-12-23");
    expect((await notices("u1")).map((n) => n.href)).toEqual(["/jogo/bom"]);
  });

  it("sem ninguém com estilo curtido, nem consulta o catálogo; nada combina, nada é avisado", async () => {
    const lookup = vi.fn(async () => [g("x", ["RPG"], ["pc"])]);
    await setTaste(db, "u1", { ...EMPTY_GOSTO, gosta: ["soulslike"] });
    expect(await tasteAlerts(db, lookup, "2026-12-23")).toBe(0);
    expect(lookup).not.toHaveBeenCalled();
    await setTaste(db, "u2", { ...EMPTY_GOSTO, gosta: ["corrida"] });
    expect(await tasteAlerts(db, lookup, "2026-12-23")).toBe(0);
    expect(await notices("u2")).toEqual([]);
  });
});
