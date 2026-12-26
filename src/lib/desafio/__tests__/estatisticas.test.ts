import { describe, expect, it } from "vitest";
import { myStats, shareText, type DayRecord } from "../estatisticas";

const won = (n: number): DayRecord => ({ guesses: Array.from({ length: n }, (_, i) => ({ slug: `g${i}`, name: `G${i}` })), solved: true, done: true });
const lost: DayRecord = { guesses: Array.from({ length: 6 }, (_, i) => ({ slug: `g${i}`, name: `G${i}` })), solved: false, done: true };

describe("estatísticas do desafio", () => {
  it("vitórias, sequência atual e maior, distribuição", () => {
    const days = { "2026-12-20": won(2), "2026-12-21": won(4), "2026-12-22": lost, "2026-12-24": won(1), "2026-12-25": won(1), "2026-12-26": won(3) };
    expect(myStats(days, "2026-12-26")).toEqual({ played: 6, wins: 5, winRate: 83, streak: 3, maxStreak: 3, distribution: [2, 1, 1, 1, 0, 0] });
  });

  it("a sequência continua valendo se hoje ainda não jogou", () => {
    expect(myStats({ "2026-12-25": won(2) }, "2026-12-26").streak).toBe(1);
    expect(myStats({ "2026-12-24": won(2) }, "2026-12-26").streak).toBe(0);
  });

  it("partida em andamento não conta", () => {
    expect(myStats({ "2026-12-26": { guesses: [{ slug: "a", name: "A" }], solved: false, done: false } }, "2026-12-26").played).toBe(0);
  });

  it("texto para compartilhar não revela o jogo", () => {
    expect(shareText(12, won(3), "https://x.app/desafio")).toBe("SavePoint #12 🎮 3/6\n🟥🟥🟩⬛⬛⬛\nhttps://x.app/desafio");
    expect(shareText(12, lost, "https://x.app/desafio")).toBe("SavePoint #12 🎮 X/6\n🟥🟥🟥🟥🟥🟥\nhttps://x.app/desafio");
  });
});
