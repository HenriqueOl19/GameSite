import { describe, expect, it } from "vitest";
import { spinPlan, SPIN_STEPS } from "../roleta";

const games = ["a", "b", "c", "d"].map((slug) => ({ slug }));
const seq = (...values: number[]) => {
  let i = 0;
  return () => values[i++ % values.length];
};

describe("roleta da estante", () => {
  it("sorteia um jogo e passa pelos outros antes de parar nele", () => {
    const plan = spinPlan(games, seq(0.6, 0));
    expect(plan.winner.slug).toBe("c");
    expect(plan.frames).toHaveLength(SPIN_STEPS);
    expect(plan.frames[plan.frames.length - 1].slug).toBe("c");
    // Nunca mostra o mesmo cartucho duas vezes seguidas.
    plan.frames.slice(1).forEach((f, i) => expect(f.slug).not.toBe(plan.frames[i].slug));
  });

  it("começa rápido e vai freando", () => {
    const { delays } = spinPlan(games, seq(0.1, 0.5));
    expect(delays).toHaveLength(SPIN_STEPS);
    delays.slice(1).forEach((d, i) => expect(d).toBeGreaterThanOrEqual(delays[i]));
    expect(delays[0]).toBeLessThan(100);
    expect(delays[delays.length - 1]).toBeGreaterThan(250);
  });

  it("não repete o último sorteado quando há outra opção", () => {
    expect(spinPlan(games, seq(0.6, 0), "c").winner.slug).not.toBe("c");
    expect(spinPlan([{ slug: "a" }, { slug: "b" }], seq(0), "a").winner.slug).toBe("b");
  });

  it("com um jogo só, ele é o sorteado", () => {
    const plan = spinPlan([{ slug: "a" }], Math.random);
    expect(plan.winner.slug).toBe("a");
    expect(plan.frames.every((f) => f.slug === "a")).toBe(true);
  });
});
