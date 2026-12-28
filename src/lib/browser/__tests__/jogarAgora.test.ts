import { describe, expect, it } from "vitest";
import type { ListItem } from "../lista";
import { suggestNow } from "../jogarAgora";

const H = 3600;
const DAY = 86_400_000;
const NOW = Date.UTC(2026, 11, 24);
let n = 0;
const item = (over: Partial<ListItem>): ListItem => {
  n++;
  return { id: n, slug: `j${n}`, name: `Jogo ${n}`, coverUrl: null, year: 2020, rating: 80, genres: ["Ação"], platformFamilies: ["pc"], status: "quero", addedAt: NOW - DAY, ...over };
};

describe("O que jogar agora", () => {
  it("só Quero jogar e Jogando; quem já está jogando vem primeiro, depois a ordem da fila", () => {
    const a = item({ position: 2 });
    const b = item({ position: 1 });
    const c = item({ status: "jogando" });
    const d = item({ status: "zerei" });
    const r = suggestNow([a, b, c, d], {}, "sem-pressa", "qualquer", NOW);
    expect(r.map((s) => s.item.slug)).toEqual([c.slug, b.slug, a.slug]);
    expect(r[0].reasons).toContain("Você já está jogando");
    expect(r[1].reasons).toContain("Primeiro da sua fila");
  });

  it("hoje: jogos de até 4 h (ou que já está jogando); fim de semana: até 12 h; sem tempo conhecido só em sem pressa", () => {
    const short = item({});
    const mid = item({});
    const long = item({});
    const unknown = item({});
    const playing = item({ status: "jogando" });
    const times = { [short.id]: 3 * H, [mid.id]: 10 * H, [long.id]: 60 * H, [playing.id]: 80 * H };
    const ids = (t: "hoje" | "fim-de-semana" | "sem-pressa") => suggestNow([short, mid, long, unknown, playing], times, t, "qualquer", NOW).map((s) => s.item.slug).sort();
    expect(ids("hoje")).toEqual([short.slug, playing.slug].sort());
    expect(ids("fim-de-semana")).toEqual([short.slug, mid.slug, playing.slug].sort());
    expect(ids("sem-pressa")).toHaveLength(5);
    expect(suggestNow([short], times, "hoje", "qualquer", NOW)[0].reasons).toContain("~3 h para zerar");
  });

  it("pausados vêm depois de Jogando e antes da fila, sem filtro de tempo", () => {
    const q = item({});
    const p = item({ status: "pausado" });
    const j = item({ status: "jogando" });
    const r = suggestNow([q, p, j], { [p.id]: 80 * H, [q.id]: 2 * H }, "hoje", "qualquer", NOW);
    expect(r.map((s) => s.item.slug)).toEqual([j.slug, p.slug, q.slug]);
    expect(r[1].reasons).toContain("Você pausou no meio");
  });

  it("jogo não lançado não é sugerido", () => {
    const soon = item({ year: 2031, releaseDate: Date.UTC(2031, 0, 1) });
    const ok = item({});
    expect(suggestNow([soon, ok], {}, "sem-pressa", "qualquer", NOW).map((s) => s.item.slug)).toEqual([ok.slug]);
  });

  it("clima filtra pelos estilos", () => {
    const rpg = item({ genres: ["RPG", "Aventura"] });
    const puzzle = item({ genres: ["Quebra-cabeça"] });
    const shooter = item({ genres: ["Tiro"] });
    const slugs = (m: "relaxar" | "acao" | "historia" | "pensar") => suggestNow([rpg, puzzle, shooter], {}, "sem-pressa", m, NOW).map((s) => s.item.slug);
    expect(slugs("historia")).toEqual([rpg.slug]);
    expect(slugs("acao")).toEqual([shooter.slug]);
    expect(slugs("relaxar")).toEqual([puzzle.slug]);
    expect(slugs("pensar")).toEqual([puzzle.slug]);
  });

  it("lembra há quanto tempo o jogo está na fila", () => {
    const old = item({ addedAt: NOW - 400 * DAY, position: 5 });
    const newer = item({ position: 1 });
    const r = suggestNow([old, newer], {}, "sem-pressa", "qualquer", NOW);
    expect(r.find((s) => s.item.slug === old.slug)!.reasons).toContain("Na sua fila há mais de 1 ano");
  });
});
