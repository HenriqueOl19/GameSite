import { describe, expect, it } from "vitest";
import { CHALLENGES, challengeDone, challengeFor, challengesDone, gameBadges, goalProgress, streak, type MotorItem } from "../motor";

const at = (y: number, m: number, d = 15) => new Date(y, m - 1, d, 12).getTime();
let n = 0;
function z(finished: number, over: Partial<MotorItem> = {}): MotorItem {
  n++;
  return { id: n, slug: `j${n}`, status: "zerei", addedAt: finished, finishedAt: finished, genres: ["Ação"], platformFamilies: ["pc"], year: 2020, ...over };
}

describe("sequência", () => {
  it("conta meses seguidos com jogo zerado; o mês atual sem jogo não quebra ainda", () => {
    const items = [z(at(2026, 9)), z(at(2026, 10)), z(at(2026, 11)), z(at(2026, 3)), z(at(2026, 4)), z(at(2026, 5)), z(at(2026, 6))];
    expect(streak(items, at(2026, 12, 2))).toEqual({ current: 3, best: 4 });
    expect(streak(items, at(2027, 1, 2))).toEqual({ current: 0, best: 4 });
    expect(streak([], at(2026, 1))).toEqual({ current: 0, best: 0 });
  });
});

describe("meta do ano", () => {
  it("conta os zerados do ano e diz se está no ritmo", () => {
    const items = [z(at(2026, 1)), z(at(2026, 2)), z(at(2025, 5)), { ...z(at(2026, 3)), status: "quero" as const }];
    expect(goalProgress(items, 2026, 12, at(2026, 7, 1))).toMatchObject({ done: 2, target: 12, status: "atras", behind: 3, expected: 5 });
    expect(goalProgress(items, 2026, 4, at(2026, 7, 1))).toMatchObject({ done: 2, status: "no-ritmo" });
    expect(goalProgress(items, 2026, 2, at(2026, 7, 1))).toMatchObject({ status: "batida" });
  });
});

describe("desafio do mês", () => {
  it("muda todo mês e passa por todos", () => {
    const ids = new Set(Array.from({ length: CHALLENGES.length }, (_, i) => challengeFor(2027, i + 1).id));
    expect(ids.size).toBe(CHALLENGES.length);
  });

  it("confere cada tipo com os jogos zerados no mês", () => {
    const byId = (id: string) => CHALLENGES.find((c) => c.id === id)!;
    const dec = (over: Partial<MotorItem>) => [z(at(2026, 12, 5), over)];
    expect(challengeDone(byId("curto"), dec({ id: 500 }), { 500: 8 * 3600 }, 2026, 12)).toBe(true);
    expect(challengeDone(byId("curto"), dec({ id: 501 }), { 501: 30 * 3600 }, 2026, 12)).toBe(false);
    expect(challengeDone(byId("fila-antiga"), dec({ addedAt: at(2025, 6) }), {}, 2026, 12)).toBe(true);
    expect(challengeDone(byId("classico"), dec({ year: 2010 }), {}, 2026, 12)).toBe(true);
    expect(challengeDone(byId("indie"), dec({ genres: ["Indie"] }), {}, 2026, 12)).toBe(true);
    expect(challengeDone(byId("lancamento"), dec({ year: 2026 }), {}, 2026, 12)).toBe(true);
    expect(challengeDone(byId("dupla"), [...dec({}), ...dec({})], {}, 2026, 12)).toBe(true);
    const before = z(at(2026, 5), { genres: ["Ação"] });
    expect(challengeDone(byId("estilo-novo"), [before, ...dec({ genres: ["Ação"] })], {}, 2026, 12)).toBe(false);
    expect(challengeDone(byId("estilo-novo"), [before, ...dec({ genres: ["Corrida"] })], {}, 2026, 12)).toBe(true);
    expect(challengeDone(byId("dupla"), dec({}), {}, 2026, 11)).toBe(false);
  });

  it("conta os desafios cumpridos desde o primeiro jogo zerado", () => {
    const items = Array.from({ length: 12 }, (_, i) => [z(at(2026, i + 1, 3), { year: 2026, genres: ["Indie"] }), z(at(2026, i + 1, 4), { year: 2026, genres: ["Indie"] })]).flat();
    expect(challengesDone(items, {}, at(2026, 12, 20))).toBe(5);
  });
});

describe("selos de jogo", () => {
  const badge = (list: ReturnType<typeof gameBadges>, id: string) => list.find((b) => b.id === id)!;

  it("zerou 1 e 10, com progresso", () => {
    const items = Array.from({ length: 7 }, (_, i) => z(at(2026, 1, i + 1)));
    const b = gameBadges(items, { now: at(2026, 6) });
    expect(badge(b, "zerou-1").earned).toBe(true);
    expect(badge(b, "zerou-10")).toMatchObject({ earned: false, progress: { current: 7, target: 10 } });
    expect(b.length).toBeGreaterThanOrEqual(20);
  });

  it("eclético, indie, arqueólogo, day one, multiplataforma e maratonista", () => {
    const items = [
      z(at(2026, 1), { genres: ["RPG"], platformFamilies: ["playstation"] }),
      z(at(2026, 2), { genres: ["Indie"], platformFamilies: ["nintendo"] }),
      z(at(2026, 3), { genres: ["Corrida"], year: 1998 }),
      z(at(2026, 4), { genres: ["Luta"], year: 2026 }),
      z(at(2026, 5), { genres: ["Plataforma"], steamMinutes: 6000 }),
    ];
    const b = gameBadges(items, { now: at(2026, 6) });
    for (const id of ["ecletico", "arqueologo", "day-one", "multiplataforma", "maratonista"]) expect(badge(b, id).earned).toBe(true);
    expect(badge(b, "indie")).toMatchObject({ earned: false, progress: { current: 1, target: 10 } });
  });

  it("fila limpa, curtinhos com tempos, meta batida e curador", () => {
    const items = Array.from({ length: 10 }, (_, i) => z(at(2026, 1, i + 1), { id: 900 + i }));
    const times = Object.fromEntries(items.map((g) => [g.id, 4 * 3600]));
    const b = gameBadges(items, { now: at(2026, 6), times, goals: { 2026: 10 }, maxListLikes: 12 });
    expect(badge(b, "fila-limpa").earned).toBe(true);
    expect(badge(b, "curtinhos").earned).toBe(true);
    expect(badge(b, "meta-batida").earned).toBe(true);
    expect(badge(b, "curador").earned).toBe(true);
    const withQueue = gameBadges([...items, { ...z(at(2026, 2)), status: "quero" }], { now: at(2026, 6) });
    expect(badge(withQueue, "fila-limpa").earned).toBe(false);
  });
});

describe("selos do clube", () => {
  const badge = (list: ReturnType<typeof gameBadges>, id: string) => list.find((b) => b.id === id)!;
  it("membro: zerou o jogo do clube dentro do mês; fiel: 3 meses", () => {
    const clubGames = [
      { month: "2026-01", slug: "a" },
      { month: "2026-02", slug: "b" },
      { month: "2026-03", slug: "c" },
    ];
    const one = [z(at(2026, 1, 20), { slug: "a" }), z(at(2026, 3, 2), { slug: "b" })]; // b zerado fora do mês dele
    const b1 = gameBadges(one, { now: at(2026, 6), clubGames });
    expect(badge(b1, "membro-clube").earned).toBe(true);
    expect(badge(b1, "clube-fiel")).toMatchObject({ earned: false, progress: { current: 1, target: 3 } });
    const three = [z(at(2026, 1, 20), { slug: "a" }), z(at(2026, 2, 10), { slug: "b" }), z(at(2026, 3, 5), { slug: "c" })];
    expect(badge(gameBadges(three, { now: at(2026, 6), clubGames }), "clube-fiel").earned).toBe(true);
    expect(badge(gameBadges(three, { now: at(2026, 6) }), "membro-clube").earned).toBe(false);
  });
});
