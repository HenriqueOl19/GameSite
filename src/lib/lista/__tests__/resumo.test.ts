import { describe, expect, it } from "vitest";
import { queueSummary, wishlistTotal } from "../resumo";
import type { StorePrice } from "@/lib/precos/types";

const H = 3600;
const price = (final: number, initial = final, free = false): StorePrice => ({
  store: "steam", label: "Steam", url: "https://x", final, initial, discountPercent: initial > final ? Math.round((1 - final / initial) * 100) : 0, free,
});

describe("tempo da fila", () => {
  it("soma as horas e diz quanto leva jogando 2 h por dia", () => {
    const s = queueSummary([1, 2, 3], { 1: 20 * H, 2: 40 * H, 3: 30 * H });
    expect(s).toEqual({ hours: 90, missing: 0, text: "Sua fila leva cerca de 90 h para zerar, umas 7 semanas jogando 2 h por dia." });
  });

  it("escala: dias, semanas, meses e anos", () => {
    expect(queueSummary([1], { 1: 10 * H })?.text).toMatch(/uns 5 dias jogando/);
    expect(queueSummary([1], { 1: 300 * H })?.text).toMatch(/uns 5 meses jogando/);
    expect(queueSummary([1], { 1: 2000 * H })?.text).toMatch(/uns 3 anos jogando/);
    expect(queueSummary([1], { 1: 1 * H })?.text).toMatch(/cerca de 1 h para zerar, 1 dia jogando/);
  });

  it("conta os jogos sem tempo informado", () => {
    const s = queueSummary([1, 2, 3], { 1: 20 * H });
    expect(s?.missing).toBe(2);
    expect(s?.text).toMatch(/ \(2 jogos sem tempo informado ficam de fora\)\.$/);
    expect(queueSummary([1, 2], { 1: 20 * H })?.text).toMatch(/\(1 jogo sem tempo informado fica de fora\)\.$/);
  });

  it("sem nenhum tempo: nada", () => {
    expect(queueSummary([1, 2], {})).toBeNull();
    expect(queueSummary([], {})).toBeNull();
  });
});

describe("total da lista de desejos", () => {
  it("soma o menor preço de hoje de cada jogo e a economia das promoções", () => {
    const t = wishlistTotal(["a", "b", "c"], {
      a: [price(5000, 10000), price(7000, 10000)],
      b: [price(2000)],
      c: [price(0, 0, true)],
    });
    expect(t).toEqual({ total: 7000, savings: 5000, priced: 3, missing: 0 });
  });

  it("jogos sem preço ficam de fora e são contados", () => {
    expect(wishlistTotal(["a", "b", "c"], { a: [price(5000)], b: [] })).toEqual({ total: 5000, savings: 0, priced: 1, missing: 2 });
  });

  it("nenhum com preço: nada", () => {
    expect(wishlistTotal(["a"], { a: [] })).toBeNull();
  });
});
