import { describe, expect, it } from "vitest";
import { MAX_DUEL, champion, currentPair, pick, roundName, startDuel } from "../duelo";

const noShuffle = () => 0.999;

describe("duelo de jogos", () => {
  it("chaveamento: vence quem é escolhido, rodada a rodada, até o campeão", () => {
    let d = startDuel(["a", "b", "c", "d"], noShuffle);
    expect(roundName(d)).toBe("Semifinal");
    expect(currentPair(d)).toHaveLength(2);
    const [a1] = currentPair(d)!;
    d = pick(d, a1);
    const [b1] = currentPair(d)!;
    d = pick(d, b1);
    expect(roundName(d)).toBe("Final");
    expect(currentPair(d)!.sort()).toEqual([a1, b1].sort());
    d = pick(d, b1);
    expect(champion(d)).toBe(b1);
    expect(currentPair(d)).toBeNull();
    expect(d.eliminated.at(-1)).toBe(a1);
  });

  it("número ímpar: um passa direto e ninguém fica sem jogar a final", () => {
    let d = startDuel(["a", "b", "c"], noShuffle);
    expect(roundName(d)).toBe("Semifinal");
    d = pick(d, currentPair(d)![0]);
    expect(roundName(d)).toBe("Final");
    d = pick(d, currentPair(d)![1]);
    expect(champion(d)).not.toBeNull();
  });

  it("nomes das rodadas e limite de jogos", () => {
    const many = Array.from({ length: 40 }, (_, i) => `j${i}`);
    const d = startDuel(many, noShuffle);
    expect(d.round.length).toBe(MAX_DUEL);
    expect(roundName(d)).toBe("Oitavas de final");
    expect(roundName(startDuel(many.slice(0, 8), noShuffle))).toBe("Quartas de final");
    expect(roundName(startDuel(many.slice(0, 6), noShuffle))).toBe("Quartas de final");
  });

  it("escolha que não está no par atual é ignorada", () => {
    const d = startDuel(["a", "b", "c", "d"], noShuffle);
    expect(pick(d, "zzz")).toBe(d);
  });
});
