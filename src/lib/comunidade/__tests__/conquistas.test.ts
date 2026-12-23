import { describe, it, expect } from "vitest";
import { profileBadges } from "../conquistas";

const ZERO = { reviews: 0, averageStars: null, topics: 0, replies: 0, helpfulReceived: 0, solutions: 0 };

describe("conquistas do perfil", () => {
  it("perfil novo: tudo por conquistar, com a dica de como", () => {
    const b = profileBadges(ZERO, null);
    expect(b.every((x) => !x.earned)).toBe(true);
    expect(b.map((x) => x.id)).toEqual(["primeira-avaliacao", "critico", "primeiro-topico", "conversador", "prestativo", "solucionador"]);
    expect(b.find((x) => x.id === "critico")!.hint).toBe("Avalie 10 jogos");
  });

  it("acende conforme os números", () => {
    const b = profileBadges({ ...ZERO, reviews: 10, topics: 1, replies: 3, helpfulReceived: 10, solutions: 1 }, 12);
    expect(b.filter((x) => x.earned).map((x) => x.id)).toEqual([
      "primeira-avaliacao", "critico", "primeiro-topico", "prestativo", "solucionador", "zerador",
    ]);
  });

  it("'Zerador' só aparece com a lista ligada", () => {
    expect(profileBadges(ZERO, null).some((x) => x.id === "zerador")).toBe(false);
    expect(profileBadges(ZERO, 3).find((x) => x.id === "zerador")).toMatchObject({ earned: false, hint: "Zere 10 jogos" });
  });
});
