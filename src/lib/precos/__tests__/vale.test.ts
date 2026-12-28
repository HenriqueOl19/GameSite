import { describe, expect, it } from "vitest";
import { buyAdvice } from "../vale";
import type { HistoryPoint } from "../historico";

const day = (d: number) => `2026-12-${String(d).padStart(2, "0")}`;
const TODAY = day(20);

/** Preço da Steam por dia (cheio R$ 100). */
const steam = (prices: Record<number, number>): HistoryPoint[] =>
  Object.entries(prices).map(([d, final]) => ({ store: "steam", day: day(Number(d)), final, initial: 10000 }));

describe("vale a pena comprar agora", () => {
  it("no menor preço do período e abaixo do normal: bom momento", () => {
    const a = buyAdvice(steam({ 1: 10000, 5: 10000, 10: 10000, 15: 5000, 20: 5000 }), TODAY);
    expect(a).toMatchObject({ kind: "bom", now: { final: 5000, store: "steam" }, lowest: { final: 5000 }, usual: 10000 });
  });

  it("até 5% acima do menor (e abaixo do normal) ainda é bom momento", () => {
    expect(buyAdvice(steam({ 1: 10000, 5: 6000, 8: 10000, 20: 6300 }), TODAY)?.kind).toBe("bom");
    expect(buyAdvice(steam({ 1: 10000, 5: 6000, 8: 10000, 20: 6301 }), TODAY)?.kind).toBe("promocao");
  });

  it("em promoção mas já esteve mais barato: promoção, com o menor preço e o dia", () => {
    const a = buyAdvice(steam({ 1: 10000, 5: 4000, 8: 10000, 20: 7000 }), TODAY);
    expect(a).toMatchObject({ kind: "promocao", now: { final: 7000 }, lowest: { final: 4000, day: day(5) } });
  });

  it("no preço normal depois de promoções: esperar, contando quantas promoções houve", () => {
    // Duas promoções separadas (dias 3-4 e 10); dias seguidos em promoção contam como uma.
    const a = buyAdvice(steam({ 1: 10000, 3: 6000, 4: 6000, 6: 10000, 10: 5000, 12: 10000, 20: 10000 }), TODAY);
    expect(a).toMatchObject({ kind: "esperar", sales: 2, lowest: { final: 5000, day: day(10) } });
  });

  it("nunca entrou em promoção: preço estável", () => {
    const a = buyAdvice(steam({ 1: 10000, 10: 10000, 20: 10000 }), TODAY);
    expect(a).toMatchObject({ kind: "estavel", sales: 0, now: { final: 10000 } });
  });

  it("o preço de agora é o menor entre as lojas no último dia coletado", () => {
    const points: HistoryPoint[] = [
      ...steam({ 1: 10000, 10: 10000, 18: 10000 }),
      { store: "gog", day: day(18), final: 9000, initial: 10000 },
      { store: "gog", day: day(1), final: 10000, initial: 10000 },
    ];
    expect(buyAdvice(points, TODAY)?.now).toEqual({ final: 9000, store: "gog" });
  });

  it("promoção em qualquer loja conta como promoção do dia", () => {
    const points: HistoryPoint[] = [
      ...steam({ 1: 10000, 5: 10000, 20: 10000 }),
      { store: "gog", day: day(5), final: 8000, initial: 10000 },
    ];
    expect(buyAdvice(points, TODAY)).toMatchObject({ kind: "esperar", sales: 1 });
  });

  it("sem pontos até hoje não dá veredito", () => {
    expect(buyAdvice([], TODAY)).toBeNull();
    expect(buyAdvice(steam({ 25: 10000 }), TODAY)).toBeNull();
  });
});
