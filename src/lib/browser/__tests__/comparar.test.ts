import { beforeEach, describe, expect, it, vi } from "vitest";

type Comparar = typeof import("../comparar");
let c: Comparar;

const item = (n: number) => ({ id: n, slug: `jogo-${n}`, name: `Jogo ${n}`, coverUrl: null });
const stored = () => JSON.parse(localStorage.getItem("gamesite:comparar") ?? "null");

beforeEach(async () => {
  localStorage.clear();
  vi.resetModules();
  c = await import("../comparar");
});

describe("seleção para comparar", () => {
  it("adiciona até 3, na ordem", () => {
    expect(c.toggleCompare(item(1))).toBe("added");
    expect(c.toggleCompare(item(2))).toBe("added");
    expect(c.toggleCompare(item(3))).toBe("added");
    expect(stored()).toEqual({ v: 1, jogos: [item(1), item(2), item(3)] });
    expect(c.MAX_COMPARE).toBe(3);
  });

  it("o 4º devolve 'full', não altera nada e mostra o aviso", () => {
    [1, 2, 3].forEach((n) => c.toggleCompare(item(n)));
    expect(c.toggleCompare(item(4))).toBe("full");
    expect(stored().jogos).toHaveLength(3);
    expect(c.compareNoticeStore.get()?.text).toBe("Você já escolheu 3 jogos. Tire um para adicionar outro.");
  });

  it("repetir um jogo presente tira ele", () => {
    c.toggleCompare(item(1));
    c.toggleCompare(item(2));
    expect(c.toggleCompare(item(1))).toBe("removed");
    expect(stored().jogos).toEqual([item(2)]);
  });

  it("removeFromCompare e clearCompare", () => {
    c.toggleCompare(item(1));
    c.toggleCompare(item(2));
    c.removeFromCompare("jogo-1");
    expect(stored().jogos).toEqual([item(2)]);
    c.clearCompare();
    expect(stored().jogos).toEqual([]);
  });

  it("setCompare corta em 3 e tira repetidos", () => {
    c.setCompare([item(1), item(1), item(2), item(3), item(4)]);
    expect(stored().jogos).toEqual([item(1), item(2), item(3)]);
  });

  it.each([["nada"], [JSON.stringify({ v: 9, jogos: [] })], [JSON.stringify({ v: 1, jogos: [{ name: "sem slug" }] })]])("dado inválido (%s) conta como vazio", async (raw) => {
    localStorage.setItem("gamesite:comparar", raw);
    vi.resetModules();
    c = await import("../comparar");
    expect(c.compareStore.get()).toEqual([]);
  });
});
